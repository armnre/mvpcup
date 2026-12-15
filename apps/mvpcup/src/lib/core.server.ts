import { zite } from 'zitejs/db';
import { ZiteError } from 'zitejs/start';
import { levelOf, parseChecks, parseWeights, pctOf, type Metric } from './levels';

export const one = (v?: string | string[] | null) => (Array.isArray(v) ? v[0] : v) ?? '';
export const many = (v?: string | string[] | null) => [v ?? []].flat();

type U = { id: string; mobile: string; isAdminLogin: boolean } | null | undefined;

export async function getSettings() {
  const s = await zite.settings.findOne({ filters: { key: 'main' } });
  if (s) return s;
  return zite.settings.create({
    record: { key: 'main', judgesPerTeam: 3, aggregation: 'mean', weightTrl: 50, weightMrl: 50, weightSelf: 0, threshold: 20, finalists: 8, capacity: 32 },
  });
}

export async function getPhases() {
  const { records } = await zite.phases.findAll({ sort: [{ field: 'order', direction: 'asc' }], limit: 50 });
  return records;
}

export async function getRoles(user: U) {
  if (!user) return { admin: false, noAdmins: false, judgeId: null as string | null, teamId: null as string | null };
  const m = user.mobile;
  const [admins, judges, team] = await Promise.all([
    zite.admins.findAll({ limit: 500 }),
    zite.judges.findAll({ limit: 500 }),
    m ? zite.teams.findOne({ filters: { ownerMobile: m } }) : null,
  ]);
  return {
    admin: user.isAdminLogin || (!!m && admins.records.some(a => a.mobile === m)),
    noAdmins: false,
    judgeId: m ? judges.records.find(j => j.mobile === m)?.id ?? null : null,
    teamId: team?.id ?? null,
  };
}

export async function requireAdmin(user: U) {
  const r = await getRoles(user);
  if (!r.admin) throw new ZiteError('FORBIDDEN', 'فقط ادمین به این بخش دسترسی دارد');
  return r;
}

export async function requireJudge(user: U) {
  const r = await getRoles(user);
  if (!r.judgeId) throw new ZiteError('FORBIDDEN', 'حساب شما به‌عنوان داور ثبت نشده است');
  return r.judgeId;
}

export async function log(action: string, actor: string) {
  await zite.activityLog.create({ record: { action, actor } });
}

export async function loadAll() {
  const [teams, scores, judges, assigns, settings] = await Promise.all([
    zite.teams.findAll({ limit: 2000, sort: [{ field: 'trackingNumber', direction: 'asc' }] }),
    zite.scores.findAll({ limit: 2000 }),
    zite.judges.findAll({ limit: 500 }),
    zite.assignments.findAll({ limit: 2000 }),
    getSettings(),
  ]);
  return { teams: teams.records, scores: scores.records, judges: judges.records, assigns: assigns.records, settings };
}

type All = Awaited<ReturnType<typeof loadAll>>;

const agg = (xs: number[], mode?: string) => {
  if (!xs.length) return null;
  const x = [...xs].sort((a, b) => a - b);
  if (mode === 'median') { const h = x.length >> 1; return x.length % 2 ? x[h] : (x[h - 1] + x[h]) / 2; }
  if (mode === 'trim' && x.length >= 3) { const y = x.slice(1, -1); return y.reduce((a, b) => a + b) / y.length; }
  return x.reduce((a, b) => a + b) / x.length;
};

export type MetricResult = { n: number; avg: number | null; self: number; selfLevel: number; level: number; final: number | null; flag: boolean; spread: number };
export type TeamResult = { id: string; name: string; domain: string; trackingNumber: number; TRL: MetricResult; MRL: MetricResult; final: number | null; flag: boolean };

export function computeResults({ teams, scores, settings }: Pick<All, 'teams' | 'scores' | 'settings'>) {
  const w = (settings.weightSelf ?? 0) / 100, thr = settings.threshold ?? 20;
  const wT = settings.weightTrl ?? 50, wM = settings.weightMrl ?? 50, cw = parseWeights(settings.criteriaWeights);
  const rows: TeamResult[] = teams.filter(t => t.status === 'approved').map(t => {
    const metric = (m: Metric): MetricResult => {
      const selfChecks = parseChecks(m === 'TRL' ? t.selfTrlChecks : t.selfMrlChecks);
      const self = pctOf(m, selfChecks, cw);
      const done = scores.filter(s => one(s.team) === t.id && s.metric === m && s.submitted);
      const ps = done.map(s => pctOf(m, parseChecks(s.checks), cw));
      const avg = agg(ps, settings.aggregation);
      const spread = ps.length ? Math.max(...ps) - Math.min(...ps) : 0;
      const level = done.length ? done.reduce((a, s) => a + levelOf(m, parseChecks(s.checks)), 0) / done.length : 0;
      return { n: ps.length, avg, self, selfLevel: levelOf(m, selfChecks), level, spread,
        final: avg == null ? null : avg * (1 - w) + self * w,
        flag: avg != null && (Math.abs(avg - self) > thr || spread > thr) };
    };
    const T = metric('TRL'), M = metric('MRL');
    const final = T.final != null && M.final != null ? (T.final * wT + M.final * wM) / (wT + wM || 1) : null;
    return { id: t.id, name: t.name ?? '', domain: t.domain ?? '', trackingNumber: t.trackingNumber ?? 0, TRL: T, MRL: M, final, flag: T.flag || M.flag };
  });
  const ranked = rows.filter(r => r.final != null).sort((a, b) => (b.final! - a.final!) || (b.TRL.level - a.TRL.level));
  return { rows, ranked };
}
