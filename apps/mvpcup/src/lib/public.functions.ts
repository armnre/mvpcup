import { currentUser } from './auth.server';
import { z } from 'zod';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { parseWeights } from './levels';
import { computeResults, getPhases, getRoles, getSettings, loadAll, one } from './core.server';

export const getMe = publicFn({ method: 'GET', description: 'نقش‌های کاربر فعلی (تیم، داور، ادمین)' }).handler(async () => {
  const u = await currentUser();
  const r = await getRoles(u);
  return { signedIn: !!u, mobile: u?.mobile ?? null, name: u?.name ?? null, ...r };
});

export const getCriteriaWeights = publicFn({ method: 'GET', description: 'امتیاز هر سنجه TRL و MRL و وزن هر معیار' }).handler(async () => {
  const s = await getSettings();
  return { weights: parseWeights(s.criteriaWeights), weightTrl: s.weightTrl ?? 50, weightMrl: s.weightMrl ?? 50, weightSelf: s.weightSelf ?? 0 };
});

export const getHome = publicFn({ method: 'GET', description: 'آمار و زمان‌بندی صفحه اصلی' }).handler(async () => {
  const [phases, settings, teams, judges] = await Promise.all([
    getPhases(), getSettings(), zite.teams.findAll({ limit: 2000, fields: ['status'] }), zite.judges.findAll({ limit: 500, fields: ['name'] }),
  ]);
  return {
    phases: phases.map(p => ({ id: p.id, name: p.name ?? '', key: p.key ?? '', start: p.start ?? null, end: p.end ?? null, manualStatus: p.manualStatus ?? null })),
    approved: teams.records.filter(t => t.status === 'approved').length,
    registered: teams.records.length,
    judges: judges.records.length,
    capacity: settings.capacity ?? 32,
    finalists: settings.finalists ?? 8,
    started: !!settings.started,
    published: !!settings.published,
  };
});

export const getGallery = publicFn({ method: 'GET', description: 'تیم‌های تأییدشده با رضایت انتشار' }).handler(async () => {
  const { records } = await zite.teams.findAll({ filters: { status: 'approved', consent: true }, limit: 500 });
  return records.map(t => ({ id: t.id, name: t.name ?? '', domain: t.domain ?? '', description: t.description ?? '', mvpLink: t.mvpLink ?? '' }));
});

export const trackStatus = publicFn({ method: 'GET', description: 'پیگیری وضعیت پیش‌ثبت‌نام با کد پیگیری' })
  .validator(z.object({ code: z.string().max(20) }))
  .handler(async ({ data }) => {
    const digits = data.code.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '');
    const n = Number(digits) - 1000;
    if (!n || n < 1) return null;
    const t = await zite.teams.findOne({ filters: { trackingNumber: n } });
    return t ? { name: t.name ?? '', status: t.status ?? 'pending' } : null;
  });

export const getProgram = publicFn({ method: 'GET', description: 'برنامه ارائه حضوری فینالیست‌ها' }).handler(async () => {
  const [slots, teams, settings] = await Promise.all([
    zite.scheduleSlots.findAll({ sort: [{ field: 'order', direction: 'asc' }], limit: 100 }),
    zite.teams.findAll({ filters: { status: 'approved' }, limit: 500, fields: ['name', 'domain'] }),
    getSettings(),
  ]);
  const byId = new Map(teams.records.map(t => [t.id, t]));
  return {
    current: settings.currentTeamId ?? null,
    slots: slots.records.map(s => ({ id: s.id, teamId: one(s.team), name: byId.get(one(s.team))?.name ?? '—', domain: byId.get(one(s.team))?.domain ?? '', at: s.slotTime ?? null })),
  };
});

export const getPublicResults = publicFn({ method: 'GET', description: 'نتایج منتشرشده رقابت' }).handler(async () => {
  const all = await loadAll();
  if (!all.settings.published) return { published: false as const };
  const { ranked } = computeResults(all);
  return {
    published: true as const,
    finalists: all.settings.finalists ?? 8,
    ranked: ranked.map(r => ({ id: r.id, name: r.name, domain: r.domain, trl: r.TRL.avg ?? 0, mrl: r.MRL.avg ?? 0, final: r.final ?? 0 })),
  };
});

export const getStage = publicFn({ method: 'GET', description: 'وضعیت صفحه نمایش روی سن' }).handler(async () => {
  const all = await loadAll();
  const cur = all.teams.find(t => t.id === all.settings.currentTeamId);
  const finals = all.settings.projector ? computeResults(all).ranked.slice(0, all.settings.finalists ?? 8) : [];
  return {
    current: cur ? { name: cur.name ?? '', domain: cur.domain ?? '', description: cur.description ?? '' } : null,
    projector: !!all.settings.projector,
    finals: finals.map(r => ({ id: r.id, name: r.name, trl: r.TRL.avg ?? 0, mrl: r.MRL.avg ?? 0, final: r.final ?? 0 })),
  };
});
