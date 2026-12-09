import { requireUser } from './auth.server';
import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { computeResults, getPhases, getSettings, loadAll, log, one } from './core.server';
import { levelOf, parseChecks, phaseStatus } from './levels';

const regOpen = async () => {
  const [phases, s] = await Promise.all([getPhases(), getSettings()]);
  const reg = phases.find(p => p.key === 'reg');
  return { open: reg ? phaseStatus(reg) === 'open' : true, started: !!s.started, published: !!s.published };
};

export const registerTeam = publicFn({ method: 'POST', description: 'پیش‌ثبت‌نام یک تیم جدید' })
  .validator(z.object({
    name: z.string().trim().min(2).max(80), domain: z.string().max(40), leaderName: z.string().trim().min(2).max(80),
    mobile: z.string().regex(/^09\d{9}$/), members: z.string().max(1000),
    description: z.string().trim().min(10).max(2000), videoLink: z.string().url().or(z.literal('')), consent: z.literal(true),
  }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    const st = await regOpen();
    if (st.started) throw new ZiteError('CONFLICT', 'پیش‌ثبت‌نام بسته شده و رقابت شروع شده است');
    if (!st.open) throw new ZiteError('CONFLICT', 'مهلت پیش‌ثبت‌نام باز نیست');
    const [mine, dup] = await Promise.all([
      zite.teams.findOne({ filters: { ownerMobile: context.user.mobile } }),
      zite.teams.findOne({ filters: { name: data.name } }),
    ]);
    if (mine) throw new ZiteError('CONFLICT', 'شما قبلاً یک تیم ثبت کرده‌اید');
    if (dup) throw new ZiteError('CONFLICT', 'این نام تیم قبلاً ثبت شده است');
    const t = await zite.teams.create({ record: { ...data, videoLink: data.videoLink || undefined, status: 'pending', ownerMobile: context.user.mobile, version: 1 } });
    await log(`پیش‌ثبت‌نام تیم ${data.name}`, context.user.email);
    return { trackingNumber: t.trackingNumber ?? 0 };
  });

export const getMyTeam = publicFn({ method: 'GET', description: 'پرونده تیم کاربر فعلی' }).handler(async () => {
  const context = { user: await requireUser() };
  const t = await zite.teams.findOne({ filters: { ownerMobile: context.user.mobile } });
  if (!t) return null;
  const st = await regOpen();
  let result = null as null | { trl: number | null; mrl: number | null; final: number | null; trlLevel: number; mrlLevel: number; feedback: { metric: string; text: string }[] };
  if (st.published) {
    const all = await loadAll();
    const r = computeResults(all).rows.find(x => x.id === t.id);
    const fb = all.scores.filter(s => one(s.team) === t.id && s.submitted && s.feedback).map(s => ({ metric: s.metric ?? '', text: s.feedback ?? '' }));
    if (r) result = { trl: r.TRL.avg, mrl: r.MRL.avg, final: r.final, trlLevel: r.TRL.level, mrlLevel: r.MRL.level, feedback: fb };
  }
  return {
    id: t.id, name: t.name ?? '', domain: t.domain ?? '', description: t.description ?? '', mvpLink: t.mvpLink ?? '',
    status: t.status ?? 'pending', consent: !!t.consent, trackingNumber: t.trackingNumber ?? 0, version: t.version ?? 1,
    trlChecks: parseChecks(t.selfTrlChecks), mrlChecks: parseChecks(t.selfMrlChecks),
    trlEvidence: t.selfTrlEvidence ?? '', mrlEvidence: t.selfMrlEvidence ?? '',
    editable: !st.started, published: st.published, result,
  };
});

export const saveTeamInfo = publicFn({ method: 'POST', description: 'ویرایش اطلاعات تیم و لینک MVP' })
  .validator(z.object({ name: z.string().trim().min(2).max(80), mvpLink: z.string().url().or(z.literal('')), description: z.string().max(2000), consent: z.boolean() }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    const t = await zite.teams.findOne({ filters: { ownerMobile: context.user.mobile } });
    if (!t) throw new ZiteError('NOT_FOUND', 'تیمی برای شما ثبت نشده');
    const st = await regOpen();
    if (st.started) throw new ZiteError('FORBIDDEN', 'رقابت شروع شده و ویرایش پرونده بسته است');
    await zite.teams.update({ id: t.id, record: { ...data, mvpLink: data.mvpLink || undefined, version: (t.version ?? 1) + 1 } });
  });

export const saveSelfAssessment = publicFn({ method: 'POST', description: 'ذخیره خودارزیابی TRL یا MRL تیم' })
  .validator(z.object({ metric: z.enum(['TRL', 'MRL']), checks: z.array(z.string().max(10)).max(100), evidence: z.string().trim().min(5).max(3000) }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    const t = await zite.teams.findOne({ filters: { ownerMobile: context.user.mobile } });
    if (!t) throw new ZiteError('NOT_FOUND', 'تیمی برای شما ثبت نشده');
    const st = await regOpen();
    if (st.started) throw new ZiteError('FORBIDDEN', 'رقابت شروع شده و خودارزیابی قفل است');
    if (levelOf(data.metric, data.checks) < 1) throw new ZiteError('BAD_REQUEST', 'حداقل همه سنجه‌های سطح ۱ باید تأیید شوند');
    const json = JSON.stringify(data.checks);
    await zite.teams.update({ id: t.id, record: data.metric === 'TRL'
      ? { selfTrlChecks: json, selfTrlEvidence: data.evidence, version: (t.version ?? 1) + 1 }
      : { selfMrlChecks: json, selfMrlEvidence: data.evidence, version: (t.version ?? 1) + 1 } });
    await log(`خودارزیابی ${data.metric} تیم ${t.name}`, context.user.email);
  });
