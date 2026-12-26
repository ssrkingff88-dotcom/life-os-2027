// extra.js — theme, language, notifications, backup, ICS
import { state, reload, refresh, saveSettings, db, U } from './state.js';
import { t, getLang } from './i18n.js';
import { timesFor, PRAYERS } from './pray.js';

export function applyTheme() {
  document.documentElement.dataset.theme = state.settings.theme === 'light' ? 'light' : 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.settings.theme === 'light' ? '#F7F5F0' : '#0B0B0D');
}

export function applyLang() {
  const lang = state.settings.lang === 'en' ? 'en' : 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export async function toggleTheme() {
  await saveSettings({ theme: state.settings.theme === 'light' ? 'dark' : 'light' });
  applyTheme();
  refresh();
}

export async function toggleLang() {
  await saveSettings({ lang: state.settings.lang === 'en' ? 'ar' : 'en' });
  applyLang();
  await reload();
  refresh();
}

// ---------- notifications ----------
let notifierTimer = null;

export function startNotifier() {
  if (notifierTimer) clearInterval(notifierTimer);
  notifierTimer = setInterval(() => { checkReminders(); }, 60000);
  checkReminders();
}

export async function enableNotifications() {
  if (typeof Notification === 'undefined') { state.ui.toast(t('toast.permNo')); return; }
  let perm = Notification.permission;
  if (perm !== 'granted') perm = await Notification.requestPermission();
  if (perm !== 'granted') { state.ui.toast(t('toast.permNo')); return; }
  await saveSettings({ notifications: true });
  state.notifyOn = true;
  refresh();
  state.ui.toast(t('set.notificationsOn'));
  checkReminders();
}

export async function toggleNotify() {
  if (state.notifyOn) {
    await saveSettings({ notifications: false });
    state.notifyOn = false;
    refresh();
    return;
  }
  await enableNotifications();
}

function inQuietHours(d) {
  const q = state.settings.quiet;
  if (!q) return false;
  const [fh, fm] = String(q.from || '23:00').split(':').map(Number);
  const [th, tm] = String(q.to || '06:00').split(':').map(Number);
  const cur = d.getHours() * 60 + d.getMinutes();
  const from = fh * 60 + fm, to = th * 60 + tm;
  return from <= to ? cur >= from && cur < to : cur >= from || cur < to;
}

function showNotification(title, body, tag) {
  try {
    const n = new Notification(title, { body, tag, icon: './icon-192.png', badge: './icon-192.png' });
    n.onclick = () => { window.focus(); n.close(); };
  } catch (e) { /* ignore */ }
}

export async function checkReminders() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const now = new Date();
  if (inQuietHours(now)) return;
  const fired = (await db.metaGet('fired')) || {};
  const nowISO = U.todayISO();
  const hhmm = U.pad(now.getHours()) + ':' + U.pad(now.getMinutes());
  let changed = false;

  const fire = (key, title, body) => {
    if (fired[key]) return;
    fired[key] = now.toISOString();
    changed = true;
    showNotification(title, body);
  };

  // calendar events with a reminder offset
  for (const ev of state.events) {
    if (!ev.remind || ev.remind === 'none' || ev.allDay || !ev.start) continue;
    if (!state.eventsOn(nowISO).some((x) => x.id === ev.id)) continue;
    const [h, m] = ev.start.split(':').map(Number);
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
    const remindAt = new Date(at.getTime() - Number(ev.remind) * 60000);
    if (now >= remindAt && now <= at) {
      fire(`ev|${ev.id}|${nowISO}|${ev.remind}`, t('notify.title'), `${t('notify.event')} ${ev.title} · ${U.fmtTime(ev.start, getLang())}`);
    }
  }

  // birthdays: 7 days, 2 days, same day at 09:00
  for (const p of state.people) {
    if (p.memorial) continue;
    const nb = U.nextBirthday(p);
    if (!nb) continue;
    const days = U.diffDays(nowISO, nb);
    const due = days === 7 || days === 2 || days === 0;
    if (due && now.getHours() >= 9) {
      const body = days === 0 ? `${t('bdays.today')}: ${p.name}` : `${p.name} · ${t('bdays.in')} ${days} ${t('bdays.days')}`;
      fire(`bd|${p.id}|${nb}|${days}`, t('notify.bday'), body);
    }
  }

  // prayer times and adhkar
  const tms = timesFor(now, state.settings.cityId || 'dammam');
  const toDate = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m); };
  for (const p of PRAYERS) {
    const tm = tms[p.id];
    if (!tm) continue;
    const at = toDate(tm);
    if (now >= at && now - at < 6 * 60000) {
      fire(`pr|${nowISO}|${p.id}`, t('notify.title'), `وقت ${p.ar} · ${U.fmtTime(tm, getLang())}`);
    }
  }
  if (tms.fajr) {
    const am = new Date(toDate(tms.fajr).getTime() + 45 * 60000);
    if (now >= am && now - am < 6 * 60000) fire(`adh|${nowISO}|am`, t('notify.title'), 'أذكار الصباح');
  }
  if (tms.asr) {
    const pm = new Date(toDate(tms.asr).getTime() + 45 * 60000);
    if (now >= pm && now - pm < 6 * 60000) fire(`adh|${nowISO}|pm`, t('notify.title'), 'أذكار المساء');
  }

  // tasks due today
  for (const tk of state.tasks) {
    if (tk.done || tk.date !== nowISO) continue;
    if (now.getHours() >= 9) fire(`tk|${tk.id}|${nowISO}`, t('notify.task'), tk.title);
  }

  if (changed) {
    const keys = Object.keys(fired);
    if (keys.length > 400) keys.slice(0, keys.length - 400).forEach((k) => delete fired[k]);
    await db.metaSet('fired', fired);
  }
}

// ---------- download / backup ----------
function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}

export function exportJson() {
  const data = {
    app: 'MY LIFE OS 2027', version: 1, exportedAt: new Date().toISOString(),
    events: state.events, tasks: state.tasks, goals: state.goals, habits: state.habits,
    habitLogs: state.habitLogs, people: state.people, settings: state.settings,
  };
  download(`life-os-backup-${U.todayISO()}.json`, JSON.stringify(data, null, 2), 'application/json');
  state.ui.toast(t('toast.exported'));
}

export function importJson() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object') throw new Error('bad');
      if (!confirm(t('c.confirmDelete') + ' (' + t('set.importJson') + ')')) return;
      const stores = ['events', 'tasks', 'goals', 'habits', 'habitLogs', 'people'];
      for (const s of stores) {
        await db.clearStore(s);
        if (Array.isArray(data[s]) && data[s].length) await db.bulkPut(s, data[s]);
      }
      if (data.settings) await saveSettings(data.settings);
      await reload();
      applyTheme(); applyLang();
      refresh();
      state.ui.toast(t('toast.imported'));
    } catch (e) {
      state.ui.toast(t('c.error'));
    }
  };
  input.click();
}

// ---------- ICS ----------
function icsDate(d, hhmm, allDay) {
  const dt = d.replace(/-/g, '');
  if (allDay || !hhmm) return `DTSTART;VALUE=DATE:${dt}`;
  const tm = hhmm.replace(':', '') + '00';
  return `DTSTART:${dt}T${tm}`;
}

export function exportIcs() {
  const lang = getLang();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MY LIFE OS 2027//AR//', 'CALSCALE:GREGORIAN'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const push = (o) => {
    lines.push('BEGIN:VEVENT');
    lines.push('UID:' + o.uid + '@lifeos2027');
    lines.push('DTSTAMP:' + stamp);
    lines.push(o.dtstart);
    if (o.dtend) lines.push(o.dtend);
    lines.push('SUMMARY:' + String(o.title).replace(/[\r\n]/g, ' '));
    if (o.notes) lines.push('DESCRIPTION:' + String(o.notes).replace(/[\r\n]/g, ' '));
    if (o.place) lines.push('LOCATION:' + String(o.place).replace(/[\r\n]/g, ' '));
    if (o.rrule) lines.push('RRULE:' + o.rrule);
    lines.push('END:VEVENT');
  };
  state.events.forEach((ev) => push({
    uid: ev.id, title: ev.title, notes: ev.notes, place: ev.place,
    dtstart: icsDate(ev.date, ev.start, ev.allDay),
    dtend: ev.end ? icsDate(ev.date, ev.end, false).replace('DTSTART', 'DTEND') : null,
    rrule: ev.repeat && ev.repeat.freq && ev.repeat.freq !== 'none' ? `FREQ=${ev.repeat.freq.toUpperCase()}` : null,
  }));
  state.people.forEach((p) => {
    if (p.memorial || !p.birthday) return;
    const b = p.birthday.split('-');
    const md = b.length === 3 ? `${b[1]}${b[2]}` : `${b[0]}${b[1]}`;
    const y = b.length === 3 ? b[0] : '2000';
    push({ uid: 'bday-' + p.id, title: `${t('notify.bday')}: ${p.name}`, dtstart: `DTSTART;VALUE=DATE:${y}${md}`, rrule: 'FREQ=YEARLY' });
  });
  lines.push('END:VCALENDAR');
  download(`life-os-${U.todayISO()}.ics`, lines.join('\r\n'), 'text/calendar;charset=utf-8');
  state.ui.toast(t('toast.exported'));
}

function parseIcsDate(v) {
  const m = String(v).match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
  if (!m) return null;
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: m[4] ? `${m[4]}:${m[5]}` : '' };
}

export function importIcs() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.ics,text/calendar';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const text = (await file.text()).replace(/\r\n[ \t]/g, '');
      const blocks = text.split('BEGIN:VEVENT').slice(1).map((b) => b.split('END:VEVENT')[0]);
      const added = [];
      for (const b of blocks) {
        const get = (k) => {
          const line = b.split(/\r?\n/).find((l) => l.toUpperCase().startsWith(k + ':') || l.toUpperCase().startsWith(k + ';'));
          return line ? line.slice(line.indexOf(':') + 1).trim() : '';
        };
        const dt = parseIcsDate(get('DTSTART'));
        if (!dt) continue;
        const rrule = get('RRULE');
        let freq = 'none';
        const fm = rrule.match(/FREQ=([A-Z]+)/);
        if (fm) freq = fm[1].toLowerCase();
        added.push({
          id: U.uid('ev'), title: get('SUMMARY') || '(بدون عنوان)', cat: 'work',
          date: dt.date, allDay: !dt.time, start: dt.time, end: '', place: get('LOCATION'),
          notes: get('DESCRIPTION'), priority: 1, repeat: { freq }, remind: 30, done: false,
          source: 'ics', createdAt: new Date().toISOString(),
        });
      }
      if (!added.length) { state.ui.toast(t('cal.noEvents')); return; }
      await db.bulkPut('events', added);
      await reload();
      refresh();
      state.ui.toast(`${t('toast.imported')} · ${added.length}`);
    } catch (e) {
      state.ui.toast(t('c.error'));
    }
  };
  input.click();
}

export async function resetAll() {
  if (!confirm(t('c.confirmDelete') + ' — ' + t('set.reset'))) return;
  for (const s of ['events', 'tasks', 'goals', 'habits', 'habitLogs', 'people', 'meta']) {
    await db.clearStore(s);
  }
  await db.clearStore('settings');
  location.reload();
}

// ---------- install ----------
let deferredPrompt = null;
export function initInstall() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
}
export async function promptInstall() {
  if (!deferredPrompt) { state.ui.toast(t('set.installed')); return; }
  deferredPrompt.prompt();
  const res = await deferredPrompt.userChoice;
  if (res && res.outcome === 'accepted') state.ui.toast(t('toast.installed'));
  deferredPrompt = null;
}
