import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowRight, ExternalLink, Eye, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { judgeTeamQuery } from '../../../lib/queries';
import { judgeIndependent, judgeSave } from '../../../lib/judge.functions';
import { METRIC_NAMES, RULES, fa, levelOf, pctOf, type Metric } from '../../../lib/levels';
import { weightsQuery } from '../../../lib/queries';
import { CriteriaMatrix } from '../../../components/CriteriaMatrix';
import { Empty } from '../../../components/bits';

export const Route = createFileRoute('/_app/judge/$teamId')({
  loader: async ({ context, params }) => { const d = await context.queryClient.ensureQueryData(judgeTeamQuery(params.teamId)); if (!d) throw notFound(); },
  component: JudgeTeam,
  errorComponent: ({ error }) => <div className="container mx-auto max-w-xl px-4 py-16"><Empty icon={<Eye />} title="دسترسی ممکن نیست" desc={(error as Error).message} /></div>,
});

function JudgeTeam() {
  const { teamId } = Route.useParams();
  const { data: t } = useSuspenseQuery(judgeTeamQuery(teamId));
  const [tab, setTab] = useState<Metric>('TRL');
  if (!t) return null;
  const st = (m: Metric) => t[m].submitted ? 'ثبت‌شده' : t[m].seen ? 'پیش‌نویس' : 'شروع‌نشده';
  return (
    <div className="container mx-auto max-w-4xl space-y-5 px-4 py-10">
      <Link to="/judge" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" />بازگشت به تیم‌ها</Link>
      <div className="glass p-6">
        <h1 className="text-2xl font-black">{t.name} <span className="chip bg-primary/10 align-middle text-primary">{t.domain}</span></h1>
        <p className="mt-2 leading-7 text-muted-foreground">{t.description}</p>
        {t.mvpLink && <a href={t.mvpLink} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm text-accent hover:underline">مشاهده MVP<ExternalLink className="h-3.5 w-3.5" /></a>}
        <div className="mt-4 flex gap-2">{(['TRL', 'MRL'] as const).map(m => <Button key={m} variant={tab === m ? 'default' : 'outline'} onClick={() => setTab(m)} className={tab === m ? 'grad-bg' : 'border-border'}>{m} · {st(m)}</Button>)}</div>
      </div>
      <details className="glass p-4 text-sm"><summary className="cursor-pointer font-bold">یادآوری قواعد امتیازدهی</summary><div className="mt-2 space-y-1 text-muted-foreground">{RULES.map(r => <div key={r}>• {r}</div>)}</div></details>
      <MetricPanel key={tab} teamId={t.id} metric={tab} v={t[tab]} locked={t.locked} />
    </div>
  );
}

type V = { checks: string[]; evidence: string; feedback: string; seen: boolean; submitted: boolean; changed: boolean; self: { checks: string[]; evidence: string } | null };

function MetricPanel({ teamId, metric, v, locked }: { teamId: string; metric: Metric; v: V; locked: boolean }) {
  const qc = useQueryClient();
  const cw = useQuery(weightsQuery).data?.weights;
  const [checks, setChecks] = useState(v.checks);
  const [ev, setEv] = useState(v.evidence);
  const [fb, setFb] = useState(v.feedback);
  const refresh = () => qc.invalidateQueries({ queryKey: ['scores'] });
  const ind = useMutation({ mutationFn: () => judgeIndependent({ data: { teamId, metric, checks, evidence: ev } }), onSuccess: refresh, onError: e => toast.error(e.message) });
  const save = useMutation({
    mutationFn: (final: boolean) => judgeSave({ data: { teamId, metric, checks, evidence: ev, feedback: fb, final } }),
    onSuccess: (_, final) => { toast.success(final ? `امتیاز ${metric} ثبت شد` : 'پیش‌نویس ذخیره شد'); return refresh(); },
    onError: e => toast.error(e.message),
  });
  const step = v.submitted ? 3 : v.seen ? 2 : 1;
  const ro = locked && v.submitted;
  return (
    <>
      <div className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm">
        {['ارزیابی مستقل', 'مشاهده خودارزیابی', 'بازخورد و ثبت'].map((l, i) => (
          <div key={l} className={`rounded-xl p-2.5 ${i + 1 === step ? 'grad-bg font-bold text-primary-foreground' : i + 1 < step ? 'bg-[hsl(var(--success)/.12)] text-[hsl(var(--success))]' : 'bg-muted text-muted-foreground'}`}>{i + 1 < step ? '✓ ' : `${fa(i + 1, 0)}. `}{l}</div>
        ))}
      </div>
      <div className="glass space-y-4 p-6">
        <h2 className="text-lg font-black">ارزیابی مستقل {metric} — {METRIC_NAMES[metric]}</h2>
        <CriteriaMatrix metric={metric} checks={checks} onChange={setChecks} disabled={ro} />
        <div><label className="mb-1 block text-sm">شاهد و استدلال (الزامی)</label><Textarea rows={3} value={ev} disabled={ro} onChange={e => setEv(e.target.value)} /></div>
        {!v.seen ? (
          <>
            <Button disabled={ind.isPending} className="grad-bg font-bold" onClick={() => ev.trim().length < 3 ? toast.error('شاهد الزامی است') : ind.mutate()}>{ind.isPending && <Loader2 className="h-4 w-4 animate-spin" />}<Eye className="h-4 w-4" />ثبت ارزیابی مستقل و نمایش خودارزیابی</Button>
            <p className="text-sm text-muted-foreground">خودارزیابی تیم تا ثبت ارزیابی مستقل شما پنهان است.</p>
          </>
        ) : (
          <>
            {v.self && (
              <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
                <h3 className="font-bold text-accent">خودارزیابی تیم — {metric}</h3>
                <div className="mt-1 text-sm">سطح حاصل: <b>{fa(levelOf(metric, v.self.checks), 0)}</b> · امتیاز: {fa(pctOf(metric, v.self.checks, cw))}٪ · رأی شما: {fa(pctOf(metric, checks, cw))}٪</div>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{v.self.evidence || '—'}</p>
                {v.changed && <span className="chip mt-2 bg-[hsl(var(--warning)/.12)] text-[hsl(var(--warning))]">امتیاز پس از دیدن خودارزیابی تغییر کرده</span>}
              </div>
            )}
            <div><label className="mb-1 block text-sm">نقاط قوت، ضعف و گام بعدی</label><Textarea rows={3} value={fb} disabled={ro} onChange={e => setFb(e.target.value)} /></div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={ro || save.isPending} className="grad-bg font-bold" onClick={() => save.mutate(true)}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}ثبت نهایی {metric}</Button>
              <Button disabled={ro || save.isPending} variant="outline" className="border-border" onClick={() => save.mutate(false)}>ذخیره پیش‌نویس</Button>
              {ro && <span className="self-center text-sm text-destructive">امتیازها قفل شده‌اند</span>}
            </div>
          </>
        )}
      </div>
    </>
  );
}
