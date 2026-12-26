// mem.js — memories: local photos by category, JSON import, home strip
import { state, db, U } from './state.js';
import { t, getLang } from './i18n.js';

export const MEM_CATS = [
  { id: 'alone', ar: 'لوحدي' },
  { id: 'family', ar: 'الأهل' },
  { id: 'friends', ar: 'الأصحاب' },
  { id: 'wins', ar: 'إنجازات' },
  { id: 'messages', ar: 'رسايل' },
  { id: 'memorial', ar: 'تذكار' },
];

const catName = (id) => (MEM_CATS.find((c) => c.id === id) || MEM_CATS[0]).ar;

export function byCategory(cat) {
  return state.memories.filter((m) => m.category === cat).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}

function dataUrlToBlob(dataUrl) {
  const [head, body] = String(dataUrl).split(',');
  const mime = (head.match(/data:([^;]+)/) || [, 'image/jpeg'])[1];
  const bin = atob(body || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

// ---------- home strip ----------
export function homeMemoriesHTML() {
  const all = state.memories.filter((m) => state.memUrls[m.id]);
  if (!all.length) return '';
  const day = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const picks = [];
  for (let i = 0; i < Math.min(4, all.length); i++) picks.push(all[(day * 3 + i * 7) % all.length]);
  return `<div class="section">
    <div class="section-head"><span class="section-title">ذكريات</span>
      <button class="section-link" data-act="nav" data-tab="memories">الكل</button></div>
    <div class="mem-strip">${picks.map((m) => `<button class="mem-thumb" data-act="memOpen" data-id="${m.id}">
      <img src="${state.memUrls[m.id]}" alt=""></button>`).join('')}</div>
  </div>`;
}

// ---------- section ----------
export function memoriesHTML() {
  const cat = state.memCat || 'alone';
  const list = byCategory(cat);
  const tabs = MEM_CATS.map((c) => `<button class="seg ${cat === c.id ? 'active' : ''}" data-act="memCat" data-cat="${c.id}">${c.ar} ${byCategory(c.id).length ? '(' + byCategory(c.id).length + ')' : ''}</button>`).join('');
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
      <button class="btn sm primary" data-act="memImport">استيراد ملف</button>
    </div>
    <div class="segmented">${tabs}</div>
    ${list.length ? `<div class="mem-grid">${list.map((m) => `<button class="mem-cell" data-act="memOpen" data-id="${m.id}">
        ${state.memUrls[m.id] ? `<img src="${state.memUrls[m.id]}" alt="">` : '<span class="tiny dim">…</span>'}
      </button>`).join('')}</div>` : `<div class="empty">مفيش صور في «${catName(cat)}» لسه.<br>استورد ملف الذكريات وهتلاقيها هنا.</div>`}
    <div class="notice">الصور متخزنة على جهازك بس — مش مرفوعة على أي سيرفر ولا في الريبو.</div>`;
}

export function memSheetHTML(m) {
  return `<h2>${U.esc(m.caption || catName(m.category))}</h2>
    <img src="${state.memUrls[m.id] || ''}" style="width:100%;border-radius:16px" alt="">
    <div class="tiny dim" style="margin-top:8px">${catName(m.category)}${m.date ? ' · ' + m.date : ''}</div>
    <div class="btn-row"><button class="btn danger" data-act="memDelete" data-id="${m.id}">حذف</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.close')}</button></div>`;
}

// ---------- import ----------
export function importMemories() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const items = Array.isArray(raw) ? raw : (raw.memories || []);
      if (!items.length) { state.ui.toast('الملف فاضي'); return; }
      const counts = {};
      for (const it of items) {
        if (!it || !it.dataUrl) continue;
        const cat = MEM_CATS.some((c) => c.id === it.category) ? it.category : 'alone';
        const rec = {
          id: U.uid('mm'), category: cat, caption: it.caption || '', date: it.date || '',
          person: it.person || '', blob: dataUrlToBlob(it.dataUrl), createdAt: new Date().toISOString(),
        };
        await db.put('memories', rec);
        counts[cat] = (counts[cat] || 0) + 1;
      }
      await state.ui.reloadMemories();
      state.ui.render();
      const summary = Object.entries(counts).map(([k, v]) => `${catName(k)}: ${v}`).join(' · ');
      state.ui.openSheet(`<h2>تم الاستيراد</h2><div class="small">${summary || 'مفيش صور'}</div>
        <div class="btn-row"><button class="btn primary" data-act="closeSheet">تمام</button></div>`);
    } catch (e) {
      state.ui.toast('الملف مش صالح');
    }
  };
  input.click();
}

// memories that belong to a person (family category, matched by name)
export function personMemories(name) {
  if (!name) return [];
  return state.memories.filter((m) => m.category === 'family' && ((m.person && m.person === name) || (m.caption || '').includes(name)));
}
