// eco.js — EcoIntelligence guided job builder (wizard -> review -> export -> share)
import { state, db, U } from './state.js';
import { t } from './i18n.js';

// Study types. Only EIA is fully built; the rest are listed and disabled.
export const ECO_TYPES = [
  { id: 'eia', ar: 'تقييم الأثر البيئي (EIA)', en: 'Environmental Impact Assessment', ready: true },
  { id: 'full', ar: 'دراسة بيئية متكاملة', en: 'Full environmental study', ready: false },
  { id: 'emp', ar: 'خطة الإدارة البيئية (EMP)', en: 'Environmental Management Plan', ready: false },
  { id: 'baseline', ar: 'دراسة خط الأساس والرصد', en: 'Baseline and monitoring study', ready: false },
  { id: 'mining', ar: 'دراسة تعدينية / محاجر', en: 'Mining and quarrying study', ready: false },
  { id: 'compliance', ar: 'تقرير امتثال تنظيمي', en: 'Regulatory compliance report', ready: false },
];

// Input questions for EIA, derived from the EcoIntelligence operating protocol:
// stage 1 (project understanding), stage 4 (data analysis), stage 11 (verifiable calculations), 17.2.
const EIA_QUESTIONS = [
  { id: 'activity', label: 'نوع النشاط وتصنيفه', hint: 'مثال: محجر رمل، مصنع أسمنت، مارينا', type: 'text', required: true },
  { id: 'location', label: 'الموقع', hint: 'المدينة والمنطقة ووصف الموقع', type: 'text', required: true },
  { id: 'coords', label: 'الإحداثيات', hint: 'خط العرض وخط الطول أو رقم القطعة', type: 'text', required: false },
  { id: 'area', label: 'المساحة الإجمالية', hint: 'مع الوحدة: م² أو كم²', type: 'text', required: true },
  { id: 'capacity', label: 'الطاقة الإنتاجية / حجم العمل', hint: 'مثال: 500 طن/يوم', type: 'text', required: false },
  { id: 'phase', label: 'المرحلة', hint: '', type: 'select', options: ['تخطيط', 'تصميم', 'تنفيذ', 'تشغيل', 'إغلاق وإعادة تأهيل'], required: true },
  { id: 'environment', label: 'الأوساط البيئية المتأثرة', hint: '', type: 'select', options: ['بري', 'بحري وساحلي', 'جوي', 'مياه عذبة', 'صناعي', 'مختلط'], required: true },
  { id: 'authority', label: 'الجهة التنظيمية والترخيص المطلوب', hint: 'مثال: المركز الوطني للرقابة على الالتزام البيئي', type: 'text', required: true },
  { id: 'baseline', label: 'بيانات الرصد / خط الأساس المتاحة', hint: 'اكتب ما هو متاح فعلاً، أو «لا يوجد»', type: 'textarea', required: false },
  { id: 'drawings', label: 'المخططات والخرائط المتاحة', hint: 'مخطط الموقع، خرائط، صور جوية', type: 'textarea', required: false },
  { id: 'documents', label: 'المستندات المتاحة', hint: 'وصف المشروع، RFI، دراسات سابقة، تراخيص', type: 'textarea', required: false },
  { id: 'deadline', label: 'تاريخ التسليم المطلوب', hint: '', type: 'date', required: false },
  { id: 'notes', label: 'ملاحظات ونواقص معروفة', hint: '', type: 'textarea', required: false },
];

// Review flow questions
const REVIEW_QUESTIONS = [
  { id: 'docName', label: 'اسم ملف الدراسة المطلوب تقييمها', hint: 'مثال: EIA-report-v2.pdf', type: 'text', required: true },
  { id: 'docAuthor', label: 'من أعدّ الدراسة', hint: 'الجهة أو المكتب', type: 'text', required: false },
  { id: 'docDate', label: 'تاريخ الدراسة / إصدارها', hint: '', type: 'text', required: false },
  { id: 'activity', label: 'نوع النشاط', hint: '', type: 'text', required: true },
  { id: 'location', label: 'الموقع', hint: '', type: 'text', required: true },
  { id: 'authority', label: 'الجهة التنظيمية المستهدفة', hint: '', type: 'text', required: false },
  { id: 'scope', label: 'المطلوب في التقييم', hint: '', type: 'select', options: ['تقييم شامل', 'فحص الامتثال التنظيمي فقط', 'مراجعة الحسابات والأرقام', 'مراجعة التوثيق والأدلة'], required: true },
  { id: 'notes', label: 'ملاحظات إضافية', hint: '', type: 'textarea', required: false },
];

const PARTS_NEW = [
  { id: 'exec', label: 'ملخص تنفيذي' },
  { id: 'chapters', label: 'الفصول كاملة' },
  { id: 'matrix', label: 'مصفوفة تقييم التأثيرات' },
  { id: 'evidence', label: 'سجل الأدلة والتحقق' },
  { id: 'gaps', label: 'قائمة النواقص المطلوبة من العميل' },
  { id: 'refs', label: 'قائمة المراجع' },
];
const PARTS_REVIEW = [
  { id: 'report', label: 'تقرير التقييم كامل' },
  { id: 'log', label: 'سجل الملاحظات بدرجات الخطورة' },
  { id: 'top', label: 'أخطر ٥ ملاحظات في ملخص' },
  { id: 'gaps', label: 'النواقص المطلوبة من العميل' },
  { id: 'before', label: 'سجل قبل/بعد للتصحيحات' },
];
const partsFor = (kind) => (kind === 'review' ? PARTS_REVIEW : PARTS_NEW);

let W = null;

export function resetWizard() { W = null; }
export function wizard() { return W; }

export function startWizard(kind) {
  W = {
    kind: kind || 'new',
    step: 0,
    typeId: kind === 'review' ? 'review' : null,
    answers: { ...(state.settings.project || {}) },
    outputs: { format: 'both', parts: partsFor(kind).map((p) => p.id) },
    file: '',
  };
  return W;
}

const stepTitle = (n) => ['نوع الطلب', 'نوع الدراسة', 'بيانات المشروع', 'المخرجات والصيغة', 'مراجعة الطلب', 'التصدير والإرسال'][n] || '';

function dots() {
  return `<div class="wiz-dots">${[0, 1, 2, 3, 4].map((i) => `<i class="${i <= W.step ? 'on' : ''}"></i>`).join('')}</div>`;
}

export function wizardHTML() {
  if (!W) return '';
  const body = W.step === 0 ? stepKind() : W.step === 1 ? stepType() : W.step === 2 ? stepInputs() : W.step === 3 ? stepOutputs() : W.step === 4 ? stepReview() : stepExport();
  return `<div class="wiz-head"><span class="wiz-step">خطوة ${Math.min(W.step + 1, 5)} من 5</span>
      <span class="wiz-title">${stepTitle(W.step)}</span></div>
    ${dots()}${body}`;
}

function stepKind() {
  return `<div class="field"><label>اختار نوع الطلب</label>
    <div class="pick-list">
      <button class="pick ${W.kind === 'new' ? 'active' : ''}" data-act="ecoPickKind" data-kind="new">
        <b>إنشاء دراسة جديدة</b><span>من بيانات المشروع + قاعدة المعرفة</span></button>
      <button class="pick ${W.kind === 'review' ? 'active' : ''}" data-act="ecoPickKind" data-kind="review">
        <b>تقييم دراسة جاهزة</b><span>مراجعة وتصنيف الملاحظات</span></button>
    </div></div>
    ${navButtons(0)}`;
}

function stepType() {
  if (W.kind === 'review') return `<div class="notice">هتقيّم دراسة جاهزة — هنحتاج اسم الملف وبياناته في الخطوة الجاية.</div>${navButtons(1)}`;
  return `<div class="field"><label>نوع الدراسة</label>
    <div class="pick-list">${ECO_TYPES.map((x) => `<button class="pick ${W.typeId === x.id ? 'active' : ''} ${x.ready ? '' : 'disabled'}"
      ${x.ready ? `data-act="ecoPickType" data-type="${x.id}"` : 'disabled'}>
      <b>${x.ar}</b><span>${x.ready ? 'جاهز' : 'قريباً'}</span></button>`).join('')}</div></div>
    ${navButtons(1)}`;
}

function stepInputs() {
  const qs = W.kind === 'review' ? REVIEW_QUESTIONS : EIA_QUESTIONS;
  const fields = qs.map((q) => {
    const val = W.answers[q.id] || '';
    const input = q.type === 'select'
      ? `<select class="select" id="q_${q.id}">${q.options.map((o) => `<option ${val === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`
      : q.type === 'textarea'
        ? `<textarea class="textarea" id="q_${q.id}">${U.esc(val)}</textarea>`
        : `<input class="input" type="${q.type}" id="q_${q.id}" value="${U.esc(val)}" placeholder="${q.hint}">`;
    return `<div class="field"><label>${q.label}${q.required ? ' *' : ''}</label>${input}${q.hint && q.type !== 'text' ? `<div class="tiny dim">${q.hint}</div>` : ''}</div>`;
  }).join('');
  return fields + navButtons(2);
}

function stepOutputs() {
  const fm = W.outputs.format;
  const parts = partsFor(W.kind).map((p) => `<button class="chip ${W.outputs.parts.includes(p.id) ? 'active' : ''}" data-act="ecoPickPart" data-part="${p.id}">${p.label}</button>`).join('');
  return `<div class="field"><label>صيغة المخرج</label>
      <div class="chips">
        ${[['both', 'Word + PDF'], ['word', 'Word'], ['pdf', 'PDF']].map(([v, l]) => `<button class="chip ${fm === v ? 'active' : ''}" data-act="ecoPickFormat" data-format="${v}">${l}</button>`).join('')}
      </div></div>
    <div class="field"><label>مكونات المخرج</label><div class="chips">${parts}</div></div>
    ${navButtons(3)}`;
}

function stepReview() {
  const qs = W.kind === 'review' ? REVIEW_QUESTIONS : EIA_QUESTIONS;
  const rows = qs.filter((q) => W.answers[q.id]).map((q) => `<div class="rev-row"><span>${q.label}</span><b>${U.esc(W.answers[q.id])}</b></div>`).join('');
  const typeName = W.kind === 'review' ? 'تقييم دراسة جاهزة' : (ECO_TYPES.find((x) => x.id === W.typeId) || {}).ar;
  return `<div class="card tight" style="margin-bottom:12px">
      <div class="rev-row"><span>النوع</span><b>${W.kind === 'review' ? 'تقييم دراسة' : 'إنشاء دراسة'}</b></div>
      <div class="rev-row"><span>التصنيف</span><b>${typeName}</b></div>
      <div class="rev-row"><span>الصيغة</span><b>${W.outputs.format === 'both' ? 'Word + PDF' : W.outputs.format === 'word' ? 'Word' : 'PDF'}</b></div>
    </div>
    ${rows || '<div class="empty">مفيش بيانات</div>'}
    ${navButtons(4)}`;
}

function stepExport() {
  return `<div class="card tight" style="margin-bottom:12px">
      <div class="small">الطلب جاهز. تقدر تنزّله كملف، أو تبعته لـInstinct على الشات.</div>
    </div>
    <div class="btn-row" style="margin-top:0">
      <button class="btn primary" data-act="ecoShare">شغّل Eco Engine</button>
      <button class="btn" data-act="ecoDownload">نزّل الملف</button>
    </div>
    <div class="btn-row"><button class="btn ghost" data-act="ecoRestart">طلب جديد</button></div>
    <div class="notice">«شغّل Eco Engine» بيفتح شيت المشاركة وتبعته لـInstinct؛ ولو المشاركة مش متاحة بينسخ الطلب. الملف بينزل كنسخة كاملة من بيانات المشروع والطلب.</div>`;
}

function navButtons(step) {
  return `<div class="btn-row">
      ${step > 0 ? `<button class="btn ghost" data-act="ecoBack">رجوع</button>` : `<button class="btn ghost" data-act="closeSheet">${t('c.cancel')}</button>`}
      <button class="btn primary" data-act="ecoNext">${step === 3 ? 'مراجعة الطلب' : 'التالي'}</button>
    </div>`;
}

export function readStepInputs() {
  const qs = W.kind === 'review' ? REVIEW_QUESTIONS : EIA_QUESTIONS;
  for (const q of qs) {
    const el = document.getElementById('q_' + q.id);
    if (el) W.answers[q.id] = el.value.trim();
  }
  return W.answers;
}

export function validateStep() {
  const qs = W.kind === 'review' ? REVIEW_QUESTIONS : EIA_QUESTIONS;
  const missing = qs.filter((q) => q.required && !(W.answers[q.id] || '').trim());
  return missing.map((q) => q.label);
}

export function pickType(id) { W.typeId = id; }
export function defaultParts(kind) { return partsFor(kind).map((p) => p.id); }
export function pickFormat(f) { W.outputs.format = f; }
export function togglePart(p) {
  const i = W.outputs.parts.indexOf(p);
  if (i >= 0) W.outputs.parts.splice(i, 1); else W.outputs.parts.push(p);
}

const line = (label, value) => `- ${label}: ${value || 'غير مذكور'}`;

export function buildBrief() {
  const a = W.answers;
  const isReview = W.kind === 'review';
  const typeName = isReview ? 'مراجعة وتقييم دراسة جاهزة' : (ECO_TYPES.find((x) => x.id === W.typeId) || {}).ar;
  const parts = partsFor(W.kind).filter((p) => W.outputs.parts.includes(p.id)).map((p) => '- ' + p.label).join('\n');
  const fmt = W.outputs.format === 'both' ? 'Word + PDF' : W.outputs.format === 'word' ? 'Word' : 'PDF';

  const projectBlock = isReview
    ? [
        line('ملف الدراسة', a.docName), line('من أعدّها', a.docAuthor), line('تاريخها', a.docDate),
        line('نوع النشاط', a.activity), line('الموقع', a.location), line('الجهة التنظيمية', a.authority),
        line('نطاق التقييم', a.scope), line('ملاحظات', a.notes),
      ].join('\n')
    : [
        line('نوع النشاط', a.activity), line('الموقع', a.location), line('الإحداثيات', a.coords),
        line('المساحة', a.area), line('الطاقة الإنتاجية', a.capacity), line('المرحلة', a.phase),
        line('الأوساط البيئية', a.environment), line('الجهة التنظيمية', a.authority),
        line('بيانات الرصد / خط الأساس', a.baseline), line('المخططات والخرائط', a.drawings),
        line('المستندات المتاحة', a.documents), line('تاريخ التسليم', a.deadline), line('ملاحظات ونواقص', a.notes),
      ].join('\n');

  const rules = [
    'قواعد إلزامية:',
    '1) ابدأ بفهم بيانات المشروع أعلاه، وحدد الناقص قبل أي كتابة، وسجّل كل نقص بأثره.',
    '2) ارجع لقاعدة المعرفة EcoIntelligence على درايف (فئات 00 إلى 13)، واسترجع الأدلة الخاصة بنوع النشاط والوسط والموقع، لا استرجاعاً عاماً.',
    '3) صنّف كل مصدر: ملزم / إرشادي / مرجعي / غير صالح للاستناد، وأعد مع كل مقطع: معرف المستند واسمه، الجهة، الإصدار، الصفحة أو المادة، النص الداعم، حالة السريان، وطبيعة الإلزام.',
    '4) لا تستخدم أي حد رقمي أو اشتراط لم تقرأه فعلياً في مصدره؛ غياب نتيجة البحث يعني «غير مفهرس» لا «غير موجود».',
    '5) لا تخترع قياسات أو إحداثيات أو مساحات أو مراجع. كل رقم لازم يطلع من حساب موثق: المعادلة، المدخلات ومصدرها، الوحدات، الناتج.',
    '6) فرّق بين: بيانات مشروع فعلية، بيانات مرجعية، بيانات تنظيمية، ومحتوى كتبته أنت.',
    '7) «لا أملك مصدراً كافياً لهذا الجزء» نتيجة مقبولة ومطلوبة، وسلّم الجزء المدعوم فقط.',
    '8) لو أي مرجع أو ملف من قاعدة المعرفة ناقص أو غير مقروء، اطلبه مني قبل ما تكمل، وما تخترعش بديلاً عنه.',
  ].join('\n');

  const deliver = isReview
    ? [
        'المطلوب:',
        '- سجل ملاحظات بالموضع، ولكل ملاحظة: الفئة (تنظيمية / حسابية / علمية / نقص بيانات / ضعف توثيق / توصيات تحسين)، ودرجة الخطورة (حرجة / مرتفعة / متوسطة / منخفضة)، والدليل، والإجراء التصحيحي.',
        '- لا تمنح الدراسة صفة «جاهزة» أو «مقبولة»؛ القرار للاستشاري البشري.',
        '- لا تعدّل الملف الأصلي: التصحيح إصدار عمل جديد مع سجل قبل/بعد وسبب التعديل ودليله.',
      ].join('\n')
    : [
        'المطلوب:',
        '- المراحل الثمانية بترتيبها مع بواباتها: فهم المشروع ← تحديد المتطلبات ← استرجاع الأدلة ← تحليل البيانات ← تقييم التأثيرات ← إعداد الدراسة ← مراجعة الجودة ← التسليم.',
        '- اعرض عليّ هيكل الدراسة قبل كتابة المحتوى، وابدأ بعد موافقتي.',
        '- البنية النهائية: غلاف، بيانات المشروع، سجل الإصدارات، ملخص تنفيذي، فهرس، قوائم الجداول والأشكال، الفصول، قائمة المراجع، الملاحق.',
        '- عربي فني RTL، المصطلح الإنجليزي عند أول ظهور فقط.',
      ].join('\n');

  return `طلب ${isReview ? 'تقييم دراسة' : 'إعداد دراسة'} — EcoIntelligence
التاريخ: ${U.todayISO()}
النوع: ${typeName}
الصيغة المطلوبة: ${fmt}

بيانات المشروع
${projectBlock}

المخرجات المطلوبة
${parts || '- غير محدد'}

${rules}

${deliver}

ملاحظة: هبعتلك ملفات المشروع وقاعدة البيانات على نفس الشات بعد الطلب.`;
}

export async function saveBrief() {
  const rec = { id: U.uid('br'), kind: W.kind, type: W.typeId || 'review', answers: W.answers, outputs: W.outputs, text: buildBrief(), createdAt: new Date().toISOString() };
  try { await db.put('briefs', rec); } catch (e) { /* older copy without the store */ }
  return rec;
}

export function downloadBrief() {
  const text = buildBrief();
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `eco-brief-${U.todayISO()}.txt`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  return text;
}

export async function shareText(text) {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Eco Engine — طلب', text });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'aborted';
    }
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; }
  catch (e) { return 'failed'; }
}

export function cardHTML() {
  const p = state.settings.project || {};
  return `<div class="card eco-card">
    <div class="row between" style="align-items:flex-start">
      <div class="grow">
        <div class="eco-kicker">ECOINTELLIGENCE</div>
        <div class="eco-title">مشروع الشغل</div>
        <div class="tiny dim">${p.activity ? U.esc(p.activity) + ' · ' + U.esc(p.location || '') : 'طلب دراسة جاهز يتبعت لـInstinct'}</div>
      </div>
      <div class="eco-badge">EI</div>
    </div>
    <div class="btn-row" style="margin-top:12px">
      <button class="btn primary sm" data-act="ecoStart" data-kind="new">إنشاء دراسة</button>
      <button class="btn sm" data-act="ecoStart" data-kind="review">تقييم دراسة</button>
    </div>
  </div>`;
}
