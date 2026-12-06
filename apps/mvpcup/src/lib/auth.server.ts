import { getCookie, setCookie, deleteCookie } from '@tanstack/react-start/server';
import { ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';

export type U = { id: string; mobile: string; name: string; email: string; isAdminLogin: boolean };
const COOKIE = 'mvp_session';
const enc = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function key() {
  return crypto.subtle.importKey('raw', enc.encode(`mvpcup-session::${process.env.ZITE_ADMIN_PASSWORD}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
async function sign(s: string) { return b64(await crypto.subtle.sign('HMAC', await key(), enc.encode(s))); }
export async function sha(s: string) { return b64(await crypto.subtle.digest('SHA-256', enc.encode(`otp::${process.env.ZITE_ADMIN_PASSWORD}::${s}`))); }

/** Normalizes Iranian mobile to 09xxxxxxxxx (accepts Persian digits, +98, 98). */
export function normMobile(raw: string) {
  const d = raw.replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/\D/g, '');
  const m = d.startsWith('98') ? '0' + d.slice(2) : d.startsWith('9') ? '0' + d : d;
  if (!/^09\d{9}$/.test(m)) throw new ZiteError('BAD_REQUEST', 'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹)');
  return m;
}

export async function startSession(id: string, mobile: string) {
  const payload = b64(enc.encode(JSON.stringify({ id, mobile, exp: Date.now() + 30 * 864e5 })));
  setCookie(COOKIE, `${payload}.${await sign(payload)}`, { httpOnly: true, secure: true, sameSite: 'none', partitioned: true, path: '/', maxAge: 30 * 86400 });
}
export function endSession() { deleteCookie(COOKIE, { path: '/', secure: true, sameSite: 'none', partitioned: true }); }

export async function currentUser(): Promise<U | null> {
  const raw = getCookie(COOKIE);
  if (!raw) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || sig !== await sign(payload)) return null;
  try {
    const p = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { id: string; mobile: string; exp: number };
    if (p.exp < Date.now()) return null;
    if (p.id === 'admin') return { id: 'admin', mobile: '', name: 'مدیر سامانه', email: 'admin', isAdminLogin: true };
    const a = await zite.accounts.findOne({ id: p.id });
    if (!a) return null;
    return { id: a.id, mobile: a.mobile ?? '', name: a.fullName ?? '', email: a.mobile ?? '', isAdminLogin: false };
  } catch { return null; }
}

export async function requireUser() {
  const u = await currentUser();
  if (!u) throw new ZiteError('UNAUTHORIZED', 'لطفاً ابتدا وارد شوید');
  return u;
}
