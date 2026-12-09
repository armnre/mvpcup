import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { endSession, normMobile, sha, startSession } from './auth.server';
import { log } from './core.server';

export const requestOtp = publicFn({ method: 'POST', description: 'ارسال کد یکبارمصرف به موبایل (فعلاً حالت دمو)' })
  .validator(z.object({ mobile: z.string().max(20) }))
  .handler(async ({ data }) => {
    const mobile = normMobile(data.mobile);
    const recent = await zite.otpCodes.findAll({ filters: { mobile }, sort: [{ field: 'expiresAt', direction: 'desc' }], limit: 1 });
    const last = recent.records[0];
    if (last?.expiresAt && !last.used && +new Date(last.expiresAt) - Date.now() > 105_000) throw new ZiteError('RATE_LIMITED', 'کد قبلی هنوز معتبر است؛ کمی صبر کنید');
    const code = String(10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90000));
    await zite.otpCodes.create({ record: { mobile, codeHash: await sha(mobile + code), expiresAt: new Date(Date.now() + 120_000).toISOString(), attempts: 0, used: false } });
    const account = await zite.accounts.findOne({ filters: { mobile } });
    // With a Kavenegar key configured the code goes by SMS; otherwise demo mode shows it on screen.
    const smsKey = process.env.KAVENEGAR_API_KEY;
    if (smsKey) {
      const q = new URLSearchParams({ receptor: mobile, token: code, template: process.env.KAVENEGAR_TEMPLATE || 'mvpcup' });
      const r = await fetch(`https://api.kavenegar.com/v1/${smsKey}/verify/lookup.json?${q}`);
      if (!r.ok) { console.error('SMS failed', r.status, await r.text()); throw new ZiteError('BAD_REQUEST', 'ارسال پیامک ناموفق بود؛ دوباره تلاش کنید'); }
      return { mobile, demoCode: null as string | null, isNew: !account, expiresIn: 120 };
    }
    return { mobile, demoCode: code as string | null, isNew: !account, expiresIn: 120 };
  });

export const verifyOtp = publicFn({ method: 'POST', description: 'تأیید کد یکبارمصرف و ورود یا ثبت‌نام با موبایل' })
  .validator(z.object({ mobile: z.string().max(20), code: z.string().max(10), fullName: z.string().max(80).optional() }))
  .handler(async ({ data }) => {
    const mobile = normMobile(data.mobile);
    const code = data.code.replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).trim();
    const { records } = await zite.otpCodes.findAll({ filters: { mobile }, sort: [{ field: 'expiresAt', direction: 'desc' }], limit: 1 });
    const otp = records[0];
    if (!otp || otp.used || !otp.expiresAt || +new Date(otp.expiresAt) < Date.now()) throw new ZiteError('BAD_REQUEST', 'کد منقضی شده؛ دوباره درخواست دهید');
    if ((otp.attempts ?? 0) >= 5) throw new ZiteError('RATE_LIMITED', 'تلاش‌های زیاد؛ کد جدید بگیرید');
    if (otp.codeHash !== await sha(mobile + code)) {
      await zite.otpCodes.update({ id: otp.id, record: { attempts: (otp.attempts ?? 0) + 1 } });
      throw new ZiteError('BAD_REQUEST', 'کد وارد شده اشتباه است');
    }
    await zite.otpCodes.update({ id: otp.id, record: { used: true } });
    let account = await zite.accounts.findOne({ filters: { mobile } });
    if (!account) {
      if (!data.fullName?.trim()) throw new ZiteError('BAD_REQUEST', 'نام و نام خانوادگی را وارد کنید');
      account = await zite.accounts.create({ record: { mobile, fullName: data.fullName.trim(), lastLogin: new Date().toISOString() } });
      await log('ثبت‌نام کاربر جدید', mobile);
    } else await zite.accounts.update({ id: account.id, record: { lastLogin: new Date().toISOString() } });
    await startSession(account.id, mobile);
    return { ok: true };
  });

export const adminLogin = publicFn({ method: 'POST', description: 'ورود ادمین با نام کاربری و رمز عبور' })
  .validator(z.object({ username: z.string().max(100), password: z.string().max(200) }))
  .handler(async ({ data }) => {
    const ok = data.username.trim().toLowerCase() === 'admin' && data.password === process.env.ZITE_ADMIN_PASSWORD;
    if (!ok) { await log('تلاش ناموفق ورود ادمین', data.username.slice(0, 40)); throw new ZiteError('UNAUTHORIZED', 'نام کاربری یا رمز عبور اشتباه است'); }
    await startSession('admin', '');
    await log('ورود ادمین', 'admin');
    return { ok: true };
  });

export const signOut = publicFn({ method: 'POST', description: 'خروج از حساب' }).handler(async () => { endSession(); return { ok: true }; });
