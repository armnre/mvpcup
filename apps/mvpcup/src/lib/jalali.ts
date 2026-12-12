// Jalali (Shamsi) <-> Gregorian conversion, Tehran time (UTC+3:30, no DST since 1401).
const div = (a: number, b: number) => Math.trunc(a / b);

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * ((gm + 9) % 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(j % 1461, 4) * 5 + 308;
  const gd = div(i % 153, 5) + 1, gm = (div(i, 153) % 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}
const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
function jalCal(jy: number) {
  const gy = jy + 621; let leapJ = -14, jp = BREAKS[0], jump = 0;
  for (let i = 1; i < BREAKS.length; i++) {
    const jm = BREAKS[i]; jump = jm - jp; if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(jump % 33, 4); jp = jm;
  }
  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div((n % 33) + 3, 4);
  if (jump % 33 === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = ((((n + 1) % 33) - 1) % 4); if (leap === -1) leap = 4;
  return { leap, gy, march };
}
const j2d = (jy: number, jm: number, jd: number) => { const r = jalCal(jy); return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1; };
function d2j(jdn: number) {
  const { gy } = d2g(jdn); let jy = gy - 621; const r = jalCal(jy);
  let k = jdn - g2d(gy, 3, r.march);
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: (k % 31) + 1 };
    k -= 186;
  } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
  return { jy, jm: 7 + div(k, 30), jd: (k % 30) + 1 };
}

export const monthLength = (jy: number, jm: number) => (jm <= 6 ? 31 : jm <= 11 ? 30 : jalCal(jy).leap === 0 ? 30 : 29);
export const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
export const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
const OFFSET = 3.5 * 36e5;

export type JParts = { jy: number; jm: number; jd: number; hh: number; mm: number };
export function isoToJ(iso: string): JParts {
  const t = new Date(+new Date(iso) + OFFSET);
  const { jy, jm, jd } = d2j(g2d(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()));
  return { jy, jm, jd, hh: t.getUTCHours(), mm: t.getUTCMinutes() };
}
export function jToIso(p: JParts) {
  const { gy, gm, gd } = d2g(j2d(p.jy, p.jm, p.jd));
  return new Date(Date.UTC(gy, gm - 1, gd, p.hh, p.mm) - OFFSET).toISOString();
}
/** 0 = Saturday */
export const weekdayOf = (jy: number, jm: number, jd: number) => (j2d(jy, jm, jd) + 2) % 7;
export const faNum = (n: number, pad = 0) => String(n).padStart(pad, '0').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);
