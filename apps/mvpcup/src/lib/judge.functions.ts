import { requireUser } from './auth.server';
import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getSettings, log, one, requireJudge } from './core.server';
import { parseChecks } from './levels';

export const getJudgeHome = publicFn({ method: 'GET', description: 'تیم‌های تخصیص‌یافته به داور' }).handler(async () => {
  const context = { user: await requireUser() };
  const judgeId = await requireJudge(context.user);
  const [judge, assigns, scores, settings] = await Promise.all([
    zite.judges.findOne({ id: judgeId }),
    zite.assignments.findAll({ filters: { judge: judgeId }, limit: 500 }),
    zite.scores.findAll({ filters: { judge: judgeId }, limit: 500 }),
    getSettings(),
  ]);
  const ids = assigns.records.map(a => one(a.team));
  const teams = ids.length ? (await zite.teams.findAll({ limit: 2000 })).records.filter(t => ids.includes(t.id)) : [];
  const st = (tid: string, m: string) => {
    const s = scores.records.find(x => one(x.team) === tid && x.metric === m);
    return s?.submitted ? 'done' : s ? 'draft' : 'new';
  };
  return {
    name: judge?.name ?? '', current: settings.currentTeamId ?? null,
    teams: teams.map(t => ({ id: t.id, name: t.name ?? '', domain: t.domain ?? '', description: t.description ?? '', trl: st(t.id, 'TRL'), mrl: st(t.id, 'MRL') })),
  };
});

async function assertAssigned(judgeId: string, teamId: string) {
  const a = await zite.assignments.findOne({ filters: { judge: judgeId, team: teamId } });
  if (!a) throw new ZiteError('NOT_FOUND', 'این تیم به شما تخصیص نیافته است');
}

export const getJudgeTeam = publicFn({ method: 'GET', description: 'پرونده یک تیم برای امتیازدهی داور' })
  .validator(z.object({ teamId: z.string() }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    const judgeId = await requireJudge(context.user);
    await assertAssigned(judgeId, data.teamId);
    const [t, scores, settings] = await Promise.all([
      zite.teams.findOne({ id: data.teamId }),
      zite.scores.findAll({ filters: { judge: judgeId, team: data.teamId }, limit: 10 }),
      getSettings(),
    ]);
    if (!t) return null;
    const view = (m: 'TRL' | 'MRL') => {
      const s = scores.records.find(x => x.metric === m);
      const seen = !!s?.seenSelf;
      return {
        checks: parseChecks(s?.checks), evidence: s?.evidence ?? '', feedback: s?.feedback ?? '', seen, submitted: !!s?.submitted,
        changed: !!s && s.checks !== s.originalChecks,
        self: seen ? { checks: parseChecks(m === 'TRL' ? t.selfTrlChecks : t.selfMrlChecks), evidence: (m === 'TRL' ? t.selfTrlEvidence : t.selfMrlEvidence) ?? '' } : null,
      };
    };
    return { id: t.id, name: t.name ?? '', domain: t.domain ?? '', description: t.description ?? '', mvpLink: t.mvpLink ?? '', locked: !!settings.locked, TRL: view('TRL'), MRL: view('MRL') };
  });

const body = z.object({ teamId: z.string(), metric: z.enum(['TRL', 'MRL']), checks: z.array(z.string().max(10)).max(100), evidence: z.string().trim().min(3).max(3000) });

export const judgeIndependent = publicFn({ method: 'POST', description: 'ثبت ارزیابی مستقل داور و نمایش خودارزیابی تیم' })
  .validator(body)
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    const judgeId = await requireJudge(context.user);
    await assertAssigned(judgeId, data.teamId);
    const existing = await zite.scores.findOne({ filters: { judge: judgeId, team: data.teamId, metric: data.metric } });
    if (existing?.seenSelf) return;
    const json = JSON.stringify(data.checks);
    const rec = { checks: json, originalChecks: json, evidence: data.evidence, seenSelf: true };
    if (existing) await zite.scores.update({ id: existing.id, record: rec });
    else await zite.scores.create({ record: { ...rec, judge: judgeId, team: data.teamId, metric: data.metric, label: `${data.metric}` } });
  });

export const judgeSave = publicFn({ method: 'POST', description: 'ذخیره پیش‌نویس یا ثبت نهایی امتیاز داور' })
  .validator(body.extend({ feedback: z.string().max(3000), final: z.boolean() }))
  .handler(async ({ data }) => {
    const context = { user: await requireUser() };
    const judgeId = await requireJudge(context.user);
    const [s, settings] = await Promise.all([
      zite.scores.findOne({ filters: { judge: judgeId, team: data.teamId, metric: data.metric } }),
      getSettings(),
    ]);
    if (!s?.seenSelf) throw new ZiteError('BAD_REQUEST', 'ابتدا ارزیابی مستقل را ثبت کنید');
    if (settings.locked && s.submitted) throw new ZiteError('FORBIDDEN', 'امتیازها قفل شده‌اند');
    await zite.scores.update({ id: s.id, record: { checks: JSON.stringify(data.checks), evidence: data.evidence, feedback: data.feedback, submitted: s.submitted || data.final } });
    if (data.final) await log(`ثبت نهایی ${data.metric} توسط داور`, context.user.email);
  });
