import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Check, ClipboardList, Copy, ExternalLink, FileText, FlaskConical, Loader2, Lock, Store, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Checkbox } from '@project/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { cn } from '@project/components/lib/utils';
import { myTeamQuery } from '../../lib/queries';
import { getMyTeam, saveSelfAssessment, saveTeamInfo } from '../../lib/team.functions';
import { METRIC_NAMES, fa, levelOf, trackCode, type Metric } from '../../lib/levels';
import { Avatar, Bar, Empty, StatusChip } from '../../components/bits';
import { CriteriaMatrix } from '../../components/CriteriaMatrix';

export const Route = createFileRoute('/_app/dashboard')({
  head: () => ({ meta: [{ title: 'پنل تیم | MVPCup' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myTeamQuery),
  component: Dashboard,
});

type Team = NonNullable<Awaited<ReturnType<typeof getMyTeam>>>;

const STATUS_HELP: Record<string, string> = {
  pending: 'پرونده شما در صف بررسی است. تا زمان انتخاب، خودارزیابی را کامل کنید.',
  approved: 'تبریک! تیم شما در فهرست رقابت قرار گرفت.',
  waitlist: 'تیم شما در فهرست ذخیره است و در صورت خالی شدن ظرفیت انتخاب می‌شود.',
  rejected: 'متأسفانه تیم شما در این دوره انتخاب نشد. از شرکت شما سپاسگزاریم.',
};

function Dashboard() {
  const { data: t } = useSuspenseQuery(myTeamQuery);
  if (!t) return (
    <div className="container mx-auto max-w-xl px-4 py-16">
      <Empty icon={<ClipboardList />} title="هنوز تیمی ثبت نکرده‌اید" desc="برای شرکت در رقابت ابتدا پیش‌ثبت‌نام کنید.">
        <Button asChild className="grad-bg"><Link to="/register">پیش‌ثبت‌نام</Link></Button>
      </Empty>
    </div>
  );
  return <DashboardBody t={t} />;
}

function DashboardBody({ t }: { t: Team }) {
  const dT = levelOf('TRL', t.trlChecks) > 0 && !!t.trlEvidence, dM = levelOf('MRL', t.mrlChecks) > 0 && !!t.mrlEvidence;
  const steps: [string, boolean, string][] = [['معرفی ایده', !!t.description, 'info'], ['لینک MVP', !!t.mvpLink, 'info'], ['خودارزیابی TRL', dT, 'TRL'], ['خودارزیابی MRL', dM, 'MRL'], ['رضایت انتشار', t.consent, 'info']];
  const n = steps.filter(s => s[1]).length;
  const nextStep = steps.find(s => !s[1]);
  const [tab, setTab] = useState(t.published && t.result ? 'result' : nextStep?.[2] ?? 'info');

  return (
    <div className="container mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-10">
      <Header t={t} n={n} />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-4">
          <div className="glass p-5">
            <div className="mb-3 flex items-baseline justify-between"><b>تکمیل پرونده</b><span className="text-sm tabular-nums text-muted-foreground">{fa(n, 0)} از ۵</span></div>
            <Bar value={n * 20} />
            <ol className="mt-4 space-y-1">
              {steps.map(([l, ok, target]) => (
                <li key={l}><button type="button" onClick={() => setTab(target)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-right text-sm transition hover:bg-muted">
                  <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2', ok ? 'border-[hsl(var(--success))] bg-[hsl(var(--success))] text-white' : 'border-border')}>{ok && <Check className="h-3.5 w-3.5" />}</span>
                  <span className={ok ? 'text-muted-foreground line-through decoration-1' : 'font-medium'}>{l}</span>
                </button></li>
              ))}
            </ol>
          </div>
          {nextStep && t.editable && (
            <div className="rounded-2xl border border-primary/25 bg-secondary p-5">
              <div className="text-xs font-bold text-primary">گام بعدی</div>
              <div className="mt-1 font-bold">{nextStep[0]}</div>
              <Button size="sm" className="mt-3 w-full" onClick={() => setTab(nextStep[2])}>انجام بده</Button>
            </div>
          )}
        </aside>
        <Tabs value={tab} onValueChange={setTab} dir="rtl" className="min-w-0">
          <TabsList className="mb-4 flex h-auto w-full justify-start gap-1 overflow-x-auto border border-border bg-card p-1 [scrollbar-width:none]">
            <TabsTrigger value="info" className="shrink-0 gap-1.5 px-3 py-2"><FileText className="h-4 w-4" />پرونده</TabsTrigger>
            <TabsTrigger value="TRL" className="shrink-0 gap-1.5 px-3 py-2"><FlaskConical className="h-4 w-4" />TRL</TabsTrigger>
            <TabsTrigger value="MRL" className="shrink-0 gap-1.5 px-3 py-2"><Store className="h-4 w-4" />MRL</TabsTrigger>
            <TabsTrigger value="result" className="shrink-0 gap-1.5 px-3 py-2"><Trophy className="h-4 w-4" />نتیجه</TabsTrigger>
          </TabsList>
          <TabsContent value="info"><InfoCard t={t} /></TabsContent>
          <TabsContent value="TRL"><SelfCard t={t} metric="TRL" /></TabsContent>
          <TabsContent value="MRL"><SelfCard t={t} metric="MRL" /></TabsContent>
          <TabsContent value="result"><ResultCard t={t} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Header({ t, n }: { t: Team; n: number }) {
  const code = trackCode(t.trackingNumber);
  return (
    <div className="glass overflow-hidden">
      <div className="h-20 bg-gradient-to-l from-primary/90 to-[hsl(180_70%_32%)] sm:h-24" />
      <div className="-mt-10 flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:px-7">
        <div className="rounded-2xl ring-4 ring-card"><Avatar name={t.name} size={76} /></div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-black">{t.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="chip bg-secondary text-secondary-foreground">{t.domain}</span>
            <StatusChip status={t.status} />
            <button type="button" onClick={() => { navigator.clipboard.writeText(code); toast.success('کد پیگیری کپی شد'); }} className="chip gap-1.5 bg-muted font-mono hover:bg-border" dir="ltr"><Copy className="h-3 w-3" />{code}</button>
          </div>
        </div>
        <div className="text-sm text-muted-foreground sm:text-left">{n === 5 ? 'پرونده کامل است ✓' : `${fa(5 - n, 0)} مورد باقی‌مانده`}</div>
      </div>
      <div className="border-t border-border bg-muted/40 px-5 py-3 text-sm leading-7 text-muted-foreground sm:px-7">{STATUS_HELP[t.status] ?? ''}{!t.editable && <span className="mr-2 inline-flex items-center gap-1 font-semibold text-foreground"><Lock className="h-3.5 w-3.5" />ویرایش پرونده بسته شده است.</span>}</div>
    </div>
  );
}

function Panel({ title, desc, badge, children }: { title: string; desc?: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <section className="glass p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center gap-2"><h2 className="text-lg font-black">{title}</h2>{badge}</div>
      {desc && <p className="-mt-3 mb-5 text-sm leading-7 text-muted-foreground">{desc}</p>}
      {children}
    </section>
  );
}

function InfoCard({ t }: { t: Team }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ name: t.name, mvpLink: t.mvpLink, description: t.description, consent: t.consent });
  const dirty = f.name !== t.name || f.mvpLink !== t.mvpLink || f.description !== t.description || f.consent !== t.consent;
  const m = useMutation({ mutationFn: () => saveTeamInfo({ data: f }), onSuccess: () => { toast.success('اطلاعات تیم ذخیره شد'); return qc.invalidateQueries({ queryKey: ['teams'] }); }, onError: e => toast.error(e.message) });
  const dis = !t.editable;
  return (
    <Panel title="اطلاعات تیم و MVP" badge={<span className="chip mr-auto bg-muted text-muted-foreground">نسخه {fa(t.version, 0)}</span>}>
      <div className="grid gap-5 md:grid-cols-2">
        <div><label htmlFor="d-name" className="field-label">نام تیم</label><Input id="d-name" disabled={dis} className="h-11" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
        <div><label htmlFor="d-mvp" className="field-label">لینک MVP</label>
          <div className="flex gap-2"><Input id="d-mvp" disabled={dis} dir="ltr" inputMode="url" className="h-11 text-left" placeholder="https://" value={f.mvpLink} onChange={e => setF({ ...f, mvpLink: e.target.value })} />
            {t.mvpLink && <Button asChild variant="outline" size="icon" className="h-11 w-11 shrink-0"><a href={t.mvpLink} target="_blank" rel="noreferrer" aria-label="باز کردن MVP"><ExternalLink className="h-4 w-4" /></a></Button>}</div></div>
        <div className="md:col-span-2"><label htmlFor="d-desc" className="field-label">معرفی ایده</label><Textarea id="d-desc" disabled={dis} rows={5} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 text-sm leading-7 md:col-span-2"><Checkbox className="mt-1" disabled={dis} checked={f.consent} onCheckedChange={v => setF({ ...f, consent: !!v })} />رضایت دارم نام، حوزه و معرفی تیم در گالری عمومی سایت نمایش داده شود.</label>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        {dirty && <span className="text-xs text-muted-foreground">تغییرات ذخیره نشده</span>}
        <Button disabled={dis || !dirty || m.isPending} onClick={() => m.mutate()} className="grad-bg min-w-32">{m.isPending && <Loader2 className="h-4 w-4 animate-spin" />}ذخیره تغییرات</Button>
      </div>
    </Panel>
  );
}

function SelfCard({ t, metric }: { t: Team; metric: Metric }) {
  const qc = useQueryClient();
  const saved = metric === 'TRL' ? t.trlChecks : t.mrlChecks;
  const [checks, setChecks] = useState(saved);
  const [ev, setEv] = useState(metric === 'TRL' ? t.trlEvidence : t.mrlEvidence);
  const done = levelOf(metric, saved) > 0;
  const level = levelOf(metric, checks);
  const m = useMutation({
    mutationFn: () => saveSelfAssessment({ data: { metric, checks, evidence: ev } }),
    onSuccess: () => { toast.success(`خودارزیابی ${metric} ذخیره شد`); return qc.invalidateQueries({ queryKey: ['teams'] }); },
    onError: e => toast.error(e.message),
  });
  const submit = () => {
    if (level < 1) return toast.error('حداقل همه سنجه‌های سطح ۱ را تأیید کنید');
    if (ev.trim().length < 5) return toast.error('شاهد و توضیح الزامی است');
    m.mutate();
  };
  return (
    <Panel title={`خودارزیابی ${metric} — ${METRIC_NAMES[metric]}`}
      desc="سنجه‌هایی را که واقعاً محقق کرده‌اید تیک بزنید. سطح شما بالاترین سطحی است که همه سنجه‌های آن و سطوح پایین‌تر تأیید شده باشد."
      badge={<span className={cn('chip', done ? 'bg-[hsl(var(--success)/.12)] text-[hsl(var(--success))]' : 'bg-[hsl(var(--warning)/.12)] text-[hsl(var(--warning))]')}>{done ? 'ثبت شده' : 'ثبت نشده'}</span>}>
      <div className="mb-5 flex items-center gap-4 rounded-xl bg-secondary p-4">
        <div className="grid h-14 w-14 place-items-center rounded-xl bg-primary text-2xl font-black text-primary-foreground">{fa(level, 0)}</div>
        <div><div className="text-xs text-muted-foreground">سطح فعلی بر اساس انتخاب‌ها</div><div className="font-bold">{metric} سطح {fa(level, 0)}</div></div>
      </div>
      <CriteriaMatrix metric={metric} checks={checks} onChange={setChecks} disabled={!t.editable} />
      <div className="mt-5"><label htmlFor={`ev-${metric}`} className="field-label">شاهد و توضیح {metric} <span className="text-destructive">*</span></label>
        <Textarea id={`ev-${metric}`} disabled={!t.editable} rows={4} value={ev} onChange={e => setEv(e.target.value)} placeholder="لینک گزارش آزمون، مخزن کد، قرارداد، داشبورد کاربران…" /></div>
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 -mx-5 mt-6 border-t border-border bg-card/95 px-5 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 lg:bottom-0">
        <Button disabled={!t.editable || m.isPending} onClick={submit} className="grad-bg h-11 w-full sm:w-auto sm:min-w-40">{m.isPending && <Loader2 className="h-4 w-4 animate-spin" />}ذخیره خودارزیابی {metric}</Button>
      </div>
    </Panel>
  );
}

function ResultCard({ t }: { t: Team }) {
  if (!t.published || !t.result) return (
    <Panel title="نتیجه و بازخورد"><Empty icon={<Trophy />} title="نتایج هنوز منتشر نشده" desc="پس از انتشار نتایج توسط برگزارکننده، امتیاز و بازخورد داوران اینجا نمایش داده می‌شود." /></Panel>
  );
  const r = t.result;
  return (
    <Panel title="نتیجه و بازخورد">
      {r.final != null && <div className="mb-6 rounded-2xl bg-secondary p-5 text-center"><div className="text-sm text-muted-foreground">امتیاز نهایی</div><div className="text-4xl font-black text-primary">{fa(r.final)}</div></div>}
      <div className="grid gap-5 md:grid-cols-2">
        {(['TRL', 'MRL'] as const).map(k => {
          const v = k === 'TRL' ? r.trl : r.mrl;
          const fb = r.feedback.filter(f => f.metric === k);
          return (
            <div key={k} className="rounded-xl border border-border p-4">
              <div className="mb-2 flex justify-between text-sm"><b>{k}</b><span className="tabular-nums">{v == null ? 'ثبت نشده' : `${fa(v)}٪ · سطح ${fa(k === 'TRL' ? r.trlLevel : r.mrlLevel)}`}</span></div>
              <Bar value={v ?? 0} />
              <div className="mt-4 space-y-2">{fb.length ? fb.map((f, i) => <p key={i} className="rounded-lg bg-muted/60 p-3 text-sm leading-7">{f.text}</p>) : <p className="text-sm text-muted-foreground">بازخوردی ثبت نشده است.</p>}</div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
