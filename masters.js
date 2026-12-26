// masters.js — pre-master's subjects, doctors, per-doctor files and notes
import { state, db, U } from './state.js';
import { t, getLang } from './i18n.js';

export const KIND_LABEL = { both: 'عملي ونظري', theory: 'نظري', practical: 'عملي' };

export const MASTERS_SEED = [
  { title: 'إحصاء', kind: null, doctors: ['دكتور هلال'] },
  { title: 'بيئة متقدمة', kind: 'both', doctors: ['دكتور عبدالقادر', 'دكتور عمرو ناصف'] },
  { title: 'البحث والمقال', kind: null, doctors: ['دكتور ولاء'] },
  { title: 'الاستزراع والمصايد', kind: null, doctors: ['دكتور أحمد عزب'] },
  { title: 'الفيش بيولوجي', kind: 'both', doctors: ['دكتور حسن مشحوت', 'دكتور محمد غانم'] },
];

export const subjects = () => state.masters.slice();
export const getSubject = (id) => state.masters.find((s) => s.id === id);

const docLabel = (s) => (s.doctors || []).map((d) => d.name).join('، ');

function lastThing(s) {
  const items = [];
  for (const d of s.doctors || []) {
    for (const f of d.files || []) items.push({ at: f.at || '', kind: 'file', text: `${f.name} · ${d.name}`, id: f.id });
    if (d.note) items.push({ at: d.noteAt || '', kind: 'note', text: d.note, id: d.id, who: d.name });
  }
  if (s.note) items.push({ at: s.noteAt || '', kind: 'note', text: s.note, id: 'subject' });
  items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return items[0] || null;
}

export function mastersHTML() {
  const list = subjects();
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
      <button class="btn sm" data-act="masterAdd">+ مادة</button>
    </div>
    ${list.length ? list.map((s) => {
      const last = lastThing(s);
      const files = (s.doctors || []).reduce((n, d) => n + (d.files || []).length, 0);
      return `<div class="card tight mst-card" data-act="masterOpen" data-id="${s.id}">
        <div class="row between">
          <div class="grow">
            <div class="item-title">${U.esc(s.title)}</div>
            <div class="item-sub">${docLabel(s) ? `<span>${U.esc(docLabel(s))}</span>` : ''}
              ${s.kind ? `<span class="mst-kind">${KIND_LABEL[s.kind]}</span>` : ''}
              ${files ? `<span>${files} ملف</span>` : ''}</div>
          </div>
          <span class="chev">›</span>
        </div>
        <div class="mst-last">${last ? `<span class="mst-last-tag">${last.kind === 'file' ? 'آخر ملف' : 'آخر ملاحظة'}</span> ${U.esc(String(last.text).slice(0, 70))}` : 'لسه مفيش ملفات ولا ملاحظات'}</div>
      </div>`;
    }).join('') : `<div class="empty">مفيش مواد لسه</div>`}
    <div class="notice">كل ملفاتك ومذكراتك على جهازك بس.</div>`;
}

export function subjectHTML(id) {
  const s = getSubject(id);
  if (!s) return `<div class="empty">المادة مش موجودة</div>`;
  const last = lastThing(s);
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="masterBack">رجوع</button>
      <button class="btn sm" data-act="masterEdit" data-id="${s.id}">تعديل المادة</button>
    </div>
    <div class="card mst-head">
      <div class="mst-title">${U.esc(s.title)}</div>
      <div class="item-sub">${s.kind ? `<span class="mst-kind">${KIND_LABEL[s.kind]}</span>` : ''}
        <span>${(s.doctors || []).length} دكتور</span></div>
      <div class="mst-note-box" data-act="masterNote" data-id="${s.id}">
        ${s.note ? U.esc(s.note) : '<span class="dim">ملاحظة المادة… اضغط لتكتب</span>'}
      </div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">آخر حاجة</span></div>
      <div class="card tight">
        ${last ? `<div class="tiny dim">${last.kind === 'file' ? 'آخر ملف' : 'آخر ملاحظة'}</div>
          <div class="small" style="margin-top:4px">${U.esc(String(last.text).slice(0, 120))}</div>
          <div class="tiny dim" style="margin-top:4px">${last.at ? String(last.at).slice(0, 10) : ''}</div>`
        : `<div class="small dim">لسه محطتش ملف ولا ملاحظة في المادة دي.</div>`}
      </div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">الدكاترة</span>
        <button class="section-link" data-act="masterDocAdd" data-id="${s.id}">+ دكتور</button></div>
      ${(s.doctors || []).length ? (s.doctors || []).map((d) => `
        <div class="card tight mst-doc">
          <div class="row between">
            <div class="grow" data-act="masterDocOpen" data-sid="${s.id}" data-did="${d.id}">
              <div class="item-title">${U.esc(d.name)}</div>
              <div class="item-sub"><span>${(d.files || []).length} ملف</span>
                ${d.note ? `<span>ملاحظة</span>` : ''}</div>
            </div>
            <button class="btn xs" data-act="masterFileAdd" data-sid="${s.id}" data-did="${d.id}">+ ملف</button>
          </div>
          ${d.note ? `<div class="mst-doc-note" data-act="masterDocNote" data-sid="${s.id}" data-did="${d.id}">${U.esc(String(d.note).slice(0, 90))}</div>` : ''}
          ${(d.files || []).length ? `<div class="mst-files">${d.files.map((f) => `
            <button class="mst-file" data-act="masterFileOpen" data-sid="${s.id}" data-did="${d.id}" data-fid="${f.id}">
              <span class="mst-file-name">${U.esc(f.name)}</span>
              <span class="mst-file-size">${U.esc(f.sizeLabel || '')}</span>
            </button>`).join('')}</div>` : ''}
        </div>`).join('') : `<div class="empty">ضيف دكتور للمادة</div>`}
    </div>`;
}

export function masterFormHTML(s) {
  const x = s || { title: '', kind: '' };
  return `<h2>${s ? 'تعديل مادة' : 'مادة جديدة'}</h2>
    <div class="field"><label>اسم المادة</label><input class="input" id="ms_title" value="${U.esc(x.title)}"></div>
    <div class="field"><label>النوع (لو ينطبق)</label><div class="chips">
      <button class="chip ${!x.kind ? 'active' : ''}" data-act="msKind" data-val="">بدون</button>
      <button class="chip ${x.kind === 'theory' ? 'active' : ''}" data-act="msKind" data-val="theory">نظري</button>
      <button class="chip ${x.kind === 'practical' ? 'active' : ''}" data-act="msKind" data-val="practical">عملي</button>
      <button class="chip ${x.kind === 'both' ? 'active' : ''}" data-act="msKind" data-val="both">عملي ونظري</button>
    </div></div>
    <div class="btn-row"><button class="btn primary" data-act="masterSave" data-id="${s ? s.id : ''}">${t('c.save')}</button>
      ${s ? `<button class="btn danger" data-act="masterDelete" data-id="${s.id}">${t('c.delete')}</button>` : ''}</div>
    <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function docFormHTML(sid, d) {
  const x = d || { name: '' };
  return `<h2>${d ? 'تعديل دكتور' : 'دكتور جديد'}</h2>
    <div class="field"><label>الاسم</label><input class="input" id="md_name" value="${U.esc(x.name)}"></div>
    <div class="btn-row"><button class="btn primary" data-act="masterDocSave" data-sid="${sid}" data-did="${d ? d.id : ''}">${t('c.save')}</button>
      ${d ? `<button class="btn danger" data-act="masterDocDelete" data-sid="${sid}" data-did="${d.id}">${t('c.delete')}</button>` : ''}</div>
    <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function noteFormHTML(title, value, act, data) {
  const attrs = Object.entries(data || {}).map(([k, v]) => `data-${k}="${v}"`).join(' ');
  return `<h2>${title}</h2>
    <div class="field"><textarea class="textarea" id="nt_val" style="min-height:160px">${U.esc(value || '')}</textarea></div>
    <div class="btn-row"><button class="btn primary" data-act="${act}" ${attrs}>${t('c.save')}</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

// ---------- files ----------
const sizeLabel = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' م.ب' : Math.max(1, Math.round(n / 1024)) + ' ك.ب');

export function pickFiles(sid, did) {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.onchange = async () => {
    const files = [...(input.files || [])];
    if (!files.length) return;
    const s = getSubject(sid);
    const d = s && (s.doctors || []).find((x) => x.id === did);
    if (!d) { state.ui.toast('الدكتور مش موجود'); return; }
    let n = 0;
    for (const f of files) {
      const mid = U.uid('mf');
      await db.put('media', { id: mid, blob: f, name: f.name, type: f.type, size: f.size, createdAt: new Date().toISOString() });
      d.files = d.files || [];
      d.files.push({ id: U.uid('mfile'), mediaId: mid, name: f.name, type: f.type, size: f.size, sizeLabel: sizeLabel(f.size), at: new Date().toISOString() });
      n++;
    }
    await db.put('masters', s);
    await state.ui.reload();
    state.ui.render();
    state.ui.toast(n === 1 ? 'اتحفظ الملف' : `اتحفظ ${n} ملف`);
  };
  input.click();
}

export async function openFile(mediaId, name) {
  const rec = await db.get('media', mediaId);
  if (!rec || !rec.blob) { state.ui.toast('الملف مش موجود'); return; }
  const url = URL.createObjectURL(rec.blob);
  const a = document.createElement('a');
  a.href = url; a.download = name || rec.name || 'file';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}
