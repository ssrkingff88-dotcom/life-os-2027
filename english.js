// english.js — daily 7-block routine, word bank (5/day), writing log, weekly revision
import { state, db, U } from './state.js';
import { t, getLang } from './i18n.js';

export const BLOCKS = [
  { id: 'listen', ar: 'Listening', hint: '٣٠ دقيقة مع shadowing' },
  { id: 'vocab', ar: 'Vocabulary', hint: '٥ كلمات جديدة بس' },
  { id: 'grammar', ar: 'Grammar', hint: 'قسم قسم' },
  { id: 'speak', ar: 'Speaking', hint: 'جاوب بكلمات اليوم' },
  { id: 'read', ar: 'Reading', hint: 'حاجة بتحبها قبل النوم' },
  { id: 'write', ar: 'Writing', hint: '١٠٠–١٥٠ كلمة' },
];

export const SOURCES = [
  { block: 'Listening', items: [
    ['English Shadowing Practice', 'https://www.youtube.com/@English-Shadowing-Practice'],
    ['Listening Time', 'https://www.youtube.com/@listeningtimepodcast'],
    ['All Ears English Podcast', 'https://www.allearsenglish.com/'],
  ] },
  { block: 'Vocabulary', items: [
    ['YouGlish — النطق', 'https://youglish.com/'],
    ['Anki — مراجعة ١٠ دقايق', 'https://apps.ankiweb.net/'],
  ] },
  { block: 'Grammar', items: [
    ['ELLLO Grammar Book', 'https://elllo.org/book/'],
  ] },
];

export const todayWords = () => state.words.filter((w) => w.date === U.todayISO());
export const dayRec = (date) => state.engDays.find((d) => d.id === date) || { id: date, done: {} };

export function streak() {
  let n = 0;
  const d = new Date();
  for (let i = 0; i < 400; i++) {
    const iso = U.iso(d);
    const rec = state.engDays.find((x) => x.id === iso);
    const full = rec && BLOCKS.every((b) => rec.done && rec.done[b.id]);
    if (full) n++;
    else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

const weekStartISO = () => {
  const d = new Date();
  const back = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - back);
  return U.iso(d);
};

export const weekId = () => 'w' + weekStartISO();

// ---------- home ----------
export function prompts() {
  const ws = todayWords().slice(0, 3).map((w) => w.word);
  if (!ws.length) return [];
  const out = ws.map((w) => `استخدم "${w}" في سؤال تسأله لحد عن يومه.`);
  out.push('اتكلم دقيقة كاملة عن يومك واستخدم الكلمات دي كلها.');
  return out;
}

export function englishHTML() {
  const iso = U.todayISO();
  const rec = dayRec(iso);
  const done = BLOCKS.filter((b) => rec.done && rec.done[b.id]).length;
  const words = todayWords().length;
  const st = streak();
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
      <span class="pill tiny">سلسلة ${st} يوم</span>
    </div>

    <div class="card eng-hero">
      <div class="row between"><div class="eng-hero-title">النهاردة</div>
        <span class="pill tiny">${done}/6</span></div>
      <div class="bar"><i style="width:${Math.round((done / 6) * 100)}%"></i></div>
      <div class="eng-blocks">
        ${BLOCKS.map((b) => `<button class="eng-block ${rec.done && rec.done[b.id] ? 'on' : ''}" data-act="engToggle" data-block="${b.id}">
          <span class="eng-check">${rec.done && rec.done[b.id] ? '✓' : ''}</span>
          <span class="grow"><span class="eng-b-name">${b.ar}</span><span class="eng-b-hint">${b.hint}</span></span>
        </button>`).join('')}
      </div>
      <div class="tiny dim" style="margin-top:10px">٣٠ دقيقة listening · ٥ كلمات · ١٠ دقايق Anki · ١٠٠–١٥٠ كلمة كتابة · ٣٠–٦٠ دقيقة في اليوم</div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">كلمات النهاردة</span>
        <button class="section-link" data-act="nav" data-tab="words">البنك (${state.words.length})</button></div>
      <div class="card tight">
        <div class="row between"><div class="small">${words} من ٥</div>
          ${words >= 5 ? `<span class="pill gold tiny">وصلت ٥ — وقّف</span>` : `<button class="btn sm" data-act="wordAdd">+ كلمة</button>`}</div>
        ${words >= 5 ? `<div class="tiny dim" style="margin-top:6px">كفاية كده النهاردة. راجعهم بدل ما تزيد.</div>` : ''}
        <button class="eng-block ${rec.done && rec.done.anki ? 'on' : ''}" data-act="engToggle" data-block="anki" style="margin-top:9px">
          <span class="eng-check">${rec.done && rec.done.anki ? '✓' : ''}</span>
          <span class="grow"><span class="eng-b-name">Anki</span><span class="eng-b-hint">١٠ دقايق مراجعة للكلمات القديمة</span></span>
        </button>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">أسئلة بكلمات اليوم</span></div>
      <div class="card tight">
        ${words ? `<div class="small" style="line-height:1.9">${prompts().map((p) => `• ${U.esc(p)}`).join('<br>')}</div>`
        : `<div class="small dim">سجّل كلمة أو اتنين وأنا أجهزلك أسئلة تتكلم بيها.</div>`}
      </div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">المصادر</span></div>
      <div class="card tight">
        ${SOURCES.map((g) => `<div class="src-group"><div class="src-block">${g.block}</div>
          ${g.items.map(([n, u]) => `<a class="src-link" href="${u}" target="_blank" rel="noopener">${U.esc(n)}</a>`).join('')}
        </div>`).join('')}
        <div class="tiny dim" style="margin-top:8px">كلها مجانية. مفيش اشتراك مدفوع ولا API.</div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">الشغل التاني</span></div>
      <button class="btn block" data-act="nav" data-tab="writings" style="margin-bottom:9px">كتاباتي (${state.writings.length})</button>
      <button class="btn block" data-act="nav" data-tab="revision">مراجعة الأسبوع</button>
    </div>`;
}

// ---------- word bank ----------
export function wordsHTML() {
  const list = state.words.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const today = todayWords().length;
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="english">رجوع</button>
      <button class="btn sm ${today >= 5 ? 'ghost' : ''}" data-act="wordAdd">+ كلمة</button>
    </div>
    <div class="card tight"><div class="small">النهاردة: ${today} من ٥ ${today >= 5 ? '· كفاية' : ''}</div></div>
    <div class="section">
      ${list.length ? list.map((w) => `<div class="card tight eng-word" data-act="wordOpen" data-id="${w.id}">
        <div class="row between"><div class="grow">
          <div class="eng-w">${U.esc(w.word)} ${w.ipa ? `<span class="eng-ipa">${U.esc(w.ipa)}</span>` : ''}</div>
          <div class="item-sub"><span>${U.esc(w.meaning || '')}</span></div>
          ${w.colloc ? `<div class="eng-colloc">${U.esc(w.colloc)}</div>` : ''}
          ${w.sentence ? `<div class="eng-sent">${U.esc(w.sentence)}</div>` : ''}
        </div><span class="tiny dim">${w.date || ''}</span></div>
      </div>`).join('') : `<div class="empty">لسه مفيش كلمات</div>`}
    </div>`;
}

export function wordFormHTML(w) {
  const x = w || { word: '', meaning: '', ipa: '', colloc: '', sentence: '', date: U.todayISO() };
  return `<h2>${w ? 'تعديل كلمة' : 'كلمة جديدة'}</h2>
    <div class="field"><label>الكلمة</label><input class="input" id="w_word" value="${U.esc(x.word)}"></div>
    <div class="field"><label>المعنى بالإنجليزي</label><input class="input" id="w_meaning" value="${U.esc(x.meaning)}"></div>
    <div class="field"><label>النطق (IPA)</label><input class="input" id="w_ipa" value="${U.esc(x.ipa)}"></div>
    <div class="field"><label>Collocations</label><input class="input" id="w_colloc" value="${U.esc(x.colloc)}"></div>
    <div class="field"><label>جملة من عندك</label><input class="input" id="w_sentence" value="${U.esc(x.sentence)}"></div>
    <div class="btn-row"><button class="btn primary" data-act="wordSave" data-id="${w ? w.id : ''}">${t('c.save')}</button>
      ${w ? `<button class="btn danger" data-act="wordDelete" data-id="${w.id}">${t('c.delete')}</button>` : ''}</div>
    <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

// ---------- writing ----------
export function writingsHTML() {
  const list = state.writings.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="english">رجوع</button>
      <button class="btn sm" data-act="writingAdd">+ كتابة</button>
    </div>
    ${list.length ? list.map((w) => `<div class="card tight" data-act="writingOpen" data-id="${w.id}">
      <div class="row between"><div class="grow">
        <div class="small">${U.esc(String(w.text || '').slice(0, 90))}${String(w.text || '').length > 90 ? '…' : ''}</div>
        <div class="item-sub"><span>${w.date}</span><span>${String(w.text || '').trim().split(/\s+/).filter(Boolean).length} كلمة</span>
          ${w.corrected ? `<span class="eng-fixed">مصححة</span>` : `<span class="dim">من غير تصحيح</span>`}</div>
      </div></div>
    </div>`).join('') : `<div class="empty">لسه مفيش كتابة</div>`}
    <div class="notice">١٠٠–١٥٠ كلمة في اليوم. التصحيح بيتكتب جنب النص الأصلي.</div>`;
}

export function writingFormHTML(w) {
  const x = w || { text: '', corrected: '', date: U.todayISO() };
  return `<h2>${w ? 'الكتابة' : 'كتابة جديدة'}</h2>
    <div class="field"><label>التاريخ</label><input class="input" type="date" id="wr_date" value="${x.date}"></div>
    <div class="notice" style="margin-bottom:9px">اكتب عن يومك، أو لخّص بودكاست سمعته، أو اوصف صورة، أو قول رأيك في حاجة.</div>
    <div class="field"><label>النص</label><textarea class="textarea" id="wr_text" style="min-height:150px">${U.esc(x.text)}</textarea></div>
    <div class="field"><label>النسخة المصححة</label><textarea class="textarea" id="wr_fixed" style="min-height:150px">${U.esc(x.corrected || '')}</textarea></div>
    <div class="btn-row"><button class="btn primary" data-act="writingSave" data-id="${w ? w.id : ''}">${t('c.save')}</button>
      ${w ? `<button class="btn danger" data-act="writingDelete" data-id="${w.id}">${t('c.delete')}</button>` : ''}</div>
    <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

// ---------- weekly revision ----------
export const weekWords = () => state.words.filter((w) => String(w.date || '') >= weekStartISO()).sort((a, b) => String(a.date).localeCompare(String(b.date)));
export const weekWritings = () => state.writings.filter((w) => String(w.date || '') >= weekStartISO()).sort((a, b) => String(a.date).localeCompare(String(b.date)));

export function revisionHTML() {
  const words = weekWords();
  const writings = weekWritings();
  const rev = state.revisions.find((r) => r.id === weekId()) || { id: weekId(), mistakes: '', at: '' };
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="english">رجوع</button>
      <span class="pill tiny">من ${weekStartISO()}</span>
    </div>
    <div class="section">
      <div class="section-head"><span class="section-title">كلمات الأسبوع (${words.length})</span></div>
      <div class="card tight">
        ${words.length ? words.map((w) => `<div class="rev-row"><span>${U.esc(w.word)}</span><b class="tiny dim">${U.esc(w.meaning || '')}</b></div>`).join('') : `<div class="small dim">مفيش كلمات الأسبوع ده</div>`}
      </div>
    </div>
    <div class="section">
      <div class="section-head"><span class="section-title">كتابات الأسبوع (${writings.length})</span></div>
      <div class="card tight">
        ${writings.length ? writings.map((w) => `<div class="rev-row"><span>${w.date}</span><b class="tiny dim">${String(w.text || '').slice(0, 40)}…</b></div>`).join('') : `<div class="small dim">مفيش كتابة الأسبوع ده</div>`}
      </div>
    </div>
    <div class="section">
      <div class="section-head"><span class="section-title">أخطائي المتكررة</span>
        <button class="section-link" data-act="revEdit">تعديل</button></div>
      <div class="card tight">
        <div class="small">${rev.mistakes ? U.esc(rev.mistakes) : '<span class="dim">اكتب الأخطاء اللي بتتكرر عشان تراجعها الأسبوع الجاي</span>'}</div>
      </div>
    </div>
    <div class="section">
      <div class="section-head"><span class="section-title">خطة المراجعة</span></div>
      <div class="card tight">
        <div class="small">١) راجع كلمات الأسبوع. ٢) اقرا كتاباتك تاني. ٣) اعمل speaking. ٤) حدّث قائمة الأخطاء.</div>
      </div>
    </div>`;
}

export function revFormHTML() {
  const rev = state.revisions.find((r) => r.id === weekId()) || { id: weekId(), mistakes: '' };
  return `<h2>أخطائي المتكررة</h2>
    <div class="field"><textarea class="textarea" id="rv_mistakes" style="min-height:160px">${U.esc(rev.mistakes || '')}</textarea></div>
    <div class="btn-row"><button class="btn primary" data-act="revSave">${t('c.save')}</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}
