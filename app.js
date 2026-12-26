// app.js — boot, routing, rendering, event delegation
import { state, reload, saveSettings, db, U } from './state.js';
import { t, getLang } from './i18n.js';
import * as V from './views.js';
import * as C from './crud.js';
import * as X from './extra.js';
import * as ECO from './eco.js';
import * as LIFE from './life.js';
import * as FOOT from './foot.js';
import { CITIES } from './pray.js';
import * as MEM from './mem.js';
import * as WORK from './work.js';
import * as MST from './masters.js';
import * as ENG from './english.js';
import * as HAP from './happy.js';

const $ = (s) => document.querySelector(s);

const DEFAULT_SETTINGS = {
  lang: 'ar', theme: 'dark', city: 'الدمام', cityId: 'dammam', country: 'SA',
  notifications: false, quiet: { from: '23:00', to: '06:00' }, weekStart: 6, onboarded: true,
};

async function seed() {
  const seeded = await db.metaGet('seeded');
  if (seeded) return;
  await saveSettings(DEFAULT_SETTINGS);
  await db.metaSet('seeded', new Date().toISOString());
}

function render() {
  const lang = getLang();
  document.body.dataset.tab = state.tab;
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
  const sub = $('#brandSub');
  if (sub) sub.textContent = lang === 'ar' ? '٢٠٢٧' : '2027';
  const fab = $('#fab');
  fab.hidden = state.tab === 'more';
  let html = '';
  if (!state.ready) html = '<div class="empty">...</div>';
  else if (state.tab === 'today') html = V.viewToday(state);
  else if (state.tab === 'calendar') html = V.viewCalendar(state);
  else if (state.tab === 'tasks') html = V.viewTasks(state);
  else if (state.tab === 'goals') html = V.viewGoals(state);
  else if (state.tab === 'notebook') html = V.viewNotebook(state);
  else if (state.tab === 'archive') html = V.viewArchive(state);
  else if (state.tab === 'football') html = V.viewFootball(state);
  else if (state.tab === 'memories') html = V.viewMemories(state);
  else if (state.tab === 'money') html = V.viewMoney(state);
  else if (state.tab === 'arrivals') html = V.viewArrivals(state);
  else if (state.tab === 'worklog') html = V.viewWorklog(state);
  else if (state.tab === 'masters') html = V.viewMasters(state);
  else if (state.tab === 'master') html = V.viewSubject(state);
  else if (state.tab === 'english') html = V.viewEnglish(state);
  else if (state.tab === 'words') html = V.viewWords(state);
  else if (state.tab === 'writings') html = V.viewWritings(state);
  else if (state.tab === 'revision') html = V.viewRevision(state);
  else if (state.tab === 'jar') html = V.viewJar(state);
  else html = V.viewMore(state);
  $('#view').innerHTML = html;
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2200);
}

function openSheet(html) {
  $('#sheetBody').innerHTML = html;
  $('#sheetWrap').hidden = false;
}
function closeSheet() {
  $('#sheetWrap').hidden = true;
  $('#sheetBody').innerHTML = '';
}

function fabSheet() {
  openSheet(`<h2>${t('c.add')}</h2>
    <div class="btn-row" style="margin-top:0">
      <button class="btn primary" data-act="addEvent" data-date="${state.selDate}">${t('form.newEvent')}</button>
      <button class="btn" data-act="addTask" data-date="${state.selDate}">${t('form.newTask')}</button>
    </div>
    <div class="btn-row"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`);
}

// ---------- delegation ----------
const ACTIONS = {
  nav: (el) => { state.tab = el.dataset.tab; render(); window.scrollTo({ top: 0 }); },
  ciToggle: async (el) => {
    const c = LIFE.todayCheckin();
    c[el.dataset.id] = !c[el.dataset.id];
    await db.put('checkins', c); await reload(); render();
  },
  ciPrayer: async (el) => {
    const c = LIFE.todayCheckin();
    c.prayers = c.prayers || {};
    c.prayers[el.dataset.id] = !c.prayers[el.dataset.id];
    await db.put('checkins', c); await reload(); render();
  },
  noteNew: () => openSheet(LIFE.noteFormHTML(null)),
  noteOpen: (el) => {
    const n = state.notes.find((x) => x.id === el.dataset.id);
    if (n) openSheet(LIFE.noteFormHTML(n));
  },
  noteSave: async (el) => {
    const id = el.dataset.id;
    const title = (document.getElementById('n_title') || {}).value || '';
    const text = (document.getElementById('n_text') || {}).value || '';
    const existing = id ? state.notes.find((x) => x.id === id) : null;
    const rec = { id: id || U.uid('nt'), title: title.trim(), text, date: existing ? existing.date : U.todayISO(), createdAt: existing ? existing.createdAt : new Date().toISOString(), updatedAt: new Date().toISOString() };
    await db.put('notes', rec); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  noteDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('notes', el.dataset.id); await reload(); closeSheet(); render();
  },
  archAdd: (el) => openSheet(LIFE.archiveAddHTML(el.dataset.month)),
  archSave: async (el) => {
    const month = el.dataset.month;
    const fileInput = document.getElementById('a_file');
    const title = (document.getElementById('a_title') || {}).value || '';
    const text = (document.getElementById('a_text') || {}).value || '';
    const files = fileInput && fileInput.files ? [...fileInput.files] : [];
    for (const f of files) {
      const mid = U.uid('md');
      await db.put('media', { id: mid, blob: f, mime: f.type, name: f.name, size: f.size });
      await db.put('archive', { id: U.uid('ar'), month, kind: f.type.startsWith('video') ? 'video' : 'photo', mediaId: mid, title, text: '', date: U.todayISO(), createdAt: new Date().toISOString() });
    }
    if (text.trim() || (!files.length && title.trim())) {
      await db.put('archive', { id: U.uid('ar'), month, kind: 'note', title, text, date: U.todayISO(), createdAt: new Date().toISOString() });
    }
    await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  archOpen: (el) => {
    const a = state.archive.find((x) => x.id === el.dataset.id);
    if (!a) return;
    const url = state.mediaUrls[a.mediaId] || '';
    openSheet(`<h2>${U.esc(a.title || 'ذكرى')}</h2>
      ${a.kind === 'photo' ? `<img src="${url}" style="width:100%;border-radius:16px" alt="">` : `<video src="${url}" controls style="width:100%;border-radius:16px"></video>`}
      <div class="tiny dim" style="margin-top:8px">${a.date}</div>
      <div class="btn-row"><button class="btn ghost" data-act="closeSheet">${t('c.close')}</button></div>`);
  },
  doseLang: async () => {
    const next = state.doseLang === 'en' ? 'ar' : 'en';
    await saveSettings({ doseLang: next });
    state.doseLang = next;
    render();
  },
  doseFav: async (el) => {
    const d = HAP.doseOfDay(el.dataset.slot);
    const cur = state.jar.find((j) => j.text === d.text);
    if (cur) await db.del('jar', cur.id);
    else await db.put('jar', { id: U.uid('jar'), text: d.text, author: d.author || '', work: d.work || '', lang: state.doseLang, slot: el.dataset.slot, at: new Date().toISOString() });
    await reload(); render();
    toast(cur ? 'شيلتها من البرطمان' : 'دخلت البرطمان');
  },
  doseShare: async (el) => {
    const d = HAP.doseOfDay(el.dataset.slot);
    const text = d.author ? `${d.text}\n— ${d.author}${d.work ? ', ' + d.work : ''}` : d.text;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('اتنسخت'); } catch (e) { toast('مش قادر ينسخ'); }
  },
  jarShare: async (el) => {
    const j = state.jar.find((x) => x.id === el.dataset.id);
    if (!j) return;
    const text = j.author ? `${j.text}\n— ${j.author}${j.work ? ', ' + j.work : ''}` : j.text;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('اتنسخت'); } catch (e) { toast('مش قادر ينسخ'); }
  },
  jarRemove: async (el) => {
    await db.del('jar', el.dataset.id); await reload(); render();
  },
  gratSave: async () => {
    const el = document.getElementById('gratInput');
    const text = ((el && el.value) || '').trim();
    if (!text) { toast('اكتب سطر صغير'); return; }
    await db.put('gratitude', { id: U.todayISO(), text, at: new Date().toISOString() });
    await reload(); render(); toast('اتحفظ');
  },
  engToggle: async (el) => {
    const iso = U.todayISO();
    const rec = state.engDays.find((d) => d.id === iso) || { id: iso, done: {} };
    rec.done = rec.done || {};
    rec.done[el.dataset.block] = !rec.done[el.dataset.block];
    await db.put('engDays', rec); await reload(); render();
  },
  wordAdd: () => openSheet(ENG.wordFormHTML(null)),
  wordOpen: (el) => {
    const w = state.words.find((x) => x.id === el.dataset.id);
    if (w) openSheet(ENG.wordFormHTML(w));
  },
  wordSave: async (el) => {
    const id = el.dataset.id;
    const val = (k) => ((document.getElementById(k) || {}).value || '').trim();
    const word = val('w_word');
    if (!word) { toast('اكتب الكلمة'); return; }
    const cur = id ? state.words.find((x) => x.id === id) : null;
    const rec = {
      id: id || U.uid('wrd'), word,
      meaning: val('w_meaning'), ipa: val('w_ipa'), colloc: val('w_colloc'), sentence: val('w_sentence'),
      date: cur ? cur.date : U.todayISO(), createdAt: cur ? cur.createdAt : new Date().toISOString(),
    };
    await db.put('words', rec); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  wordDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('words', el.dataset.id); await reload(); closeSheet(); render();
  },
  writingAdd: () => openSheet(ENG.writingFormHTML(null)),
  writingOpen: (el) => {
    const w = state.writings.find((x) => x.id === el.dataset.id);
    if (w) openSheet(ENG.writingFormHTML(w));
  },
  writingSave: async (el) => {
    const id = el.dataset.id;
    const text = ((document.getElementById('wr_text') || {}).value || '').trim();
    if (!text) { toast('اكتب النص'); return; }
    const rec = {
      id: id || U.uid('wrt'), text,
      corrected: ((document.getElementById('wr_fixed') || {}).value || '').trim(),
      date: (document.getElementById('wr_date') || {}).value || U.todayISO(),
      createdAt: id ? undefined : new Date().toISOString(),
    };
    await db.put('writings', rec); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  writingDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('writings', el.dataset.id); await reload(); closeSheet(); render();
  },
  revEdit: () => openSheet(ENG.revFormHTML()),
  revSave: async () => {
    const mistakes = ((document.getElementById('rv_mistakes') || {}).value || '').trim();
    await db.put('revisions', { id: ENG.weekId(), mistakes, at: new Date().toISOString() });
    await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  masterAdd: () => openSheet(MST.masterFormHTML(null)),
  masterOpen: (el) => { state.masterId = el.dataset.id; state.tab = 'master'; render(); window.scrollTo({ top: 0 }); },
  masterBack: () => { state.tab = 'masters'; render(); },
  masterEdit: (el) => openSheet(MST.masterFormHTML(MST.getSubject(el.dataset.id))),
  masterSave: async (el) => {
    const id = el.dataset.id;
    const title = ((document.getElementById('ms_title') || {}).value || '').trim();
    if (!title) { toast('اكتب اسم المادة'); return; }
    const kind = (document.querySelector('[data-act="msKind"].active') || {}).dataset;
    const cur = id ? MST.getSubject(id) : null;
    const rec = cur ? Object.assign({}, cur, { title, kind: (kind && kind.val) || null })
      : { id: U.uid('msub'), title, kind: (kind && kind.val) || null, note: '', order: state.masters.length, doctors: [] };
    await db.put('masters', rec);
    if (!id) state.masterId = rec.id;
    await reload(); closeSheet();
    if (id) { state.tab = 'master'; state.masterId = id; }
    render(); toast(t('c.saved'));
  },
  masterDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('masters', el.dataset.id);
    state.masterId = null; state.tab = 'masters';
    await reload(); closeSheet(); render();
  },
  msKind: (el) => {
    const box = el.parentElement;
    box.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    el.classList.add('active');
  },
  masterDocAdd: (el) => openSheet(MST.docFormHTML(el.dataset.id, null)),
  masterDocOpen: (el) => {
    const s = MST.getSubject(el.dataset.sid);
    const d = s && (s.doctors || []).find((x) => x.id === el.dataset.did);
    if (d) openSheet(MST.docFormHTML(el.dataset.sid, d));
  },
  masterDocSave: async (el) => {
    const sid = el.dataset.sid, did = el.dataset.did;
    const name = ((document.getElementById('md_name') || {}).value || '').trim();
    if (!name) { toast('اكتب اسم الدكتور'); return; }
    const s = MST.getSubject(sid);
    if (!s) return;
    s.doctors = s.doctors || [];
    if (did) {
      const d = s.doctors.find((x) => x.id === did);
      if (d) d.name = name;
    } else {
      s.doctors.push({ id: U.uid('mdoc'), name, note: '', noteAt: '', files: [] });
    }
    await db.put('masters', s); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  masterDocDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    const s = MST.getSubject(el.dataset.sid);
    if (!s) return;
    const d = (s.doctors || []).find((x) => x.id === el.dataset.did);
    if (d) for (const f of d.files || []) await db.del('media', f.mediaId);
    s.doctors = (s.doctors || []).filter((x) => x.id !== el.dataset.did);
    await db.put('masters', s); await reload(); closeSheet(); render();
  },
  masterDocNote: (el) => {
    const s = MST.getSubject(el.dataset.sid);
    const d = s && (s.doctors || []).find((x) => x.id === el.dataset.did);
    if (d) openSheet(MST.noteFormHTML('ملاحظة ' + d.name, d.note, 'masterDocNoteSave', { sid: el.dataset.sid, did: el.dataset.did }));
  },
  masterDocNoteSave: async (el) => {
    const s = MST.getSubject(el.dataset.sid);
    const d = s && (s.doctors || []).find((x) => x.id === el.dataset.did);
    if (!d) return;
    d.note = ((document.getElementById('nt_val') || {}).value || '').trim();
    d.noteAt = new Date().toISOString();
    await db.put('masters', s); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  masterNote: (el) => {
    const s = MST.getSubject(el.dataset.id);
    if (s) openSheet(MST.noteFormHTML('ملاحظة المادة', s.note, 'masterNoteSave', { id: s.id }));
  },
  masterNoteSave: async (el) => {
    const s = MST.getSubject(el.dataset.id);
    if (!s) return;
    s.note = ((document.getElementById('nt_val') || {}).value || '').trim();
    s.noteAt = new Date().toISOString();
    await db.put('masters', s); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  masterFileAdd: (el) => MST.pickFiles(el.dataset.sid, el.dataset.did),
  masterFileOpen: (el) => {
    const s = MST.getSubject(el.dataset.sid);
    const d = s && (s.doctors || []).find((x) => x.id === el.dataset.did);
    const f = d && (d.files || []).find((x) => x.id === el.dataset.fid);
    if (f) MST.openFile(f.mediaId, f.name);
  },
  moneyEdit: () => openSheet(WORK.moneyFormHTML()),
  moneySave: async () => {
    const n = (id) => Number((document.getElementById(id) || {}).value || 0);
    await saveSettings({ money: { salary: n('mo_salary'), parents: n('mo_parents'), grandma: n('mo_grandma'), loan: n('mo_loan'), fund: n('mo_fund'), commission: n('mo_comm'), startMonth: U.todayISO().slice(0, 7) } });
    await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  moneyMark: async (el) => {
    const month = el.dataset.month;
    const fund = Number((state.settings.money || {}).fund || 0);
    await db.put('money', { id: month, fund });
    await reload(); render(); toast(t('c.saved'));
  },
  arrivalAdd: () => openSheet(WORK.arrivalFormHTML(null)),
  arrivalOpen: (el) => {
    const a = state.arrivals.find((x) => x.id === el.dataset.id);
    if (a) openSheet(WORK.arrivalFormHTML(a));
  },
  arrStatus: (el) => {
    const box = el.parentElement;
    box.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    el.classList.add('active');
  },
  arrivalSave: async (el) => {
    const id = el.dataset.id;
    const title = ((document.getElementById('a_title') || {}).value || '').trim();
    if (!title) { toast('اكتب اسم البند'); return; }
    const status = (document.querySelector('[data-act="arrStatus"].active') || {}).dataset;
    const rec = {
      id: id || U.uid('ar2'), title,
      status: status && status.val ? status.val : 'todo',
      date: (document.getElementById('a_date') || {}).value || '',
      note: (document.getElementById('a_note') || {}).value || '',
    };
    await db.put('arrivals', rec); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  arrivalDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('arrivals', el.dataset.id); await reload(); closeSheet(); render();
  },
  logAdd: () => openSheet(WORK.logFormHTML(null)),
  logOpen: (el) => {
    const e = state.worklog.find((x) => x.id === el.dataset.id);
    if (e) openSheet(WORK.logFormHTML(e));
  },
  logKind: (el) => {
    const box = el.parentElement;
    box.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    el.classList.add('active');
  },
  logSave: async (el) => {
    const id = el.dataset.id;
    const text = ((document.getElementById('l_text') || {}).value || '').trim();
    if (!text) { toast('اكتب سطر'); return; }
    const kind = (document.querySelector('[data-act="logKind"].active') || {}).dataset;
    const rec = { id: id || U.uid('wl'), kind: kind && kind.val ? kind.val : 'learned', text, date: (document.getElementById('l_date') || {}).value || U.todayISO() };
    await db.put('worklog', rec); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  logDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('worklog', el.dataset.id); await reload(); closeSheet(); render();
  },
  logSummary: async () => {
    const text = WORK.summaryText();
    openSheet(`<h2>الملخص</h2><textarea class="textarea" style="min-height:240px;font-size:12.5px">${text.replace(/</g,'&lt;')}</textarea>
      <div class="btn-row"><button class="btn primary" data-act="logShare">ابعت / انسخ</button>
        <button class="btn ghost" data-act="closeSheet">${t('c.close')}</button></div>`);
  },
  logShare: async () => {
    const text = WORK.summaryText();
    if (navigator.share) { try { await navigator.share({ title: 'ملخص ٩٠ يوم', text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('اتنسخ'); } catch (e) { toast('مش قادر ينسخ'); }
  },
  memCat: (el) => { state.memCat = el.dataset.cat; render(); },
  memImport: () => MEM.importMemories(),
  memOpen: (el) => {
    const m = state.memories.find((x) => x.id === el.dataset.id);
    if (m) openSheet(MEM.memSheetHTML(m));
  },
  memDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('memories', el.dataset.id); await reload(); closeSheet(); render();
  },
  footAdd: () => openSheet(FOOT.matchFormHTML()),
  footSave: async () => {
    const val = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
    const rec = { id: U.uid('mt'), date: val('m_date') || U.todayISO(), time: val('m_time'), note: val('m_note'), feedback: '', createdAt: new Date().toISOString() };
    await db.put('matches', rec); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  footOpen: (el) => {
    const m = state.matches.find((x) => x.id === el.dataset.id);
    if (m) openSheet(FOOT.matchSheetHTML(m));
  },
  footFeedback: (el) => {
    const m = state.matches.find((x) => x.id === el.dataset.id);
    if (m) openSheet(FOOT.feedbackFormHTML(m));
  },
  footFeedbackSave: async (el) => {
    const m = state.matches.find((x) => x.id === el.dataset.id);
    if (!m) return;
    const val = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
    const parts = [];
    if (val('f_played')) parts.push(val('f_played'));
    if (val('f_goals')) parts.push('جون: ' + val('f_goals'));
    if (val('f_mates')) parts.push(val('f_mates'));
    m.feedback = parts.join(' · ');
    await db.put('matches', m); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  footDelete: async (el) => {
    if (!confirm(t('c.confirmDelete'))) return;
    await db.del('matches', el.dataset.id); await reload(); closeSheet(); render();
  },
  monthReview: () => openSheet(LIFE.monthReviewFormHTML()),
  ratePick: (el) => {
    const grp = el.parentElement;
    grp.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    el.classList.add('active');
  },
  reviewSave: async (el) => {
    const ratings = {};
    document.querySelectorAll('[data-act="ratePick"].active').forEach((c) => { ratings[c.dataset.crit] = Number(c.dataset.val); });
    const rec = {
      id: el.dataset.month, month: el.dataset.month, ratings,
      win: (document.getElementById('rv_win') || {}).value || '',
      block: (document.getElementById('rv_block') || {}).value || '',
      next: (document.getElementById('rv_next') || {}).value || '',
      createdAt: new Date().toISOString(),
    };
    await db.put('reviews', rec); await reload(); closeSheet(); render(); toast(t('c.saved'));
  },
  calView: (el) => { state.calView = el.dataset.view; render(); },
  calStep: (el) => {
    const dir = Number(el.dataset.dir);
    const c = U.parseISO(state.cursor);
    if (state.calView === 'year') c.setFullYear(c.getFullYear() + dir);
    else if (state.calView === 'month') c.setMonth(c.getMonth() + dir);
    else if (state.calView === 'week') c.setDate(c.getDate() + 7 * dir);
    else c.setDate(c.getDate() + dir);
    state.cursor = U.iso(c);
    if (state.calView === 'day') state.selDate = U.iso(c);
    render();
  },
  jumpMonth: (el) => {
    const c = U.parseISO(state.cursor);
    state.cursor = U.iso(new Date(c.getFullYear(), Number(el.dataset.month), 1));
    state.calView = 'month';
    render();
  },
  selDay: (el) => { state.selDate = el.dataset.date; state.cursor = el.dataset.date; render(); },
  taskFilter: (el) => { state.taskFilter = el.dataset.filter; render(); },
  addEvent: (el) => C.openEvent(null, el.dataset.date || state.selDate),
  addTask: (el) => C.openTask(null, el.dataset.date || state.selDate),
  addGoal: () => C.openGoal(null),
  addHabit: () => C.openHabit(null),
  addPerson: () => C.openPerson(null),
  openEvent: (el) => {
    const ev = state.events.find((e) => e.id === el.dataset.id);
    if (ev) C.openEvent(ev, el.dataset.date);
  },
  openTask: (el) => {
    const tk = state.tasks.find((x) => x.id === el.dataset.id);
    if (tk) C.openTask(tk);
  },
  openGoal: (el) => {
    const g = state.goals.find((x) => x.id === el.dataset.id);
    if (g) C.openGoal(g);
  },
  openPerson: (el) => {
    const p = state.people.find((x) => x.id === el.dataset.id);
    if (p) C.openPerson(p);
  },
  toggleTask: (el) => C.toggleTask(el.dataset.id),
  toggleHabit: (el) => C.toggleHabit(el.dataset.id, el.dataset.date),
  greetPerson: (el) => C.greetPerson(el.dataset.id),
  pickCat: (el) => {
    el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    el.classList.add('active');
  },
  saveEvent: (el) => C.saveEvent(el.dataset.id),
  deleteEvent: (el) => C.deleteEvent(el.dataset.id),
  saveTask: (el) => C.saveTask(el.dataset.id),
  deleteTask: (el) => C.deleteTask(el.dataset.id),
  saveGoal: (el) => C.saveGoal(el.dataset.id),
  deleteGoal: (el) => C.deleteGoal(el.dataset.id),
  pMemorial: (el) => {
    const hidden = document.getElementById('f_memorial');
    if (!hidden) return;
    const on = hidden.value !== '1';
    hidden.value = on ? '1' : '0';
    el.classList.toggle('active', on);
  },
  savePerson: (el) => C.savePerson(el.dataset.id),
  deletePerson: (el) => C.deletePerson(el.dataset.id),
  saveHabit: (el) => C.saveHabit(el.dataset.id),
  deleteHabit: (el) => C.deleteHabit(el.dataset.id),
  closeSheet: () => { closeSheet(); render(); },
  exportJson: () => X.exportJson(),
  importJson: () => X.importJson(),
  exportIcs: () => X.exportIcs(),
  importIcs: () => X.importIcs(),
  toggleTheme: () => X.toggleTheme(),
  toggleLang: () => X.toggleLang(),
  toggleNotify: () => X.toggleNotify(),
  resetAll: () => X.resetAll(),
  installApp: () => X.promptInstall(),
  ecoStart: (el) => {
    ECO.startWizard(el.dataset.kind || 'new');
    openSheet(ECO.wizardHTML());
  },
  ecoPickKind: (el) => {
    const w = ECO.wizard();
    w.kind = el.dataset.kind;
    w.typeId = w.kind === 'review' ? 'review' : (w.typeId && w.typeId !== 'review' ? w.typeId : null);
    w.outputs.parts = ECO.defaultParts(w.kind);
    openSheet(ECO.wizardHTML());
  },
  ecoPickType: (el) => {
    ECO.pickType(el.dataset.type);
    openSheet(ECO.wizardHTML());
  },
  ecoPickFormat: (el) => {
    ECO.pickFormat(el.dataset.format);
    openSheet(ECO.wizardHTML());
  },
  ecoPickPart: (el) => {
    ECO.togglePart(el.dataset.part);
    openSheet(ECO.wizardHTML());
  },
  ecoNext: async () => {
    const w = ECO.wizard();
    if (!w) return;
    if (w.step === 2) {
      ECO.readStepInputs();
      const missing = ECO.validateStep();
      if (missing.length) { toast('ناقص: ' + missing.slice(0, 2).join('، ')); return; }
    }
    if (w.step === 3) {
      await saveSettings({ project: { ...w.answers } });
      state.settings.project = { ...w.answers };
      await ECO.saveBrief();
    }
    w.step = Math.min(w.step + 1, 5);
    openSheet(ECO.wizardHTML());
  },
  ecoBack: () => {
    const w = ECO.wizard();
    if (!w) return;
    w.step = Math.max(w.step - 1, 0);
    openSheet(ECO.wizardHTML());
  },
  ecoDownload: () => {
    ECO.downloadBrief();
    toast('الملف اتنزل');
  },
  ecoShare: async () => {
    const res = await ECO.shareText(ECO.buildBrief());
    if (res === 'shared') toast('اتفتح شيت المشاركة — اختار Instinct');
    else if (res === 'copied') toast('اتنسخ. الصقه في شات Instinct');
    else if (res === 'aborted') return;
    else toast('مش قادر يشارك، نزّل الملف وابعته');
  },
  ecoRestart: () => {
    ECO.resetWizard();
    closeSheet();
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  if (el.tagName === 'A') return;
  e.preventDefault();
  e.stopPropagation();
  fn(el);
});

document.addEventListener('change', async (e) => {
  if (e.target.id === 'setCityId') {
    const id = e.target.value;
    const city = CITIES.find((c) => c.id === id);
    await saveSettings({ cityId: id, city: city ? city.ar : '' });
    await reload();
    render();
    toast(t('c.saved'));
  }
});

$('#sheetBackdrop').addEventListener('click', closeSheet);
$('#fab').addEventListener('click', fabSheet);
$('#btnTheme').addEventListener('click', () => X.toggleTheme());
$('#btnLang').addEventListener('click', () => X.toggleLang());

async function boot() {
  state.ui = { render, toast, openSheet, closeSheet, reload, reloadMemories: reload };
  await db.openDB();
  await seed();
  await reload();
  if (!state.masters.length && !(await db.metaGet('masters_seeded'))) {
    let i = 0;
    for (const m of MST.MASTERS_SEED) {
      await db.put('masters', {
        id: U.uid('msub'), title: m.title, kind: m.kind, note: '', order: i++,
        doctors: m.doctors.map((n) => ({ id: U.uid('mdoc'), name: n, note: '', noteAt: '', files: [] })),
      });
    }
    await db.metaSet('masters_seeded', new Date().toISOString());
    await reload();
  }
  if (!state.arrivals.length && !(await db.metaGet('arrivals_seeded'))) {
    for (const it of WORK.ARRIVAL_DEFAULT) await db.put('arrivals', { id: it.id, title: it.title, status: 'todo', date: '', note: '' });
    await db.metaSet('arrivals_seeded', new Date().toISOString());
    await reload();
  }
  X.applyTheme();
  X.applyLang();
  X.initInstall();
  render();
  X.startNotifier();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) X.checkReminders();
  });
  window.__lifeos = { state, reload, render, checkReminders: X.checkReminders };
  window.__lifeosVersion = 'v17';
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
      reg.update().catch(() => {});
      let hadController = !!navigator.serviceWorker.controller;
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // first install: the page already has fresh content, no reload needed
        if (!hadController) { hadController = true; return; }
        if (reloading) return;   // one reload per page load, cannot loop
        reloading = true;
        window.location.reload();
      });
    } catch (e) { /* offline shell unavailable */ }
  }
}

boot();
