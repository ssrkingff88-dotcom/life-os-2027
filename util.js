// util.js — dates, Hijri, recurrence, formatting
export const uid = (p = 'r') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => iso(new Date());
export const parseISO = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const startOfWeek = (d, ws = 6) => { const x = new Date(d); const diff = (x.getDay() - ws + 7) % 7; x.setDate(x.getDate() - diff); return x; };
export const sameDay = (a, b) => iso(a) === iso(b);
export const diffDays = (aISO, bISO) => Math.round((parseISO(bISO) - parseISO(aISO)) / 86400000);
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

export const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DOW_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const DOW_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DOW_SHORT_AR = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export function monthName(m, lang = 'ar') { return (lang === 'ar' ? MONTHS_AR : MONTHS_EN)[m]; }
export function dowName(d, lang = 'ar', short = false) {
  const i = d.getDay();
  if (lang === 'ar') return short ? DOW_SHORT_AR[i] : DOW_AR[i];
  return DOW_EN[i];
}

// Hijri (Umm al-Qura) through the platform's own calendar data
const HIJRI_MONTHS = ['محرّم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوّال', 'ذو القعدة', 'ذو الحجة'];
let _hijFmt = null;
function hijFmt() {
  if (!_hijFmt) {
    try {
      _hijFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
    } catch (e) { _hijFmt = null; }
  }
  return _hijFmt;
}
export function hijriParts(date) {
  const f = hijFmt();
  if (!f) return null;
  try {
    const parts = f.formatToParts(date);
    const get = (t) => Number((parts.find((p) => p.type === t) || {}).value);
    const y = get('year'), m = get('month'), d = get('day');
    if (!y || !m || !d) return null;
    return { y, m, d };
  } catch (e) { return null; }
}
export function hijriLabel(date, lang = 'ar') {
  const p = hijriParts(date);
  if (!p) return '';
  if (lang === 'ar') return `${p.d} ${HIJRI_MONTHS[p.m - 1]} ${p.y}هـ`;
  return `${p.d}/${p.m}/${p.y} AH`;
}
export function hijriDay(date) { const p = hijriParts(date); return p ? p.d : ''; }
export function hijriMonthOf(year, month) {
  // dominant hijri month inside a gregorian month, for labels
  const p = hijriParts(new Date(year, month, 15));
  return p ? HIJRI_MONTHS[p.m - 1] : '';
}

export function fmtTime(hhmm, lang = 'ar') {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  if (lang === 'ar') {
    const suffix = h < 12 ? 'ص' : 'م';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${pad(m)} ${suffix}`;
  }
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

export function fmtDateLong(date, lang = 'ar') {
  return lang === 'ar'
    ? `${dowName(date, 'ar')} ${date.getDate()} ${monthName(date.getMonth(), 'ar')} ${date.getFullYear()}`
    : `${dowName(date, 'en')}, ${monthName(date.getMonth(), 'en')} ${date.getDate()}, ${date.getFullYear()}`;
}

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Expand a (possibly recurring) event into concrete ISO dates between from/to (inclusive)
export function occurrences(ev, fromISO, toISO) {
  const start = parseISO(ev.date);
  const from = parseISO(fromISO);
  const to = parseISO(toISO);
  const rep = ev.repeat || { freq: 'none' };
  const freq = rep.freq || 'none';
  const until = rep.until ? parseISO(rep.until) : null;
  const out = [];
  if (freq === 'none') {
    if (start >= from && start <= to) out.push(ev.date);
    return out;
  }
  const interval = Math.max(1, Number(rep.interval) || 1);
  let guard = 0;
  if (freq === 'daily' || freq === 'weekly') {
    const step = (freq === 'daily' ? 1 : 7) * interval;
    let cur = new Date(start);
    if (cur < from) {
      const gapDays = Math.floor((from - cur) / 86400000);
      const steps = Math.floor(gapDays / step);
      cur = addDays(cur, steps * step);
      while (cur < from && guard++ < 400) cur = addDays(cur, step);
    }
    while (cur <= to && guard++ < 900) {
      if (!until || cur <= until) out.push(iso(cur));
      cur = addDays(cur, step);
    }
  } else if (freq === 'monthly') {
    let i = 0;
    while (guard++ < 400) {
      const d = new Date(start.getFullYear(), start.getMonth() + i * interval, start.getDate());
      if (d > to) break;
      if (d >= from && (!until || d <= until)) out.push(iso(d));
      i++;
    }
  } else if (freq === 'yearly') {
    for (let i = 0; i < 60; i++) {
      const d = new Date(start.getFullYear() + i * interval, start.getMonth(), start.getDate());
      if (d > to) break;
      if (d >= from && (!until || d <= until)) out.push(iso(d));
    }
  }
  return out;
}

export function nextOccurrence(ev, fromISO) {
  const end = iso(addDays(parseISO(fromISO), 400));
  const list = occurrences(ev, fromISO, end).sort();
  return list[0] || null;
}

// birthday helpers: person.birthday stored as YYYY-MM-DD or MM-DD
export function bdayThisYear(person, year) {
  if (!person.birthday) return null;
  const parts = person.birthday.split('-').map(Number);
  const m = parts.length === 3 ? parts[1] : parts[0];
  const d = parts.length === 3 ? parts[2] : parts[1];
  if (!m || !d) return null;
  return iso(new Date(year, m - 1, d));
}
export function nextBirthday(person, fromISO = todayISO()) {
  const base = parseISO(fromISO);
  let b = bdayThisYear(person, base.getFullYear());
  if (!b) return null;
  if (diffDays(fromISO, b) < 0) b = bdayThisYear(person, base.getFullYear() + 1);
  return b;
}

export function weekdayIndexOf(isoStr) { return parseISO(isoStr).getDay(); }
export function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
