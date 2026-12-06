import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ClipboardList, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Checkbox } from '@project/components/ui/checkbox';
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

function Dashboard() {
  const { data: t } = useSuspenseQuery(myTeamQuery);
  if (!t) return <div className="container mx-auto max-w-xl px-4 py-16"><Empty icon={<ClipboardList />} title="هنوز تیمی ثبت نکرده‌اید" desc="برای شرکت در رقابت ابتدا پیش‌ثبت‌نام کنید."><Button asChild className="grad-bg font-bold"><Link to="/register">پیش‌ثبت‌نام</Link></Button></Empty></div>;
  const dT = levelOf('TRL', t.trlChecks) > 0 && !!t.trlEvidence, dM = levelOf('MRL', t.mrlChecks) > 0 && !!t.mrlEvidence;
  const steps: [string, boolean][] = [['معرفی ایده', !!t.description], ['لینک MVP', !!t.mvpLink], ['خودارزیابی TRL', dT], ['خودارزیابی MRL', dM], ['رضایت انتشار', t.consent]];
  const n = steps.filter(s => s[1]).length;
  return (
    <div className="container mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="glass p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={t.name} size={60} />
          <div className="flex-1">
            <h1 className="text-2xl font-black">{t.name}</h1>
            <div className="mt-1 flex flex-wrap gap-2"><span className="chip bg-primary/10 text-primary">{t.domain}</span><StatusChip status={t.status} /><span className="chip bg-white/10" dir="ltr">{trackCode(t.trackingNumber)}</span></div>
          </div>
          <div className="w-full sm:w-52"><div className="mb-1 text-sm text-muted-foreground">تکمیل پرونده: {fa(n, 0)} از ۵</div><Bar value={n * 20} /></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">{steps.map(([l, ok]) => <span key={l} className={`chip ${ok ? 'bg-[hsl(var(--success)/.15)] text-[hsl(var(--success))]' : 'bg-[hsl(var(--warning)/.12)] text-[hsl(var(--warning))]'}`}>{ok ? '✓' : '○'} {l}</span>)}</div>
      </div>
      <div className={`glass p-5 ${dT && dM ? '' : 'border-[hsl(var(--warning)/.4)]'}`}>
        <b>{dT && dM ? '✅ هر دو خودارزیابی تکمیل شده است' : '📋 گام بعدی: خودارزیابی TRL و MRL'}</b>
        <p className="mt-1 text-sm leading-7 text-muted-foreground">برای ورود به فهرست انتخاب، سنجه‌های محقق‌شده را تیک بزنید و شاهد قابل راستی‌آزمایی بنویسید. TRL و MRL مستقل‌اند.</p>
      </div>
      <InfoCard t={t} />
      <SelfCard t={t} metric="TRL" />
      <SelfCard t={t} metric="MRL" />
      <ResultCard t={t} />
    </div>
  );
}

function InfoCard({ t }: { t: Team }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ name: t.name, mvpLink: t.mvpLink, description: t.description, consent: t.consent });
  const m = useMutation({ mutationFn: () => saveTeamInfo({ data: f }), onSuccess: () => { toast.success('ذخیره شد'); return qc.invalidateQueries({ queryKey: ['teams'] }); }, onError: e => toast.error(e.message) });
  const dis = !t.editable;
  return (
    <div className="glass space-y-4 p-6">
      <h2 className="flex items-center gap-2 text-lg font-black">اطلاعات تیم و MVP {dis && <Lock className="h-4 w-4 text-muted-foreground" />}<span className="mr-auto text-xs font-normal text-muted-foreground">نسخه {fa(t.version, 0)}</span></h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="mb-1 block text-sm">نام تیم</label><Input disabled={dis} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="mb-1 block text-sm">لینک MVP</label><Input disabled={dis} dir="ltr" className="text-left" placeholder="https://" value={f.mvpLink} onChange={e => setF({ ...f, mvpLink: e.target.value })} /></div>
      </div>
      <div><label className="mb-1 block text-sm">معرفی ایده</label><Textarea disabled={dis} rows={3} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
      <label className="flex items-center gap-2 text-sm"><Checkbox disabled={dis} checked={f.consent} onCheckedChange={v => setF({ ...f, consent: !!v })} />رضایت انتشار عمومی اطلاعات تیم در گالری</label>
      <Button disabled={dis || m.isPending} onClick={() => m.mutate()} className="grad-bg font-bold">{m.isPending && <Loader2 className="h-4 w-4 animate-spin" />}ذخیره</Button>
    </div>
  );
}

function SelfCard({ t, metric }: { t: Team; metric: Metric }) {
  const qc = useQueryClient();
  const [checks, setChecks] = useState(metric === 'TRL' ? t.trlChecks : t.mrlChecks);
  const [ev, setEv] = useState(metric === 'TRL' ? t.trlEvidence : t.mrlEvidence);
  const done = levelOf(metric, metric === 'TRL' ? t.trlChecks : t.mrlChecks) > 0;
  const m = useMutation({
    mutationFn: () => saveSelfAssessment({ data: { metric, checks, evidence: ev } }),
    onSuccess: () => { toast.success(`خودارزیابی ${metric} ذخیره شد`); return qc.invalidateQueries({ queryKey: ['teams'] }); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="glass space-y-4 p-6">
      <h2 className="flex flex-wrap items-center gap-2 text-lg font-black">خودارزیابی {metric} — {METRIC_NAMES[metric]}
        <span className={`chip ${done ? 'bg-[hsl(var(--success)/.15)] text-[hsl(var(--success))]' : 'bg-[hsl(var(--warning)/.12)] text-[hsl(var(--warning))]'}`}>{done ? 'تکمیل شده' : 'تکمیل نشده'}</span>
        {!t.editable && <span className="chip bg-destructive/15 text-destructive">قفل شده</span>}</h2>
      <CriteriaMatrix metric={metric} checks={checks} onChange={setChecks} disabled={!t.editable} />
      <div><label className="mb-1 block text-sm">شاهد و توضیح {metric} (الزامی)</label><Textarea disabled={!t.editable} rows={3} value={ev} onChange={e => setEv(e.target.value)} placeholder="لینک گزارش، مخزن کد، قرارداد، داشبورد..." /></div>
      <Button disabled={!t.editable || m.isPending} onClick={() => { if (levelOf(metric, checks) < 1) return toast.error('حداقل همه سنجه‌های سطح ۱ را تأیید کنید'); if (ev.trim().length < 5) return toast.error('شاهد الزامی است'); m.mutate(); }} className="grad-bg font-bold">
        {m.isPending && <Loader2 className="h-4 w-4 animate-spin" />}ذخیره {metric}</Button>
    </div>
  );
}

function ResultCard({ t }: { t: Team }) {
  if (!t.published || !t.result) return <div className="glass p-6"><h2 className="text-lg font-black">نتیجه و بازخورد</h2><p className="mt-2 text-sm text-muted-foreground">پس از انتشار نتایج توسط برگزارکننده، امتیاز و بازخورد داوران اینجا نمایش داده می‌شود.</p></div>;
  const r = t.result;
  return (
    <div className="glass space-y-4 p-6">
      <h2 className="text-lg font-black">نتیجه و بازخورد</h2>
      {(['TRL', 'MRL'] as const).map(k => {
        const v = k === 'TRL' ? r.trl : r.mrl;
        return (
          <div key={k}>
            <div className="mb-1 flex justify-between text-sm"><b>{k}</b><span>{v == null ? 'ثبت نشده' : `${fa(v)}٪ · سطح میانگین ${fa(k === 'TRL' ? r.trlLevel : r.mrlLevel)}`}</span></div>
            <Bar value={v ?? 0} />
            {r.feedback.filter(f => f.metric === k).map((f, i) => <p key={i} className="mt-2 rounded-lg bg-white/[0.03] p-2 text-sm text-muted-foreground">• {f.text}</p>)}
          </div>
        );
      })}
      {r.final != null && <div className="text-lg">امتیاز نهایی: <b className="text-primary">{fa(r.final)}</b></div>}
    </div>
  );
}
