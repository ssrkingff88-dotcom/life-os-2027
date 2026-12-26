// state.js — shared app state and data loading
import * as db from './db.js';
import * as U from './util.js';
import { setLang } from './i18n.js';

export const state = {
  tab: 'today',
  calView: 'month',
  cursor: U.todayISO(),
  selDate: U.todayISO(),
  taskFilter: 'today',
  settings: { lang: 'ar', theme: 'dark', city: 'الدمام', tz: 'Asia/Riyadh', notifications: false },
  events: [],
  tasks: [],
  goals: [],
  habits: [],
  habitLogs: [],
  people: [],
  notes: [],
  archive: [],
  media: [],
  checkins: [],
  reviews: [],
  matches: [],
  memories: [],
  money: [],
  arrivals: [],
  worklog: [],
  masters: [],
  engDays: [],
  words: [],
  writings: [],
  revisions: [],
  jar: [],
  gratitude: [],
  doseLang: 'ar',
  masterId: null,
  memUrls: {},
  memCat: 'alone',
  mediaUrls: {},
  noteQuery: '',
  notifyOn: false,
  ready: false,
  ui: { render() {}, toast() {}, openSheet() {}, closeSheet() {} },

  eventsOn(dateISO) {
    const out = [];
    for (const ev of this.events) {
      if (!ev.date) continue;
      if (ev.date === dateISO) { out.push({ ...ev, _date: dateISO }); continue; }
      if (ev.repeat && ev.repeat.freq && ev.repeat.freq !== 'none') {
        if (U.occurrences(ev, dateISO, dateISO).length) out.push({ ...ev, _date: dateISO });
      }
    }
    return out.sort((a, b) => (a.allDay ? -1 : 0) - (b.allDay ? -1 : 0) || String(a.start || '99').localeCompare(String(b.start || '99')));
  },

  agenda(fromISO, toISO) {
    const map = new Map();
    const from = U.parseISO(fromISO), to = U.parseISO(toISO);
    for (let d = new Date(from); d <= to; d = U.addDays(d, 1)) {
      const dISO = U.iso(d);
      const evs = this.eventsOn(dISO);
      const tks = this.tasks.filter((x) => x.date === dISO && !x.done);
      if (evs.length || tks.length) map.set(dISO, { date: dISO, events: evs, tasks: tks });
    }
    return [...map.values()];
  },

  habitDone(habitId, dateISO) {
    return this.habitLogs.some((l) => l.habitId === habitId && l.date === dateISO && l.done);
  },
  habitDoneToday(habitId) { return this.habitDone(habitId, U.todayISO()); },

  get todayEvents() { return this.eventsOn(U.todayISO()); },

  get upcomingBdays() {
    return this.people
      .filter((p) => !p.memorial)
      .map((p) => ({ p, nb: U.nextBirthday(p) }))
      .filter((x) => x.nb && U.diffDays(U.todayISO(), x.nb) <= 90)
      .sort((a, b) => a.nb.localeCompare(b.nb))
      .map((x) => x.p);
  },

  get peopleSorted() {
    return this.people.slice().sort((a, b) => {
      if (!!a.memorial !== !!b.memorial) return a.memorial ? 1 : -1;
      const na = U.nextBirthday(a) || '9999', nb = U.nextBirthday(b) || '9999';
      return na.localeCompare(nb);
    });
  },
};

export async function reload() {
  await db.openDB();
  const [events, tasks, goals, habits, habitLogs, people, notes, archive, media, checkins, reviews, matches, memories, money, arrivals, worklog, masters, engDays, words, writings, revisions, jar, gratitude, settings] = await Promise.all([
    db.all('events'), db.all('tasks'), db.all('goals'), db.all('habits'), db.all('habitLogs'), db.all('people'),
    db.all('notes'), db.all('archive'), db.all('media'), db.all('checkins'), db.all('reviews'), db.all('matches'), db.all('memories'), db.all('money'), db.all('arrivals'), db.all('worklog'), db.all('masters'), db.all('engDays'), db.all('words'), db.all('writings'), db.all('revisions'), db.all('jar'), db.all('gratitude'), db.getSettings(),
  ]);
  state.events = events;
  state.tasks = tasks;
  state.goals = goals;
  state.habits = habits;
  state.habitLogs = habitLogs;
  state.people = people;
  state.notes = notes;
  state.archive = archive;
  state.media = media;
  state.checkins = checkins;
  state.reviews = reviews;
  state.matches = matches;
  state.memories = memories;
  state.money = money;
  state.arrivals = arrivals;
  state.worklog = worklog;
  state.masters = masters.sort((a, b) => (a.order || 0) - (b.order || 0));
  state.engDays = engDays;
  state.words = words;
  state.writings = writings;
  state.revisions = revisions;
  state.jar = jar;
  state.gratitude = gratitude;
  state.doseLang = (settings && settings.doseLang) || 'ar';
  state.mediaUrls = {};
  for (const m of media) {
    try { state.mediaUrls[m.id] = URL.createObjectURL(m.blob); } catch (e) { /* skip */ }
  }
  state.memUrls = {};
  for (const m of memories) {
    try { state.memUrls[m.id] = URL.createObjectURL(m.blob); } catch (e) { /* skip */ }
  }
  if (settings) state.settings = { ...state.settings, ...settings };
  setLang(state.settings.lang || 'ar');
  state.notifyOn = !!state.settings.notifications && typeof Notification !== 'undefined' && Notification.permission === 'granted';
  state.ready = true;
}

export async function saveSettings(patch) {
  state.settings = await db.setSettings(patch);
  return state.settings;
}

export function refresh() { state.ui.render(); }
export { db, U };
