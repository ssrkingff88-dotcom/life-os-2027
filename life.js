// life.js — prayer strip, daily check-in, notebook, monthly archive
import { state, db, U } from './state.js';
import { t, getLang } from './i18n.js';
import { PRAYERS, timesFor, nextPrayer, CITIES } from './pray.js';

export const CHECK_ITEMS = [
  { id: 'work', ar: 'وصلت الشغل في وقته' },
  { id: 'adhkarAM', ar: 'أذكار الصباح' },
  { id: 'adhkarPM', ar: 'أذكار المساء' },
  { id: 'family', ar: 'كلمت أهلي / صلة رحم' },
  { id: 'quran', ar: 'ورد القرآن' },
];

export const REVIEW_CRITERIA = [
  { id: 'work', ar: 'العمل والانضباط' },
  { id: 'faith', ar: 'الصلاة والذكر' },
  { id: 'family', ar: 'الأهل وصلة الرحم' },
  { id: 'health', ar: 'الصحة والرياضة' },
  { id: 'study', ar: 'المذاكرة والإنجليزي' },
  { id: 'money', ar: 'المال والادخار' },
];

const cityOf = () => state.settings.cityId || 'dammam';

// ---------- prayer strip ----------
export function prayerStripHTML() {
  const now = new Date();
  const tms = timesFor(now, cityOf());
  const { next } = nextPrayer(now, cityOf());
  const city = CITIES.find((c) => c.id === cityOf()) || CITIES[0];
  const lang = getLang();
  const rows = PRAYERS.map((p) => `<div class="pray ${next && next.id === p.id ? 'next' : ''}">
      <span>${lang === 'ar' ? p.ar : p.en}</span><b>${U.fmtTime(tms[p.id], lang)}</b></div>`).join('');
  return `<div class="card pray-card">
    <div class="row between" style="margin-bottom:8px">
      <div class="tiny dim">مواقيت الصلاة · ${city.ar}</div>
      ${next ? `<div class="tiny" style="color:var(--accent-soft)">القادمة: ${next.ar} ${U.fmtTime(next.time, lang)}</div>` : ''}
    </div>
    <div class="pray-row">${rows}</div>
  </div>`;
}

// ---------- daily check-in ----------
export function todayCheckin() {
  const id = U.todayISO();
  return state.checkins.find((c) => c.id === id) || { id, date: id, work: false, prayers: {}, adhkarAM: false, adhkarPM: false, family: false, quran: false, note: '' };
}

export function checkinHTML() {
  const c = todayCheckin();
  const items = CHECK_ITEMS.map((it) => `<button class="ci ${c[it.id] ? 'on' : ''}" data-act="ciToggle" data-id="${it.id}">
      <span class="ci-box">${c[it.id] ? '✓' : ''}</span><span>${it.ar}</span></button>`).join('');
  const prayers = PRAYERS.map((p) => `<button class="ci small ${c.prayers && c.prayers[p.id] ? 'on' : ''}" data-act="ciPrayer" data-id="${p.id}">
      <span class="ci-box">${c.prayers && c.prayers[p.id] ? '✓' : ''}</span><span>${p.ar}</span></button>`).join('');
  const done = CHECK_ITEMS.filter((it) => c[it.id]).length + PRAYERS.filter((p) => c.prayers && c.prayers[p.id]).length;
  const total = CHECK_ITEMS.length + PRAYERS.length;
  return `<div class="card">
    <div class="row between" style="margin-bottom:10px">
      <div><div class="ci-title">متابعة النهاردة</div><div class="tiny dim">${done} من ${total}</div></div>
      <div class="ring" style="--p:${Math.round((done / total) * 100)}"><span>${Math.round((done / total) * 100)}%</span></div>
    </div>
    <div class="ci-grid">${prayers}</div>
    <div class="ci-grid" style="margin-top:8px">${items}</div>
    <div class="notice">مفيش خصم ولا لوم. ده مجرد مرآة لليوم.</div>
  </div>`;
}

// ---------- monthly review prompt ----------
export function monthKey(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }

export function monthReviewPromptHTML() {
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - now.getDate();
  if (daysLeft > 2) return '';
  const key = monthKey(now);
  if (state.reviews.some((r) => r.month === key)) return '';
  const mName = U.monthName(now.getMonth(), getLang());
  return `<div class="card review-card">
    <div class="ci-title">قرب آخر ${mName}</div>
    <div class="small dim" style="margin:6px 0 10px">تحب نعمل ملخص الشهر ومراجعة أداء على معاييرك؟</div>
    <div class="btn-row" style="margin-top:0"><button class="btn primary sm" data-act="monthReview">ابدأ المراجعة</button></div>
  </div>`;
}

// ---------- notebook ----------
export function notebookHTML() {
  const q = (state.noteQuery || '').trim();
  let list = state.notes.slice().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  if (q) list = list.filter((n) => (n.title + ' ' + n.text).includes(q));
  return `<div class="section-head"><span class="section-title">المفكرة · ${list.length}</span>
      <button class="section-link" data-act="noteNew">+ ملاحظة</button></div>
    <div class="field"><input class="input" id="noteSearch" placeholder="دوّر في الملاحظات" value="${U.esc(q)}"></div>
    ${list.length ? list.map((n) => `<div class="card tight note-card" data-act="noteOpen" data-id="${n.id}">
        <div class="row between"><div class="item-title">${U.esc(n.title || 'بدون عنوان')}</div>
        <span class="tiny dim">${U.parseISO(n.date || U.todayISO()).getDate()} ${U.monthName(U.parseISO(n.date || U.todayISO()).getMonth(), getLang())}</span></div>
        <div class="small dim" style="margin-top:6px;white-space:pre-wrap">${U.esc((n.text || '').slice(0, 160))}${(n.text || '').length > 160 ? '…' : ''}</div>
      </div>`).join('') : `<div class="empty">مفيش ملاحظات لسه</div>`}`;
}

export function noteFormHTML(note) {
  const n = note || { title: '', text: '' };
  return `<h2>${note ? 'تعديل ملاحظة' : 'ملاحظة جديدة'}</h2>
    <div class="field"><label>العنوان</label><input class="input" id="n_title" value="${U.esc(n.title)}"></div>
    <div class="field"><label>النص</label><textarea class="textarea" id="n_text" style="min-height:200px">${U.esc(n.text)}</textarea></div>
    <div class="btn-row">
      <button class="btn primary" data-act="noteSave" data-id="${note ? note.id : ''}">${t('c.save')}</button>
      ${note ? `<button class="btn danger" data-act="noteDelete" data-id="${note.id}">${t('c.delete')}</button>` : ''}
    </div>
    <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

// ---------- monthly archive ----------
export function archiveHTML() {
  const months = {};
  for (const a of state.archive) {
    (months[a.month] = months[a.month] || []).push(a);
  }
  const keys = Object.keys(months).sort().reverse();
  const curKey = monthKey();
  if (!months[curKey]) { months[curKey] = []; keys.unshift(curKey); }
  const blocks = keys.map((k) => {
    const items = months[k] || [];
    const [y, m] = k.split('-').map(Number);
    const label = `${U.monthName(m - 1, getLang())} ${y}`;
    const media = items.filter((i) => i.kind === 'photo' || i.kind === 'video');
    const notes = items.filter((i) => i.kind === 'note');
    return `<div class="card arch-month">
      <div class="row between" style="margin-bottom:8px">
        <div class="ci-title">${label}</div>
        <button class="section-link" data-act="archAdd" data-month="${k}">+ أضف</button>
      </div>
      ${media.length ? `<div class="arch-grid">${media.map((i) => `<button class="arch-cell" data-act="archOpen" data-id="${i.id}">
        ${i.kind === 'photo' ? `<img src="${i.thumb || ''}" alt="">` : `<span class="arch-vid">▶</span>`}
      </button>`).join('')}</div>` : ''}
      ${notes.map((n) => `<div class="arch-note"><b>${U.esc(n.title || 'ملاحظة')}</b><div class="tiny dim">${U.esc((n.text || '').slice(0, 120))}</div></div>`).join('')}
      ${!media.length && !notes.length ? `<div class="tiny dim">فاضي — ضيف صور أو ملاحظات الشهر</div>` : ''}
    </div>`;
  }).join('');
  return `<div class="section-head"><span class="section-title">الأرشيف الشهري</span>
      <button class="section-link" data-act="archAdd" data-month="${curKey}">+ أضف</button></div>
    ${blocks}
    <div class="notice">الصور والفيديوهات محفوظة على جهازك بس. خد نسخة احتياطية كل فترة.</div>`;
}

export function archiveAddHTML(month) {
  return `<h2>إضافة للشهر ${month}</h2>
    <div class="field"><label>صور أو فيديو</label>
      <input class="input" type="file" id="a_file" accept="image/*,video/*" multiple></div>
    <div class="field"><label>عنوان / وصف قصير</label><input class="input" id="a_title"></div>
    <div class="field"><label>ملاحظة الشهر</label><textarea class="textarea" id="a_text"></textarea></div>
    <div class="btn-row">
      <button class="btn primary" data-act="archSave" data-month="${month}">${t('c.save')}</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button>
    </div>`;
}

export function monthReviewFormHTML() {
  const key = monthKey();
  const rows = REVIEW_CRITERIA.map((c) => `<div class="field"><label>${c.ar}</label>
      <div class="chips">${[1, 2, 3, 4, 5].map((v) => `<button class="chip rate" data-act="ratePick" data-crit="${c.id}" data-val="${v}" data-sel="0">${v}</button>`).join('')}</div></div>`).join('');
  return `<h2>مراجعة الشهر ${key}</h2>
    ${rows}
    <div class="field"><label>أهم حاجة حصلت الشهر ده</label><textarea class="textarea" id="rv_win"></textarea></div>
    <div class="field"><label>أكبر عائق</label><textarea class="textarea" id="rv_block"></textarea></div>
    <div class="field"><label>حاجة واحدة تتغير الشهر الجاي</label><input class="input" id="rv_next"></div>
    <div class="btn-row"><button class="btn primary" data-act="reviewSave" data-month="${key}">${t('c.save')}</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}
