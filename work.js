// work.js — money counter, arrival checklist, first-90-days log
import { state, db, U } from './state.js';
import { t, getLang } from './i18n.js';

const money = () => Object.assign({ salary: 0, parents: 0, grandma: 0, loan: 0, fund: 500, commission: 0, startMonth: U.todayISO().slice(0, 7) }, state.settings.money || {});
const moneyRecs = () => state.money.slice().sort((a, b) => b.id.localeCompare(a.id));
const totalFund = () => state.money.reduce((s, r) => s + (Number(r.fund) || 0), 0);

// ---------- money ----------
export function moneyHTML() {
  const m = money();
  const total = totalFund();
  const pct = U.clamp(Math.round((total / 100000) * 100), 0, 100);
  const cur = U.todayISO().slice(0, 7);
  const thisRec = state.money.find((r) => r.id === cur);
  const fixed = [
    ['parents', 'أبوي وأمي'],
    ['grandma', 'ستي'],
    ['loan', 'قسط القرض'],
    ['fund', 'حصالة الخطوبة'],
  ].map(([k, label]) => `<div class="rev-row"><span>${label}</span><b>${m[k] ? m[k].toLocaleString('en') : '—'}</b></div>`).join('');

  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
      <button class="btn sm" data-act="moneyEdit">تعديل المبالغ</button>
    </div>
    <div class="card money-card">
      <div class="row between"><div class="ci-title">حصالة الخطوبة</div><span class="pill tiny">${pct}%</span></div>
      <div class="money-big">${total.toLocaleString('en')} <span class="tiny dim">من 100,000</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="tiny dim" style="margin-top:8px">فاضل ${Math.max(0, 100000 - total).toLocaleString('en')}</div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">الشهر ده</span></div>
      <div class="card">
        <div class="rev-row"><span>الراتب الأساسي</span><b>${m.salary ? m.salary.toLocaleString('en') : '—'}</b></div>
        ${fixed}
        ${m.commission ? `<div class="rev-row"><span>عمولة (خارج الخطة)</span><b>${m.commission.toLocaleString('en')}</b></div>` : ''}
        <div class="btn-row">
          <button class="btn ${thisRec ? '' : 'primary'}" data-act="moneyMark" data-month="${cur}">
            ${thisRec ? 'اتحسب: ' + thisRec.fund.toLocaleString('en') : 'سجلت حصالة الشهر'}</button>
        </div>
      </div>
      <div class="notice">الخطة على الراتب الأساسي بس. العمولة والبايز بتتحسب لوحدها.</div>
    </div>

    <div class="section">
      <div class="section-head"><span class="section-title">الشهور</span></div>
      ${moneyRecs().length ? moneyRecs().map((r) => {
        const [y, mo] = r.id.split('-').map(Number);
        return `<div class="item"><div class="item-main"><div class="item-title">${U.monthName(mo - 1, getLang())} ${y}</div>
          <div class="item-sub"><span>حصالة: ${(r.fund || 0).toLocaleString('en')}</span></div></div></div>`;
      }).join('') : `<div class="empty">لسه محسبتش شهر</div>`}
    </div>`;
}

export function moneyFormHTML() {
  const m = money();
  const f = (id, label, val) => `<div class="field"><label>${label}</label><input class="input" type="number" id="${id}" value="${val || ''}"></div>`;
  return `<h2>مبالغ الشهر</h2>
    ${f('mo_salary', 'الراتب الأساسي', m.salary)}
    ${f('mo_parents', 'لأبوي وأمي', m.parents)}
    ${f('mo_grandma', 'لستي', m.grandma)}
    ${f('mo_loan', 'قسط القرض (جنيه)', m.loan)}
    ${f('mo_fund', 'حصالة الخطوبة شهرياً', m.fund)}
    ${f('mo_comm', 'عمولة الشهر (اختياري)', m.commission)}
    <div class="btn-row"><button class="btn primary" data-act="moneySave">${t('c.save')}</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

// ---------- arrival checklist ----------
export const ARRIVAL_DEFAULT = [
  { id: 'flights', title: 'الطيران' },
  { id: 'housing', title: 'السكن' },
  { id: 'sim', title: 'شريحة الجوال' },
  { id: 'bank', title: 'الحساب البنكي' },
  { id: 'iqama', title: 'الإقامة' },
  { id: 'license', title: 'رخصة القيادة' },
];

const STATUS = [['todo', 'لسه'], ['doing', 'شغال عليه'], ['done', 'خلص']];

export function arrivalsHTML() {
  const items = state.arrivals.length ? state.arrivals : [];
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
      <button class="btn sm" data-act="arrivalAdd">+ بند</button>
    </div>
    ${items.length ? items.map((a) => {
      const d = a.date ? U.parseISO(a.date) : null;
      const days = a.date ? U.diffDays(U.todayISO(), a.date) : null;
      const soon = a.status !== 'done' && days !== null && days >= 0 && days <= 7;
      return `<div class="card tight arr-card" data-act="arrivalOpen" data-id="${a.id}">
        <div class="row between">
          <div class="grow"><div class="item-title">${U.esc(a.title)}</div>
            <div class="item-sub">${d ? `<span>${d.getDate()} ${U.monthName(d.getMonth(), getLang())}</span>` : ''}
              <span class="arr-status ${a.status}">${(STATUS.find((s) => s[0] === a.status) || STATUS[0])[1]}</span>
              ${soon ? `<span class="pill gold tiny">قرب · ${days} يوم</span>` : ''}</div></div>
        </div>
      </div>`;
    }).join('') : `<div class="empty">مفيش بنود</div>`}
    <div class="notice">قائمة واحدة بسيطة. مفيش مواعيد إلزامية.</div>`;
}

export function arrivalFormHTML(a) {
  const x = a || { title: '', status: 'todo', date: '', note: '' };
  return `<h2>${a ? 'تعديل بند' : 'بند جديد'}</h2>
    <div class="field"><label>البند</label><input class="input" id="a_title" value="${U.esc(x.title)}"></div>
    <div class="field"><label>الحالة</label><div class="chips">${STATUS.map(([v, l]) => `<button class="chip ${x.status === v ? 'active' : ''}" data-act="arrStatus" data-val="${v}">${l}</button>`).join('')}</div></div>
    <div class="field"><label>تاريخ (اختياري)</label><input class="input" type="date" id="a_date" value="${x.date || ''}"></div>
    <div class="field"><label>ملاحظة</label><input class="input" id="a_note" value="${U.esc(x.note || '')}"></div>
    <div class="btn-row"><button class="btn primary" data-act="arrivalSave" data-id="${a ? a.id : ''}">${t('c.save')}</button>
      ${a ? `<button class="btn danger" data-act="arrivalDelete" data-id="${a.id}">${t('c.delete')}</button>` : ''}</div>
    <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

// ---------- first 90 days ----------
export const LOG_KINDS = [
  { id: 'client', ar: 'عميل' },
  { id: 'meeting', ar: 'اجتماع' },
  { id: 'learned', ar: 'تعلمت' },
];

export function worklogHTML() {
  const list = state.worklog.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const counts = LOG_KINDS.map((k) => `${k.ar}: ${list.filter((e) => e.kind === k.id).length}`).join(' · ');
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
      <button class="btn sm primary" data-act="logAdd">+ سطر</button>
    </div>
    <div class="card tight"><div class="small">${list.length} سطر · ${counts}</div></div>
    <div class="section">
      ${list.length ? list.map((e) => `<div class="item" data-act="logOpen" data-id="${e.id}">
        <span class="time-chip">${(LOG_KINDS.find((k) => k.id === e.kind) || LOG_KINDS[2]).ar}</span>
        <div class="item-main"><div class="item-title">${U.esc(e.text)}</div>
        <div class="item-sub"><span>${e.date}</span></div></div></div>`).join('') : `<div class="empty">مفيش سطور لسه</div>`}
    </div>
    <div class="btn-row"><button class="btn primary" data-act="logSummary">جهّز ملخص لمديرك</button></div>`;
}

export function logFormHTML(e) {
  const x = e || { kind: 'client', text: '', date: U.todayISO() };
  return `<h2>${e ? 'تعديل سطر' : 'سطر جديد'}</h2>
    <div class="field"><label>النوع</label><div class="chips">${LOG_KINDS.map((k) => `<button class="chip ${x.kind === k.id ? 'active' : ''}" data-act="logKind" data-val="${k.id}">${k.ar}</button>`).join('')}</div></div>
    <div class="field"><label>سطر واحد</label><input class="input" id="l_text" value="${U.esc(x.text)}"></div>
    <div class="field"><label>التاريخ</label><input class="input" type="date" id="l_date" value="${x.date}"></div>
    <div class="btn-row"><button class="btn primary" data-act="logSave" data-id="${e ? e.id : ''}">${t('c.save')}</button>
      ${e ? `<button class="btn danger" data-act="logDelete" data-id="${e.id}">${t('c.delete')}</button>` : ''}</div>
    <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function summaryText() {
  const list = state.worklog.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const by = (k) => list.filter((e) => e.kind === k);
  const lines = [];
  lines.push('ملخص أول ٩٠ يوم');
  lines.push(`عدد العملاء اللي تواصلت معاهم: ${by('client').length}`);
  lines.push(`عدد الاجتماعات: ${by('meeting').length}`);
  lines.push('');
  if (by('client').length) { lines.push('العملاء:'); by('client').forEach((e) => lines.push(`- ${e.date}: ${e.text}`)); lines.push(''); }
  if (by('meeting').length) { lines.push('الاجتماعات:'); by('meeting').forEach((e) => lines.push(`- ${e.date}: ${e.text}`)); lines.push(''); }
  if (by('learned').length) { lines.push('اللي اتعلمته:'); by('learned').forEach((e) => lines.push(`- ${e.date}: ${e.text}`)); }
  return lines.join('\n');
}
