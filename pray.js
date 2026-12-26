// pray.js — prayer times (solar calculation, Umm al-Qura defaults)
// Standard astronomical method; verified against a published timetable before shipping.

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

function julianDay(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = (357.529 + 0.98560028 * D) % 360;
  const q = (280.459 + 0.98564736 * D) % 360;
  const L = (q + 1.915 * Math.sin(g * D2R) + 0.020 * Math.sin(2 * g * D2R)) % 360;
  const e = 23.439 - 0.00000036 * D;
  const RA = Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D / 15;
  const decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
  const eqTime = q / 15 - ((RA + 24) % 24);
  return { decl, eqTime };
}

function hourAngle(angle, lat, decl) {
  const cosH = (Math.sin(angle * D2R) - Math.sin(lat * D2R) * Math.sin(decl * D2R)) /
    (Math.cos(lat * D2R) * Math.cos(decl * D2R));
  if (cosH > 1 || cosH < -1) return null;
  return Math.acos(cosH) * R2D / 15;
}

function fmt(h) {
  if (h == null || isNaN(h)) return '';
  h = ((h % 24) + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  const carry = mm === 60 ? 1 : 0;
  const h2 = (hh + carry) % 24;
  const m2 = mm === 60 ? 0 : mm;
  return String(h2).padStart(2, '0') + ':' + String(m2).padStart(2, '0');
}

// opts: { lat, lon, tz (hours offset), fajrAngle, ishaAngle, ishaMinutes, asrFactor }
export function prayerTimes(date, opts) {
  const o = Object.assign({ lat: 26.4207, lon: 50.0888, tz: 3, fajrAngle: 18.5, ishaAngle: null, ishaMinutes: 90, asrFactor: 1 }, opts || {});
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
  const jd = julianDay(y, m, d) - o.lon / (15 * 24);
  const { decl, eqTime } = sunPosition(jd);

  const dhuhr = 12 + o.tz - o.lon / 15 - eqTime;
  const hSunrise = hourAngle(-0.833, o.lat, decl);
  const hFajr = hourAngle(-o.fajrAngle, o.lat, decl);
  const asrAngle = Math.atan(1 / (o.asrFactor + Math.tan(Math.abs(o.lat - decl) * D2R))) * R2D;
  const hAsr = hourAngle(asrAngle, o.lat, decl);
  const hIsha = o.ishaAngle ? hourAngle(-o.ishaAngle, o.lat, decl) : null;

  const sunrise = hSunrise == null ? null : dhuhr - hSunrise;
  const maghrib = hSunrise == null ? null : dhuhr + hSunrise;
  const fajr = hFajr == null ? null : dhuhr - hFajr;
  const asr = hAsr == null ? null : dhuhr + hAsr;
  const isha = hIsha != null ? dhuhr + hIsha : (maghrib != null ? maghrib + o.ishaMinutes / 60 : null);

  return {
    fajr: fmt(fajr), sunrise: fmt(sunrise), dhuhr: fmt(dhuhr), asr: fmt(asr),
    maghrib: fmt(maghrib), isha: fmt(isha),
  };
}

export const PRAYERS = [
  { id: 'fajr', ar: 'الفجر', en: 'Fajr' },
  { id: 'dhuhr', ar: 'الظهر', en: 'Dhuhr' },
  { id: 'asr', ar: 'العصر', en: 'Asr' },
  { id: 'maghrib', ar: 'المغرب', en: 'Maghrib' },
  { id: 'isha', ar: 'العشاء', en: 'Isha' },
];

export const CITIES = [
  { id: 'dammam', ar: 'الدمام', lat: 26.4207, lon: 50.0888, tz: 3 },
  { id: 'riyadh', ar: 'الرياض', lat: 24.7136, lon: 46.6753, tz: 3 },
  { id: 'jeddah', ar: 'جدة', lat: 21.4858, lon: 39.1925, tz: 3 },
  { id: 'makkah', ar: 'مكة المكرمة', lat: 21.3891, lon: 39.8579, tz: 3 },
  { id: 'cairo', ar: 'القاهرة', lat: 30.0444, lon: 31.2357, tz: 2 },
];

export function timesFor(date, cityId) {
  const c = CITIES.find((x) => x.id === cityId) || CITIES[0];
  return prayerTimes(date, { lat: c.lat, lon: c.lon, tz: c.tz });
}

export function nextPrayer(now, cityId) {
  const t = timesFor(now, cityId);
  const list = PRAYERS.map((p) => ({ ...p, time: t[p.id] })).filter((p) => p.time);
  const cur = now.getHours() * 60 + now.getMinutes();
  const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const next = list.find((p) => toMin(p.time) > cur);
  return { list, next: next || null };
}
