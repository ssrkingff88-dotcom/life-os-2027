// crud.js — create/update/delete for all records
import { state, reload, refresh, db, U } from './state.js';
import { t } from './i18n.js';
import * as F from './forms.js';

const val = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
const num = (id, d = 0) => { const v = val(id); return v === '' ? d : Number(v); };

export function openEvent(ev, dateISO) { state.ui.openSheet(F.eventForm(ev || null, dateISO, state)); }
export function openTask(tk, dateISO) { state.ui.openSheet(F.taskForm(tk || null, dateISO, state)); }
export function openGoal(g) { state.ui.openSheet(F.goalForm(g || null)); }
export function openPerson(p) { state.ui.openSheet(F.personForm(p || null)); }
export function openHabit(h) { state.ui.openSheet(F.habitForm(h || null)); }

export async function saveEvent(id) {
  const title = val('f_title').trim();
  if (!title) { state.ui.toast(t('form.title') + '?'); return; }
  const catEl = document.querySelector('#f_cat .chip.active');
  const rep = val('f_rep');
  const remindRaw = val('f_remind');
  const ev = {
    id: id || U.uid('ev'),
    title,
    cat: catEl ? catEl.dataset.val : 'faith',
    date: val('f_date') || U.todayISO(),
    allDay: !!document.getElementById('f_allday').checked,
    start: val('f_start'),
    end: val('f_end'),
    place: val('f_place'),
    notes: val('f_notes'),
    priority: num('f_prio', 1),
    repeat: { freq: rep || 'none' },
    remind: remindRaw === 'none' ? 'none' : Number(remindRaw),
    goalId: val('f_goal'),
    done: false,
    updatedAt: new Date().toISOString(),
  };
  const existing = id ? state.events.find((e) => e.id === id) : null;
  if (existing) { ev.done = !!existing.done; ev.createdAt = existing.createdAt; }
  else ev.createdAt = ev.updatedAt;
  await db.put('events', ev);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
  state.ui.toast(t('c.saved'));
}

export async function deleteEvent(id) {
  if (!confirm(t('c.confirmDelete'))) return;
  await db.del('events', id);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
  state.ui.toast(t('c.deleted'));
}

export async function saveTask(id) {
  const title = val('f_title').trim();
  if (!title) { state.ui.toast(t('form.title') + '?'); return; }
  const existing = id ? state.tasks.find((x) => x.id === id) : null;
  const tk = {
    id: id || U.uid('tk'),
    title,
    date: val('f_date'),
    priority: num('f_prio', 1),
    goalId: val('f_goal'),
    notes: val('f_notes'),
    done: existing ? !!existing.done : false,
    doneAt: existing ? existing.doneAt || null : null,
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
  };
  await db.put('tasks', tk);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
  state.ui.toast(t('c.saved'));
}

export async function toggleTask(id) {
  const tk = state.tasks.find((x) => x.id === id);
  if (!tk) return;
  tk.done = !tk.done;
  tk.doneAt = tk.done ? new Date().toISOString() : null;
  await db.put('tasks', tk);
  await reload();
  state.ui.render();
}

export async function deleteTask(id) {
  if (!confirm(t('c.confirmDelete'))) return;
  await db.del('tasks', id);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
  state.ui.toast(t('c.deleted'));
}

export async function saveGoal(id) {
  const title = val('f_title').trim();
  if (!title) { state.ui.toast(t('form.title') + '?'); return; }
  const existing = id ? state.goals.find((g) => g.id === id) : null;
  const g = {
    id: id || U.uid('gl'),
    title,
    target: val('f_target') === '' ? null : Number(val('f_target')),
    current: num('f_current', 0),
    deadline: val('f_deadline'),
    status: val('f_status'),
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
  };
  await db.put('goals', g);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
  state.ui.toast(t('c.saved'));
}

export async function deleteGoal(id) {
  if (!confirm(t('c.confirmDelete'))) return;
  await db.del('goals', id);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
}

export async function savePerson(id) {
  const name = val('f_name').trim();
  if (!name) { state.ui.toast(t('form.name') + '?'); return; }
  const existing = id ? state.people.find((p) => p.id === id) : null;
  const birthday = val('f_birthday') || (existing ? existing.birthday : '');
  const p = {
    id: id || U.uid('pp'),
    name,
    relation: val('f_relation'),
    birthday,
    phone: val('f_phone'),
    giftIdea: val('f_gift'),
    giftBudget: val('f_budget'),
    notes: val('f_notes'),
    memorial: val('f_memorial') === '1',
    passedOn: val('f_passedOn') || (existing ? existing.passedOn || '' : ''),
    greetedYear: existing ? existing.greetedYear || null : null,
    lastContact: existing ? existing.lastContact || null : null,
  };
  await db.put('people', p);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
  state.ui.toast(t('c.saved'));
}

export async function deletePerson(id) {
  if (!confirm(t('c.confirmDelete'))) return;
  await db.del('people', id);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
}

export async function greetPerson(id) {
  const p = state.people.find((x) => x.id === id);
  if (!p) return;
  p.greetedYear = new Date().getFullYear();
  p.lastContact = U.todayISO();
  await db.put('people', p);
  await reload();
  state.ui.render();
  state.ui.toast(t('bdays.greeted'));
}

export async function saveHabit(id) {
  const name = val('f_name').trim();
  if (!name) { state.ui.toast(t('form.name') + '?'); return; }
  const h = { id: id || U.uid('hb'), name, createdAt: new Date().toISOString() };
  await db.put('habits', h);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
  state.ui.toast(t('c.saved'));
}

export async function deleteHabit(id) {
  if (!confirm(t('c.confirmDelete'))) return;
  await db.del('habits', id);
  await reload();
  state.ui.closeSheet();
  state.ui.render();
}

export async function toggleHabit(habitId, dateISO) {
  const key = habitId + ':' + dateISO;
  const found = state.habitLogs.find((l) => l.id === key);
  if (found) {
    await db.del('habitLogs', key);
  } else {
    await db.put('habitLogs', { id: key, habitId, date: dateISO, done: true });
  }
  await reload();
  state.ui.render();
}
