// foot.js — simple football log with a short follow-up prompt after the match
import { state, db, U } from './state.js';
import { t, getLang } from './i18n.js';

const dt = (m) => {
  const d = U.parseISO(m.date);
  const [h, mi] = (m.time || '23:59').split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h || 0, mi || 0);
};

export const pendingPrompt = (m) => !m.feedback && dt(m) <= new Date();

export function pendingMatches() {
  return state.matches.filter(pendingPrompt).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}

export function footballHTML() {
  const list = state.matches.slice().sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="more">رجوع</button>
      <button class="btn sm primary" data-act="footAdd">+ سجّل ماتش</button>
    </div>
    ${list.length ? list.map((m) => {
      const d = U.parseISO(m.date);
      const pending = pendingPrompt(m);
      return `<div class="card tight match-card" data-act="footOpen" data-id="${m.id}">
        <div class="row between">
          <div class="grow">
            <div class="item-title">${U.esc(m.note || 'ماتش كورة')}</div>
            <div class="item-sub"><span>${U.dowName(d, getLang(), true)} ${d.getDate()} ${U.monthName(d.getMonth(), getLang())}</span>
              ${m.time ? `<span>· ${U.fmtTime(m.time, getLang())}</span>` : ''}</div>
          </div>
          ${pending ? `<span class="pill gold tiny">لسه محتاج كلمة</span>` : m.feedback ? `<span class="pill green tiny">تم</span>` : ''}
        </div>
        ${m.feedback ? `<div class="tiny dim" style="margin-top:6px">${U.esc(m.feedback)}</div>` : ''}
      </div>`;
    }).join('') : `<div class="empty">لسه مسجلتش ماتش</div>`}
    <div class="notice">سجل بسيط. مفيش أرقام ولا إحصائيات.</div>`;
}

export function matchFormHTML() {
  return `<h2>سجّل ماتش</h2>
    <div class="two-col">
      <div class="field"><label>التاريخ</label><input class="input" type="date" id="m_date" value="${U.todayISO()}"></div>
      <div class="field"><label>الوقت (اختياري)</label><input class="input" type="time" id="m_time"></div>
    </div>
    <div class="field"><label>سطر واحد (اختياري)</label><input class="input" id="m_note" placeholder="ملعب الحي مع الشباب"></div>
    <div class="btn-row"><button class="btn primary" data-act="footSave">${t('c.save')}</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function feedbackFormHTML(m) {
  const d = U.parseISO(m.date);
  return `<h2>${U.fmtDateLong(d, getLang())}</h2>
    <div class="field"><label>لعبت كويس النهاردة؟</label><textarea class="textarea" id="f_played" style="min-height:64px"></textarea></div>
    <div class="field"><label>كام جون؟</label><input class="input" id="f_goals" inputmode="numeric" placeholder="0"></div>
    <div class="field"><label>اللي لعبت معاهم كانوا كويسين؟</label><textarea class="textarea" id="f_mates" style="min-height:64px"></textarea></div>
    <div class="btn-row"><button class="btn primary" data-act="footFeedbackSave" data-id="${m.id}">${t('c.save')}</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button></div>`;
}

export function matchSheetHTML(m) {
  const d = U.parseISO(m.date);
  return `<h2>${U.esc(m.note || 'ماتش كورة')}</h2>
    <div class="card tight" style="margin-bottom:12px">
      <div class="rev-row"><span>التاريخ</span><b>${U.fmtDateLong(d, getLang())}</b></div>
      ${m.time ? `<div class="rev-row"><span>الوقت</span><b>${U.fmtTime(m.time, getLang())}</b></div>` : ''}
      ${m.feedback ? `<div class="rev-row"><span>كلمتك</span><b>${U.esc(m.feedback)}</b></div>` : ''}
    </div>
    ${!m.feedback ? `<button class="btn block primary" data-act="footFeedback" data-id="${m.id}" style="margin-bottom:9px">إضافة كلمتك</button>` : ''}
    <div class="btn-row"><button class="btn danger" data-act="footDelete" data-id="${m.id}">حذف</button>
      <button class="btn ghost" data-act="closeSheet">${t('c.close')}</button></div>`;
}

export function homePromptHTML() {
  const p = pendingMatches();
  if (!p.length) return '';
  return `<div class="card tight review-card" style="margin-top:10px">
    <div class="row between">
      <div class="grow"><div class="ci-title">لعبت كورة ${U.parseISO(p[0].date).getDate()} ${U.monthName(U.parseISO(p[0].date).getMonth(), getLang())}؟</div>
      <div class="tiny dim">قولّي بسرعة: لعبت كويس؟ كام جون؟ الناس كانت كويسة؟</div></div>
    </div>
    <div class="btn-row" style="margin-top:10px"><button class="btn sm primary" data-act="footFeedback" data-id="${p[0].id}">اكتب كلمة</button></div>
  </div>`;
}
