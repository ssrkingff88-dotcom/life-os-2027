// forms.js — sheet form markup
import { t, getLang } from './i18n.js';
import * as U from './util.js';
import { CATS, catColor, catName } from './views.js';
import { personMemories } from './mem.js';

const catChips = (sel) => `<div class="chips" id="f_cat">${CATS.map((c) => `<button type="button" class="chip ${sel === c ? 'active' : ''}" data-act="pickCat" data-val="${c}" style="color:${catColor(c)}">${catName(c)}</button>`).join('')}</div>`;

export function eventForm(ev, dateISO, state) {
  const e = ev || { title: '', cat: 'faith', date: dateISO || U.todayISO(), start: '18:00', end: '', allDay: false, place: '', notes: '', priority: 1, repeat: { freq: 'none' }, remind: 30, goalId: '' };
  const lang = getLang();
  return `<h2>${ev ? t('form.editEvent') : t('form.newEvent')}</h2>
  <div class="field"><label>${t('form.title')}</label><input class="input" id="f_title" value="${U.esc(e.title)}" placeholder="..."></div>
  <div class="field"><label>${t('form.category')}</label>${catChips(e.cat)}</div>
  <div class="field"><label>${t('form.date')}</label><input class="input" type="date" id="f_date" value="${e.date}"></div>
  <div class="field"><label>${t('form.allday')}</label>
    <label class="row" style="gap:8px"><input type="checkbox" id="f_allday" ${e.allDay ? 'checked' : ''}> <span class="small dim">${t('form.allday')}</span></label></div>
  <div class="two-col">
    <div class="field"><label>${t('form.start')}</label><input class="input" type="time" id="f_start" value="${e.start || ''}"></div>
    <div class="field"><label>${t('form.end')}</label><input class="input" type="time" id="f_end" value="${e.end || ''}"></div>
  </div>
  <div class="field"><label>${t('form.place')}</label><input class="input" id="f_place" value="${U.esc(e.place || '')}"></div>
  <div class="field"><label>${t('form.priority')}</label>
    <select class="select" id="f_prio">${[0, 1, 2].map((p) => `<option value="${p}" ${Number(e.priority) === p ? 'selected' : ''}>${t(['prio.low', 'prio.normal', 'prio.high'][p])}</option>`).join('')}</select></div>
  <div class="two-col">
    <div class="field"><label>${t('form.repeat')}</label>
      <select class="select" id="f_rep">${['none', 'daily', 'weekly', 'monthly', 'yearly'].map((f) => `<option value="${f}" ${(e.repeat && e.repeat.freq) === f ? 'selected' : ''}>${t('rep.' + f)}</option>`).join('')}</select></div>
    <div class="field"><label>${t('form.remind')}</label>
      <select class="select" id="f_remind">${[['none', t('rem.none')], [10, t('rem.10')], [30, t('rem.30')], [60, t('rem.60')], [1440, t('rem.1440')]].map(([v, lbl]) => `<option value="${v}" ${String(e.remind) === String(v) ? 'selected' : ''}>${lbl}</option>`).join('')}</select></div>
  </div>
  <div class="field"><label>${t('form.goal')}</label>
    <select class="select" id="f_goal"><option value="">${t('form.noGoal')}</option>${state.goals.map((g) => `<option value="${g.id}" ${e.goalId === g.id ? 'selected' : ''}>${U.esc(g.title)}</option>`).join('')}</select></div>
  <div class="field"><label>${t('form.notes')}</label><textarea class="textarea" id="f_notes">${U.esc(e.notes || '')}</textarea></div>
  <div class="btn-row">
    <button class="btn primary" data-act="saveEvent" data-id="${ev ? ev.id : ''}">${t('c.save')}</button>
    ${ev ? `<button class="btn danger" data-act="deleteEvent" data-id="${ev.id}">${t('c.delete')}</button>` : ''}
  </div>
  <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function taskForm(tk, dateISO, state) {
  const x = tk || { title: '', date: dateISO || U.todayISO(), priority: 1, notes: '', goalId: '', done: false };
  return `<h2>${tk ? t('form.editTask') : t('form.newTask')}</h2>
  <div class="field"><label>${t('form.title')}</label><input class="input" id="f_title" value="${U.esc(x.title)}"></div>
  <div class="field"><label>${t('form.due')}</label><input class="input" type="date" id="f_date" value="${x.date || ''}"></div>
  <div class="field"><label>${t('form.priority')}</label>
    <select class="select" id="f_prio">${[0, 1, 2].map((p) => `<option value="${p}" ${Number(x.priority) === p ? 'selected' : ''}>${t(['prio.low', 'prio.normal', 'prio.high'][p])}</option>`).join('')}</select></div>
  <div class="field"><label>${t('form.goal')}</label>
    <select class="select" id="f_goal"><option value="">${t('form.noGoal')}</option>${state.goals.map((g) => `<option value="${g.id}" ${x.goalId === g.id ? 'selected' : ''}>${U.esc(g.title)}</option>`).join('')}</select></div>
  <div class="field"><label>${t('form.notes')}</label><textarea class="textarea" id="f_notes">${U.esc(x.notes || '')}</textarea></div>
  <div class="btn-row">
    <button class="btn primary" data-act="saveTask" data-id="${tk ? tk.id : ''}">${t('c.save')}</button>
    ${tk ? `<button class="btn danger" data-act="deleteTask" data-id="${tk.id}">${t('c.delete')}</button>` : ''}
  </div>
  <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function goalForm(g) {
  const x = g || { title: '', target: '', current: 0, unit: '', deadline: '2027-12-31', status: 'active', area: 'life' };
  return `<h2>${g ? t('form.editGoal') : t('form.newGoal')}</h2>
  <div class="field"><label>${t('form.title')}</label><input class="input" id="f_title" value="${U.esc(x.title)}"></div>
  <div class="two-col">
    <div class="field"><label>${t('form.target')}</label><input class="input" id="f_target" type="number" value="${x.target || ''}"></div>
    <div class="field"><label>${t('goals.current')}</label><input class="input" id="f_current" type="number" value="${x.current || 0}"></div>
  </div>
  <div class="field"><label>${t('form.deadline')}</label><input class="input" type="date" id="f_deadline" value="${x.deadline || ''}"></div>
  <div class="field"><label>${t('form.status')}</label>
    <select class="select" id="f_status">
      <option value="active" ${x.status === 'active' ? 'selected' : ''}>${t('goals.active')}</option>
      <option value="done" ${x.status === 'done' ? 'selected' : ''}>${t('goals.done')}</option>
    </select></div>
  <div class="btn-row">
    <button class="btn primary" data-act="saveGoal" data-id="${g ? g.id : ''}">${t('c.save')}</button>
    ${g ? `<button class="btn danger" data-act="deleteGoal" data-id="${g.id}">${t('c.delete')}</button>` : ''}
  </div>
  <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function personForm(p) {
  const x = p || { name: '', relation: '', birthday: '', phone: '', notes: '', giftIdea: '', giftBudget: '' };
  return `<h2>${p ? t('c.edit') : t('bdays.new')}</h2>
  <div class="field"><label>${t('form.name')}</label><input class="input" id="f_name" value="${U.esc(x.name)}"></div>
  <div class="field"><label>${t('form.relation')}</label><input class="input" id="f_relation" value="${U.esc(x.relation || '')}" placeholder="أمي، صاحبي، ..."></div>
  <input type="hidden" id="f_memorial" value="${x.memorial ? '1' : '0'}">
  <div class="field"><label>تذكار</label>
    <div class="chips">
      <button type="button" class="chip ${x.memorial ? 'active' : ''}" data-act="pMemorial">شخص مش معانا</button>
    </div>
    <div class="tiny dim" style="margin-top:6px">لو مفعّل، مش هيظهر في أعياد الميلاد ولا التنبيهات، وملفه بيفضل محفوظ.</div>
  </div>
  <div class="field"><label>تاريخ التذكار (اختياري)</label><input class="input" type="date" id="f_passedOn" value="${x.passedOn || ''}"></div>
  <div class="field"><label>${t('form.birthday')}</label><input class="input" type="date" id="f_birthday" value="${x.birthday || ''}"></div>
  <div class="field"><label>${t('form.phone')} (${t('c.optional')})</label><input class="input" id="f_phone" type="tel" value="${U.esc(x.phone || '')}"></div>
  <div class="two-col">
    <div class="field"><label>${t('form.gift')}</label><input class="input" id="f_gift" value="${U.esc(x.giftIdea || '')}"></div>
    <div class="field"><label>${t('form.budget')}</label><input class="input" id="f_budget" type="number" value="${x.giftBudget || ''}"></div>
  </div>
  <div class="field"><label>${t('form.notes')}</label><textarea class="textarea" id="f_notes">${U.esc(x.notes || '')}</textarea></div>
  <div class="btn-row">
    <button class="btn primary" data-act="savePerson" data-id="${p ? p.id : ''}">${t('c.save')}</button>
    ${p ? `<button class="btn danger" data-act="deletePerson" data-id="${p.id}">${t('c.delete')}</button>` : ''}
  </div>
  ${p && p.phone ? `<div class="btn-row" style="margin-top:9px">
    <a class="btn sm" href="tel:${U.esc(p.phone)}">${t('bdays.call')}</a>
    <a class="btn sm" href="https://wa.me/${U.esc(String(p.phone).replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener">WhatsApp</a>
    <button class="btn sm ${p.greetedYear === new Date().getFullYear() ? 'primary' : ''}" data-act="greetPerson" data-id="${p.id}">${t('bdays.markGreeted')}</button>
  </div>` : p ? `<div class="btn-row" style="margin-top:9px"><button class="btn sm" data-act="greetPerson" data-id="${p.id}">${t('bdays.markGreeted')}</button></div>` : ''}
  ${(() => { const mm = p ? personMemories(p.name) : []; return mm.length ? `<div class="field"><label>ذكريات</label>
      <div class="mem-strip">${mm.slice(0, 6).map((m) => `<button type="button" class="mem-thumb" data-act="memOpen" data-id="${m.id}"><img src="${(window.__lifeos && window.__lifeos.state.memUrls[m.id]) || ''}" alt=""></button>`).join('')}</div></div>` : ''; })()}
  <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function habitForm(h) {
  const x = h || { name: '' };
  return `<h2>${t('habits.new')}</h2>
  <div class="field"><label>${t('form.name')}</label><input class="input" id="f_name" value="${U.esc(x.name)}" placeholder="قرآن، رياضة، إنجليزي..."></div>
  <div class="btn-row">
    <button class="btn primary" data-act="saveHabit" data-id="${h ? h.id : ''}">${t('c.save')}</button>
    ${h ? `<button class="btn danger" data-act="deleteHabit" data-id="${h.id}">${t('c.delete')}</button>` : ''}
  </div>
  <div class="btn-row" style="margin-top:9px"><button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}
