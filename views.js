// views.js — render functions (pure: state in, HTML out)
import { t, getLang, quoteOfDay } from './i18n.js';
import * as U from './util.js';
import { cardHTML as ecoCardHTML } from './eco.js';
import { prayerStripHTML, checkinHTML, monthReviewPromptHTML, notebookHTML, archiveHTML } from './life.js';
import { CITIES } from './pray.js';
import { footballHTML, homePromptHTML } from './foot.js';
import { homeMemoriesHTML, memoriesHTML } from './mem.js';
import { moneyHTML, arrivalsHTML, worklogHTML } from './work.js';
import { mastersHTML, subjectHTML } from './masters.js';
import { englishHTML, wordsHTML, writingsHTML, revisionHTML } from './english.js';
import { doseHTML, jarHTML } from './happy.js';

const L = () => getLang();
const CATS = ['faith', 'work', 'study', 'family', 'health', 'finance', 'social', 'travel'];
const catColor = (c) => `var(--cat-${CATS.includes(c) ? c : 'work'})`;
const catName = (c) => t('cat.' + (CATS.includes(c) ? c : 'work'));

export function checkSvg(on) {
  return `<span class="check ${on ? 'on' : ''}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3"><path d="M4 12.5l5 5L20 6.5"/></svg></span>`;
}

export function eventRow(ev, dateISO, opts = {}) {
  const lang = L();
  const time = ev.allDay ? t('form.allday') : U.fmtTime(ev.start, lang) + (ev.end ? ' - ' + U.fmtTime(ev.end, lang) : '');
  return `<div class="item" data-act="openEvent" data-id="${ev.id}" data-date="${dateISO}">
    <span class="dot" style="background:${catColor(ev.cat)}"></span>
    <div class="item-main">
      <div class="item-title">${U.esc(ev.title)}</div>
      <div class="item-sub"><span>${time}</span>${ev.place ? `<span>· ${U.esc(ev.place)}</span>` : ''}<span class="tag-cat" style="color:${catColor(ev.cat)}">${catName(ev.cat)}</span></div>
    </div>
    ${opts.showDate ? `<span class="time-chip">${U.parseISO(dateISO).getDate()} ${U.monthName(U.parseISO(dateISO).getMonth(), lang)}</span>` : ''}
  </div>`;
}

export function taskRow(tk) {
  const lang = L();
  const overdue = !tk.done && tk.date && U.diffDays(U.todayISO(), tk.date) < 0;
  return `<div class="item" data-act="openTask" data-id="${tk.id}">
    <button class="check ${tk.done ? 'on' : ''}" data-act="toggleTask" data-id="${tk.id}" aria-label="done">
      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3"><path d="M4 12.5l5 5L20 6.5"/></svg>
    </button>
    <div class="item-main">
      <div class="item-title ${tk.done ? 'done' : ''}">${U.esc(tk.title)}</div>
      <div class="item-sub">
        ${tk.date ? `<span style="${overdue ? 'color:var(--danger)' : ''}">${overdue ? t('home.overdue') + ' · ' : ''}${U.parseISO(tk.date).getDate()} ${U.monthName(U.parseISO(tk.date).getMonth(), lang)}</span>` : ''}
        ${tk.priority === 2 ? '<span style="color:var(--gold-soft)">★</span>' : ''}
      </div>
    </div>
  </div>`;
}

export function viewToday(s) {
  const lang = L();
  const now = new Date();
  const h = now.getHours();
  const greet = h < 12 ? t('home.morning') : h < 17 ? t('home.afternoon') : t('home.evening');
  const today = U.todayISO();
  const todays = s.todayEvents;
  const due = s.tasks.filter((x) => !x.done && x.date && U.diffDays(today, x.date) >= 0 && U.diffDays(today, x.date) <= 0);
  const overdue = s.tasks.filter((x) => !x.done && x.date && U.diffDays(today, x.date) < 0);
  const priorities = [...s.tasks.filter((x) => !x.done && x.priority === 2), ...due.filter((x) => x.priority !== 2), ...overdue].slice(0, 3);
  const bdays = s.upcomingBdays.slice(0, 3);
  const habitsDone = s.habits.filter((hb) => s.habitDoneToday(hb.id)).length;
  const pct = s.habits.length ? Math.round((habitsDone / s.habits.length) * 100) : 0;

  return `
  <section class="hero">
    <div class="hero-greet">${greet}</div>
    <div class="hero-date">${U.fmtDateLong(now, lang)}</div>
    <div class="hero-meta">
      <span><b>${U.hijriLabel(now, lang)}</b></span>
      <span>${U.esc(s.settings.city || '')}</span>
    </div>
  </section>

  <div class="stat-grid" style="margin-top:12px">
    <div class="stat"><b>${todays.length}</b><span>${t('home.eventsToday')}</span></div>
    <div class="stat"><b>${due.length + overdue.length}</b><span>${t('home.tasksLeft')}</span></div>
    <div class="stat"><b>${pct}%</b><span>${t('home.habitsDone')}</span></div>
  </div>

  ${prayerStripHTML()}
  ${homePromptHTML()}
  ${monthReviewPromptHTML()}
  ${checkinHTML()}

  ${doseHTML()}

  ${homeMemoriesHTML()}

  <div class="section">
    <div class="section-head"><span class="section-title">${t('home.priorities')}</span></div>
    ${priorities.length ? priorities.map(taskRow).join('') : `<div class="empty">${t('home.noTasks')}</div>`}
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">${t('home.schedule')}</span>
      <button class="section-link" data-act="addEvent" data-date="${today}">+ ${t('cal.add')}</button></div>
    ${todays.length ? todays.map((e) => eventRow(e, e._date || today)).join('') : `<div class="empty">${t('home.noEvents')}</div>`}
  </div>

  ${overdue.length ? `<div class="section">
    <div class="section-head"><span class="section-title" style="color:var(--danger)">${t('home.overdue')}</span></div>
    ${overdue.slice(0, 4).map(taskRow).join('')}
  </div>` : ''}

  <div class="section">
    <div class="section-head"><span class="section-title">${t('home.bdays')}</span>
      <button class="section-link" data-act="nav" data-tab="more">${t('home.viewAll')}</button></div>
    ${bdays.length ? bdays.map(bdayRow).join('') : `<div class="empty">${t('home.noneUpcoming')}</div>`}
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">EcoIntelligence</span></div>
    ${ecoCardHTML()}
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">${t('home.habits')}</span>
      <button class="section-link" data-act="nav" data-tab="more">${t('home.viewAll')}</button></div>
    ${s.habits.length ? `<div class="card tight row between">
      <div class="row grow" style="gap:12px">
        <div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
        <div class="grow"><div style="font-size:13.5px">${habitsDone} / ${s.habits.length}</div>
        <div class="tiny dim">${t('home.weekDone')}</div></div>
      </div>
    </div>` : `<div class="empty">${t('habits.empty')}</div>`}
  </div>`;
}

export function bdayRow(p) {
  const lang = L();
  if (p.memorial) {
    const d = p.passedOn ? U.parseISO(p.passedOn) : null;
    return `<div class="bday mem-row" data-act="openPerson" data-id="${p.id}">
      <div class="avatar">${U.esc((p.name || '?').trim().charAt(0))}</div>
      <div class="grow">
        <div class="item-title">${U.esc(p.name)}</div>
        <div class="item-sub">${p.relation ? `<span>${U.esc(p.relation)}</span>` : ''}${d ? `<span>${d.getDate()} ${U.monthName(d.getMonth(), lang)} ${d.getFullYear()}</span>` : ''}</div>
      </div>
    </div>`;
  }
  const nb = U.nextBirthday(p);
  if (!nb) return '';
  const days = U.diffDays(U.todayISO(), nb);
  const when = days === 0 ? t('bdays.today') : `${t('bdays.in')} ${days} ${t('bdays.days')}`;
  const initial = (p.name || '?').trim().charAt(0);
  return `<div class="bday" data-act="openPerson" data-id="${p.id}">
    <div class="avatar">${U.esc(initial)}</div>
    <div class="grow">
      <div class="item-title">${U.esc(p.name)}</div>
      <div class="item-sub"><span>${U.parseISO(nb).getDate()} ${U.monthName(U.parseISO(nb).getMonth(), lang)}</span>${p.relation ? `<span>· ${U.esc(p.relation)}</span>` : ''}${days === 0 ? `<span style="color:var(--gold-soft)">· ${t('bdays.today')}</span>` : ''}</div>
    </div>
    ${p.greetedYear === new Date().getFullYear() ? `<span class="pill green tiny">${t('bdays.greeted')}</span>` : `<span class="pill ${days <= 7 ? 'gold' : ''} tiny">${days === 0 ? '🎂' : days}</span>`}
  </div>`;
}

// ---------- calendar ----------
export function viewCalendar(s) {
  const seg = ['year', 'month', 'week', 'day', 'agenda']
    .map((v) => `<button class="seg ${s.calView === v ? 'active' : ''}" data-act="calView" data-view="${v}">${t('cal.' + v)}</button>`)
    .join('');
  const head = calHead(s);
  const body = s.calView === 'year' ? yearView(s) : s.calView === 'month' ? monthView(s) : s.calView === 'week' ? weekView(s) : s.calView === 'day' ? dayView(s) : agendaView(s);
  return `<div class="segmented">${seg}</div>${head}${body}`;
}

function calHead(s) {
  const lang = L();
  const c = U.parseISO(s.cursor);
  let label = '';
  if (s.calView === 'year') label = String(c.getFullYear());
  else if (s.calView === 'month') label = `${U.monthName(c.getMonth(), lang)} ${c.getFullYear()}`;
  else if (s.calView === 'week') {
    const st = U.startOfWeek(c);
    label = `${st.getDate()} ${U.monthName(st.getMonth(), lang)} - ${U.addDays(st, 6).getDate()} ${U.monthName(U.addDays(st, 6).getMonth(), lang)}`;
  } else if (s.calView === 'day') label = U.fmtDateLong(c, lang);
  else label = String(c.getFullYear());
  return `<div class="cal-top">
    <button class="nav-btn" data-act="calStep" data-dir="-1" aria-label="prev">${lang === 'ar' ? '›' : '‹'}</button>
    <div class="cal-label">${label}</div>
    <button class="nav-btn" data-act="calStep" data-dir="1" aria-label="next">${lang === 'ar' ? '‹' : '›'}</button>
  </div>`;
}

function monthView(s) {
  const lang = L();
  const c = U.parseISO(s.cursor);
  const y = c.getFullYear(), m = c.getMonth();
  const first = new Date(y, m, 1);
  const start = U.startOfWeek(first, 6);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = U.addDays(start, i);
    const dISO = U.iso(d);
    const out = d.getMonth() !== m;
    const isToday = dISO === U.todayISO();
    const sel = dISO === s.selDate;
    const evs = s.eventsOn(dISO);
    const dots = evs.slice(0, 3).map((e) => `<i style="background:${catColor(e.cat)}"></i>`).join('');
    cells.push(`<button class="day-cell ${out ? 'out' : ''} ${isToday ? 'today' : ''} ${sel ? 'sel' : ''}" data-act="selDay" data-date="${dISO}">
      <span>${d.getDate()}</span><span class="hij">${U.hijriDay(d)}</span>${evs.length ? `<span class="day-dots">${dots}</span>` : ''}
    </button>`);
  }
  const dows = [6, 0, 1, 2, 3, 4, 5].map((i) => `<div class="dow">${U.dowName(new Date(2024, 0, 7 + i), lang, true)}</div>`).join('');
  return `<div class="month-grid">${dows}${cells.join('')}</div>${dayPreview(s)}`;
}

function dayPreview(s) {
  const evs = s.eventsOn(s.selDate);
  const tks = s.tasks.filter((x) => x.date === s.selDate);
  const lang = L();
  const d = U.parseISO(s.selDate);
  if (!evs.length && !tks.length) return `<div class="section"><div class="empty">${t('cal.noEvents')}</div></div>`;
  return `<div class="section">
    <div class="section-head"><span class="section-title">${U.fmtDateLong(d, lang)}</span>
      <button class="section-link" data-act="addEvent" data-date="${s.selDate}">+ ${t('cal.add')}</button></div>
    ${evs.map((e) => eventRow(e, s.selDate)).join('')}
    ${tks.map(taskRow).join('')}
  </div>`;
}

function yearView(s) {
  const lang = L();
  const y = U.parseISO(s.cursor).getFullYear();
  const months = [];
  for (let m = 0; m < 12; m++) {
    const first = new Date(y, m, 1);
    const start = U.startOfWeek(first, 6);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = U.addDays(start, i);
      if (d.getMonth() !== m) { cells.push('<span></span>'); continue; }
      const dISO = U.iso(d);
      const has = s.eventsOn(dISO).length > 0;
      const isToday = dISO === U.todayISO();
      cells.push(`<span class="${has ? 'has' : ''} ${isToday ? 'today' : ''}" data-act="selDay" data-date="${dISO}">${d.getDate()}</span>`);
    }
    months.push(`<div class="mini-month ${new Date(y, m, 1).getMonth() === U.parseISO(s.selDate).getMonth() && y === U.parseISO(s.selDate).getFullYear() ? 'active' : ''}" data-act="jumpMonth" data-month="${m}">
      <div class="mini-title">${U.monthName(m, lang)}</div>
      <div class="mini-grid">${cells.join('')}</div>
    </div>`);
  }
  return `<div class="year-grid">${months.join('')}</div>
    <div class="notice">${U.esc(U.hijriLabel(new Date(), lang))} · ${t('home.hijriNote')}</div>`;
}

function weekView(s) {
  const lang = L();
  const st = U.startOfWeek(U.parseISO(s.selDate || s.cursor));
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = U.addDays(st, i);
    const dISO = U.iso(d);
    const n = s.eventsOn(dISO).length;
    days.push(`<button class="week-day ${dISO === U.todayISO() ? 'today' : ''} ${dISO === s.selDate ? 'sel' : ''}" data-act="selDay" data-date="${dISO}">
      <span class="dow">${U.dowName(d, lang, true)}</span><span class="num">${d.getDate()}</span>
      <span class="day-dots">${n ? '<i style="background:var(--gold)"></i>' : ''}</span>
    </button>`);
  }
  return `<div class="week-grid">${days.join('')}</div>${dayPreview(s)}`;
}

function dayView(s) {
  const lang = L();
  const d = U.parseISO(s.selDate);
  const evs = s.eventsOn(s.selDate).slice().sort((a, b) => (a.allDay ? -1 : 1) - (b.allDay ? -1 : 1) || String(a.start || '').localeCompare(String(b.start || '')));
  const tks = s.tasks.filter((x) => x.date === s.selDate);
  const hours = [];
  for (let hh = 6; hh <= 23; hh++) {
    const slot = evs.filter((e) => !e.allDay && Number((e.start || '00:00').split(':')[0]) === hh);
    hours.push(`<div class="hour-row"><div class="hour-label">${U.fmtTime(U.pad(hh) + ':00', lang)}</div>
      <div class="hour-slot">${slot.map((e) => eventRow(e, s.selDate)).join('')}</div></div>`);
  }
  return `<div class="section">
    <div class="section-head"><span class="section-title">${U.fmtDateLong(d, lang)} · ${U.hijriLabel(d, lang)}</span>
      <button class="section-link" data-act="addEvent" data-date="${s.selDate}">+ ${t('cal.add')}</button></div>
    ${tks.length ? `<div style="margin-bottom:12px">${tks.map(taskRow).join('')}</div>` : ''}
    <div class="day-list">${hours.join('')}</div>
  </div>`;
}

function agendaView(s) {
  const lang = L();
  const from = U.todayISO();
  const to = U.iso(U.addDays(new Date(), 60));
  const groups = s.agenda(from, to);
  if (!groups.length) return `<div class="empty">${t('cal.noEvents')}</div>`;
  return groups.map((g) => `<div class="agenda-group">
    <div class="agenda-date">${U.fmtDateLong(U.parseISO(g.date), lang)}</div>
    ${g.events.map((e) => eventRow(e, g.date)).join('')}
    ${g.tasks.map(taskRow).join('')}
  </div>`).join('');
}

export function viewTasks(s) {
  const today = U.todayISO();
  let list = s.tasks.slice();
  if (s.taskFilter === 'today') list = list.filter((x) => !x.done && x.date === today);
  else if (s.taskFilter === 'overdue') list = list.filter((x) => !x.done && x.date && U.diffDays(today, x.date) < 0);
  else if (s.taskFilter === 'done') list = list.filter((x) => x.done);
  else list = list.filter((x) => !x.done);
  list.sort((a, b) => (a.done - b.done) || (b.priority - a.priority) || String(a.date || '9999').localeCompare(String(b.date || '9999')));
  const filters = ['today', 'overdue', 'all', 'done']
    .map((f) => `<button class="seg ${s.taskFilter === f ? 'active' : ''}" data-act="taskFilter" data-filter="${f}">${t('tasks.' + f)}</button>`).join('');
  return `<div class="segmented">${filters}</div>
    <div class="section-head"><span class="section-title">${list.length} ${t('tab.tasks')}</span>
      <button class="section-link" data-act="addTask">+ ${t('tasks.new')}</button></div>
    ${list.length ? list.map(taskRow).join('') : `<div class="empty">${t('tasks.empty')}</div>`}`;
}

export function viewGoals(s) {
  const goals = s.goals.slice().sort((a, b) => (a.status === 'done') - (b.status === 'done'));
  return `<div class="section-head"><span class="section-title">${goals.length} ${t('tab.goals')}</span>
      <button class="section-link" data-act="addGoal">+ ${t('goals.new')}</button></div>
    ${goals.length ? goals.map(goalCard).join('') : `<div class="empty">${t('goals.empty')}</div>`}`;
}

function goalCard(g) {
  const pct = g.target ? U.clamp(Math.round((Number(g.current || 0) / Number(g.target)) * 100), 0, 100) : U.clamp(Number(g.progress || 0), 0, 100);
  return `<div class="goal-card" data-act="openGoal" data-id="${g.id}">
    <div class="goal-head">
      <div class="goal-title">${U.esc(g.title)}</div>
      <span class="pill ${g.status === 'done' ? 'green' : ''} tiny">${g.status === 'done' ? t('goals.done') : t('goals.active')}</span>
    </div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="goal-meta"><span>${pct}%</span><span>${g.deadline ? U.parseISO(g.deadline).getFullYear() : ''}</span></div>
  </div>`;
}

export function viewMore(s) {
  const lang = L();
  const pct = s.habits.length ? Math.round((s.habits.filter((hb) => s.habitDoneToday(hb.id)).length / s.habits.length) * 100) : 0;
  const habitCards = s.habits.map((hb) => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = U.addDays(new Date(), -i);
      const dISO = U.iso(d);
      const on = s.habitDone(hb.id, dISO);
      days.push(`<button class="hday ${on ? 'on' : ''} ${dISO === U.todayISO() ? 'today' : ''}" data-act="toggleHabit" data-id="${hb.id}" data-date="${dISO}">${U.dowName(d, lang, true).slice(0, 1)}</button>`);
    }
    return `<div class="habit-card">
      <div class="grow"><div class="item-title">${U.esc(hb.name)}</div><div class="tiny dim">${t('habits.week')}</div></div>
      <div class="habit-days">${days.join('')}</div>
    </div>`;
  }).join('');

  return `<div class="section">
    <div class="section-head"><span class="section-title">${t('more.habits')}</span>
      <button class="section-link" data-act="addHabit">+ ${t('habits.new')}</button></div>
    <div class="card tight row between" style="margin-bottom:12px">
      <div class="row" style="gap:12px"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
      <div class="small dim">${t('habits.gentle')}</div></div>
    </div>
    ${habitCards || `<div class="empty">${t('habits.empty')}</div>`}
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">${t('more.bdays')}</span>
      <button class="section-link" data-act="addPerson">+ ${t('bdays.new')}</button></div>
    ${s.people.length ? s.peopleSorted.map(bdayRow).join('') : `<div class="empty">${t('bdays.empty')}</div>`}
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">مساحات شخصية</span></div>
    <div class="card">
      <button class="btn block" data-act="nav" data-tab="notebook" style="margin-bottom:9px">المفكرة (${s.notes.length})</button>
      <button class="btn block" data-act="nav" data-tab="archive" style="margin-bottom:9px">الأرشيف الشهري (${s.archive.length})</button>
      <button class="btn block" data-act="nav" data-tab="football" style="margin-bottom:9px">الكورة والأصحاب (${s.matches.length})</button>
      <button class="btn block" data-act="nav" data-tab="memories" style="margin-bottom:9px">ذكريات (${s.memories.length})</button>
      <button class="btn block" data-act="nav" data-tab="money" style="margin-bottom:9px">عدّاد الفلوس</button>
      <button class="btn block" data-act="nav" data-tab="arrivals" style="margin-bottom:9px">تشك ليست الوصول</button>
      <button class="btn block" data-act="nav" data-tab="worklog" style="margin-bottom:9px">أول ٩٠ يوم في الشغل</button>
      <button class="btn block" data-act="nav" data-tab="masters" style="margin-bottom:9px">الماجستير (${s.masters.length})</button>
      <button class="btn block" data-act="nav" data-tab="english">تعلم الإنجليزي</button>
    </div>
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">روابطي</span></div>
    <div class="card links-card">
      <a class="link-row" href="https://linktr.ee/Al.hassansaid" target="_blank" rel="noopener">
        <span>Linktree</span><span class="link-hint">كل الروابط</span></a>
      <a class="link-row" href="https://www.instagram.com/hassan_saaiid" target="_blank" rel="noopener"><span>Instagram</span><span class="link-hint">@hassan_saaiid</span></a>
      <a class="link-row" href="https://www.facebook.com/profile.php?id=100049933216470" target="_blank" rel="noopener"><span>Facebook</span><span class="link-hint">Alhassan Said</span></a>
      <a class="link-row" href="https://wa.me/201121623305" target="_blank" rel="noopener"><span>WhatsApp</span><span class="link-hint">+20 112 162 3305</span></a>
      <a class="link-row" href="https://www.linkedin.com/in/al-hassan-said-63ab18356" target="_blank" rel="noopener"><span>LinkedIn</span><span class="link-hint">Al-Hassan Said</span></a>
      <a class="link-row" href="https://websiitee.github.io/AlHassan-Said-portfolio.-" target="_blank" rel="noopener"><span>Portfolio</span><span class="link-hint">الموقع الشخصي</span></a>
    </div>
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">${t('more.data')}</span></div>
    <div class="card">
      <button class="btn block" data-act="exportJson" style="margin-bottom:9px">${t('set.exportJson')}</button>
      <button class="btn block" data-act="importJson" style="margin-bottom:9px">${t('set.importJson')}</button>
      <div class="btn-row" style="margin-top:0">
        <button class="btn sm" data-act="exportIcs">${t('set.exportIcs')}</button>
        <button class="btn sm" data-act="importIcs">${t('set.importIcs')}</button>
      </div>
      <div class="notice">${t('set.dataNote')}</div>
    </div>
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">${t('more.settings')}</span></div>
    <div class="card">
      <div class="list-row"><span class="lbl">${t('set.city')}</span>
        <select class="select" id="setCityId" style="max-width:170px;padding:8px 10px">
          ${CITIES.map((c) => `<option value="${c.id}" ${(s.settings.cityId || 'dammam') === c.id ? 'selected' : ''}>${c.ar}</option>`).join('')}
        </select></div>
      <div class="list-row"><span class="lbl">${t('set.theme')}</span>
        <button class="btn sm" data-act="toggleTheme">${s.settings.theme === 'light' ? t('set.light') : t('set.dark')}</button></div>
      <div class="list-row"><span class="lbl">${t('set.language')}</span>
        <button class="btn sm" data-act="toggleLang">${lang === 'ar' ? 'English' : 'العربية'}</button></div>
      <div class="list-row"><span class="lbl">${t('set.notifications')}</span>
        <button class="switch ${s.notifyOn ? 'on' : ''}" data-act="toggleNotify"><i></i></button></div>
      <div class="list-row"><span class="lbl">${t('set.install')}</span>
        <button class="btn sm" data-act="installApp">${t('set.install')}</button></div>
      <div class="notice">${t('set.notifyNote')}</div>
    </div>
  </div>

  <div class="section">
    <div class="section-head"><span class="section-title">${t('more.about')}</span></div>
    <div class="card">
      <div class="small">${t('about.body')}</div>
      <div class="tiny dim" style="margin-top:8px">${t('about.version')} 1.17 · ${t('app.tagline')} · ${window.__lifeosVersion || ''}</div>
      <div class="btn-row"><button class="btn sm danger" data-act="resetAll">${t('set.reset')}</button></div>
    </div>
  </div>`;
}

export { CATS, catColor, catName };

export function viewNotebook(s) {
  return `<div class="row between" style="margin-bottom:8px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
    </div>` + notebookHTML();
}
export function viewArchive(s) {
  return `<div class="row between" style="margin-bottom:8px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
    </div>` + archiveHTML();
}

export function viewFootball(s) { return footballHTML(); }

export function viewMemories(s) { return memoriesHTML(); }

export function viewMoney(s) { return moneyHTML(); }
export function viewArrivals(s) { return arrivalsHTML(); }
export function viewWorklog(s) { return worklogHTML(); }

export function viewMasters(s) { return mastersHTML(); }
export function viewSubject(s) { return subjectHTML(s.masterId); }

export function viewEnglish(s) { return englishHTML(); }
export function viewWords(s) { return wordsHTML(); }
export function viewWritings(s) { return writingsHTML(); }
export function viewRevision(s) { return revisionHTML(); }

export function viewJar(s) { return jarHTML(); }
