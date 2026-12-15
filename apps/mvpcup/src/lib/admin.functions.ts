import { normMobile, requireUser } from './auth.server';
import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { computeResults, getPhases, getRoles, loadAll, log, many, one, requireAdmin } from './core.server';
import { parseChecks } from './levels';



export const getAdminData = publicFn({ method: 'GET', description: 'همه داده‌های پنل مدیریت' }).handler(async () => {
  const context = { user: await requireUser() };
  await requireAdmin(context.user);
  const [all, phases, admins, slots, logs] = await Promise.all([
    loadAll(), getPhases(), zite.admins.findAll({ limit: 100 }),
    zite.scheduleSlots.findAll({ sort: [{ field: 'order', direction: 'asc' }], limit: 100 }),
    zite.activityLog.findAll({ sort: [{ field: 'at', direction: 'desc' }], limit: 100 }),
  ]);
  const { rows, ranked } = computeResults(all);
  const s = all.settings;
  return {
    settings: { judgesPerTeam: s.judgesPerTeam ?? 3, aggregation: s.aggregation ?? 'mean', weightTrl: s.weightTrl ?? 50, weightMrl: s.weightMrl ?? 50, weightSelf: s.weightSelf ?? 0, threshold: s.threshold ?? 20, finalists: s.finalists ?? 8, capacity: s.capacity ?? 32, published: !!s.published, started: !!s.started, locked: !!s.locked, projector: !!s.projector, currentTeamId: s.currentTeamId ?? null, criteriaWeights: s.criteriaWeights ?? null },
    phases: phases.map(p => ({ id: p.id, name: p.name ?? '', key: p.key ?? '', start: p.start ?? null, end: p.end ?? null, manualStatus: p.manualStatus ?? null })),
    teams: all.teams.map(t => ({ id: t.id, name: t.name ?? '', domain: t.domain ?? '', leaderName: t.leaderName ?? '', mobile: t.mobile ?? '', email: t.email ?? '', status: t.status ?? 'pending', trackingNumber: t.trackingNumber ?? 0, hasSelf: parseChecks(t.selfTrlChecks).length > 0 && parseChecks(t.selfMrlChecks).length > 0 && !!t.selfTrlEvidence && !!t.selfMrlEvidence, created: t.created ?? null })),
    judges: all.judges.map(j => ({ id: j.id, name: j.name ?? '', mobile: j.mobile ?? '', expertise: j.expertise ?? '', conflicts: many(j.conflictTeams) })),
    assigns: all.assigns.map(a => ({ judge: one(a.judge), team: one(a.team) })),
    scores: all.scores.map(x => ({ judge: one(x.judge), team: one(x.team), metric: x.metric ?? '', submitted: !!x.submitted })),
    results: rows, ranked,
    admins: admins.records.map(a => ({ id: a.id, mobile: a.mobile ?? a.email ?? '' })),
    slots: slots.records.map(x => ({ id: x.id, team: one(x.team), at: x.slotTime ?? null })),
    logs: logs.records.map(l => ({ id: l.id, action: l.action ?? '', actor: l.actor ?? '', at: l.at ?? null })),
  };
});

export const savePhase = publicFn({ method: 'POST', description: 'ذخیره زمان یا وضعیت دستی یک مرحله' })
  .validator(z.object({ id: z.string(), start: z.string(), end: z.string(), manualStatus: z.enum(['open', 'closed', 'auto']) }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    await requireAdmin(context.user);
    if (+new Date(data.end) <= +new Date(data.start)) throw new ZiteError('BAD_REQUEST', 'پایان باید بعد از شروع باشد');
    await zite.phases.update({ id: data.id, record: { start: data.start, end: data.end, manualStatus: data.manualStatus === 'auto' ? null as never : data.manualStatus } });
    await log('تغییر زمان‌بندی مرحله', context.user.email);
  });

export const setTeamStatus = publicFn({ method: 'POST', description: 'تغییر وضعیت یک تیم' })
  .validator(z.object({ id: z.string(), status: z.enum(['approved', 'waitlist', 'rejected', 'pending']) }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    await requireAdmin(context.user);
    const all = await loadAll();
    if (all.settings.started) throw new ZiteError('CONFLICT', 'رقابت شروع شده و فهرست تیم‌ها قفل است');
    const t = all.teams.find(x => x.id === data.id);
    if (!t) throw new ZiteError('NOT_FOUND', 'تیم یافت نشد');
    let status = data.status;
    if (status === 'approved') {
      const ok = parseChecks(t.selfTrlChecks).length && parseChecks(t.selfMrlChecks).length;
      if (!ok) throw new ZiteError('BAD_REQUEST', 'این تیم هنوز خودارزیابی TRL و MRL را تکمیل نکرده است');
      if (all.teams.filter(x => x.status === 'approved' && x.id !== t.id).length >= (all.settings.capacity ?? 32)) status = 'waitlist';
    }
    await zite.teams.update({ id: t.id, record: { status } });
    await log(`وضعیت تیم ${t.name}: ${status}`, context.user.email);
    return { status };
  });

export const fillCapacity = publicFn({ method: 'POST', description: 'تکمیل خودکار ظرفیت تیم‌ها به ترتیب ثبت' }).handler(async () => {
  const context = { user: await requireUser() };
  await requireAdmin(context.user);
  const all = await loadAll();
  if (all.settings.started) throw new ZiteError('CONFLICT', 'رقابت شروع شده است');
  let n = all.teams.filter(t => t.status === 'approved').length;
  for (const t of all.teams.filter(x => x.status === 'pending' || x.status === 'waitlist')) {
    if (n >= (all.settings.capacity ?? 32)) break;
    if (!parseChecks(t.selfTrlChecks).length || !parseChecks(t.selfMrlChecks).length) continue;
    await zite.teams.update({ id: t.id, record: { status: 'approved' } }); n++;
  }
  await log('تکمیل خودکار ظرفیت', context.user.email);
});

export const startCompetition = publicFn({ method: 'POST', description: 'نهایی‌سازی فهرست و شروع رسمی رقابت' }).handler(async () => {
  const context = { user: await requireUser() };
  await requireAdmin(context.user);
  const all = await loadAll();
  const ap = all.teams.filter(t => t.status === 'approved').length;
  if (ap !== (all.settings.capacity ?? 32)) throw new ZiteError('BAD_REQUEST', `برای شروع باید دقیقاً ${all.settings.capacity ?? 32} تیم تأیید شده باشد`);
  for (const t of all.teams.filter(x => x.status === 'pending')) await zite.teams.update({ id: t.id, record: { status: 'waitlist' } });
  await zite.settings.update({ id: all.settings.id, record: { started: true } });
  await log('شروع رسمی رقابت', context.user.email);
});

export const saveJudge = publicFn({ method: 'POST', description: 'افزودن یا ویرایش داور' })
  .validator(z.object({ id: z.string().optional(), name: z.string().trim().min(2), mobile: z.string().max(20), expertise: z.string().max(100), conflicts: z.array(z.string()) }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    await requireAdmin(context.user);
    const record = { name: data.name, mobile: normMobile(data.mobile), expertise: data.expertise, conflictTeams: data.conflicts };
    if (data.id) await zite.judges.update({ id: data.id, record });
    else await zite.judges.create({ record });
    await log(`ذخیره داور ${data.name}`, context.user.email);
  });

export const deleteJudge = publicFn({ method: 'POST', description: 'حذف داور' }).validator(z.object({ id: z.string() })).handler(async ({ data }) => {
    const context = { user: await requireUser() };
  await requireAdmin(context.user);
  const used = await zite.scores.findOne({ filters: { judge: data.id } });
  if (used) throw new ZiteError('CONFLICT', 'این داور امتیاز ثبت کرده و قابل حذف نیست');
  const { records } = await zite.assignments.findAll({ filters: { judge: data.id }, limit: 500 });
  for (const a of records) await zite.assignments.delete({ id: a.id });
  await zite.judges.delete({ id: data.id });
});

export const autoAssign = publicFn({ method: 'POST', description: 'تخصیص خودکار متعادل داوران با رعایت تضاد منافع' }).handler(async () => {
  const context = { user: await requireUser() };
  await requireAdmin(context.user);
  const all = await loadAll();
  if (!all.settings.started) throw new ZiteError('BAD_REQUEST', 'ابتدا رقابت را شروع کنید');
  if (all.scores.length) throw new ZiteError('CONFLICT', 'داوری شروع شده؛ تخصیص مجدد ممکن نیست');
  for (const a of all.assigns) await zite.assignments.delete({ id: a.id });
  const cnt = new Map(all.judges.map(j => [j.id, 0]));
  const recs: { judge: string; team: string; label: string }[] = [];
  for (const t of all.teams.filter(x => x.status === 'approved')) {
    const pick = all.judges.filter(j => !many(j.conflictTeams).includes(t.id))
      .sort((a, b) => cnt.get(a.id)! - cnt.get(b.id)!).slice(0, all.settings.judgesPerTeam ?? 3);
    pick.forEach(j => { cnt.set(j.id, cnt.get(j.id)! + 1); recs.push({ judge: j.id, team: t.id, label: `${j.name} → ${t.name}` }); });
  }
  for (let i = 0; i < recs.length; i += 100) await zite.assignments.bulkCreate({ records: recs.slice(i, i + 100) });
  await log(`تخصیص خودکار ${recs.length} مورد`, context.user.email);
});

export const saveCriteriaWeights = publicFn({ method: 'POST', description: 'ذخیره امتیاز هر سنجه TRL و MRL' })
  .validator(z.object({ TRL: z.record(z.string(), z.number().min(0).max(100)), MRL: z.record(z.string(), z.number().min(0).max(100)) }))
  .handler(async ({ data }) => {
    const user = await requireUser();
    await requireAdmin(user);
    const all = await loadAll();
    await zite.settings.update({ id: all.settings.id, record: { criteriaWeights: JSON.stringify(data) } });
    await log('تغییر امتیاز سنجه‌ها', user.email);
    return { ok: true };
  });

export const saveSettings = publicFn({ method: 'POST', description: 'ذخیره تنظیمات موتور داوری' })
  .validator(z.object({
    judgesPerTeam: z.number().int().min(1).max(10).optional(), aggregation: z.enum(['mean', 'trim', 'median']).optional(),
    weightTrl: z.number().min(0).optional(), weightMrl: z.number().min(0).optional(), weightSelf: z.number().min(0).max(100).optional(),
    threshold: z.number().min(0).optional(), finalists: z.number().int().min(1).max(64).optional(), capacity: z.number().int().min(1).max(500).optional(),
    published: z.boolean().optional(), locked: z.boolean().optional(), projector: z.boolean().optional(), currentTeamId: z.string().optional(),
  }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    await requireAdmin(context.user);
    const all = await loadAll();
    await zite.settings.update({ id: all.settings.id, record: data });
    await log(`تغییر تنظیمات: ${Object.keys(data).join('، ')}`, context.user.email);
  });

export const buildSchedule = publicFn({ method: 'POST', description: 'ساخت برنامه ارائه حضوری فینالیست‌ها' })
  .validator(z.object({ minutes: z.number().int().min(5).max(60) }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    await requireAdmin(context.user);
    const [all, phases, old] = await Promise.all([loadAll(), getPhases(), zite.scheduleSlots.findAll({ limit: 200 })]);
    const finals = computeResults(all).ranked.slice(0, all.settings.finalists ?? 8).reverse();
    if (!finals.length) throw new ZiteError('BAD_REQUEST', 'هنوز رتبه‌بندی‌ای وجود ندارد');
    const evt = phases.find(p => p.key === 'evt');
    const start = evt?.start ? +new Date(evt.start) : Date.now();
    for (const s of old.records) await zite.scheduleSlots.delete({ id: s.id });
    await zite.scheduleSlots.bulkCreate({ records: finals.map((f, i) => ({ team: f.id, order: i + 1, slotTime: new Date(start + i * data.minutes * 60000).toISOString() })) });
    await log('ساخت برنامه ارائه', context.user.email);
  });

export const addAdmin = publicFn({ method: 'POST', description: 'افزودن ادمین جدید با شماره موبایل' }).validator(z.object({ mobile: z.string().max(20) })).handler(async ({ data }) => {
    const context = { user: await requireUser() };
  await requireAdmin(context.user);
  const mobile = normMobile(data.mobile);
  await zite.admins.bulkCreate({ records: [{ email: mobile, mobile }], matchOn: ['mobile'] });
  await log(`افزودن ادمین ${mobile}`, context.user.email);
});

export const removeAdmin = publicFn({ method: 'POST', description: 'حذف ادمین' }).validator(z.object({ id: z.string() })).handler(async ({ data }) => {
    const context = { user: await requireUser() };
  await requireAdmin(context.user);
  const a = await zite.admins.findOne({ id: data.id });
  if (a?.mobile && a.mobile === context.user.mobile) throw new ZiteError('BAD_REQUEST', 'نمی‌توانید خودتان را حذف کنید');
  await zite.admins.delete({ id: data.id });
});
