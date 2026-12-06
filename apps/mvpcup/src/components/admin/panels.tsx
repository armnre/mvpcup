import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, ExternalLink, Pause, Play, Search, SkipBack, SkipForward, Trash2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Switch } from '@project/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@project/components/ui/alert-dialog';
import { addAdmin, autoAssign, buildSchedule, deleteJudge, fillCapacity, removeAdmin, saveJudge, savePhase, saveSettings, setTeamStatus, startCompetition } from '../../lib/admin.functions';
import type { getAdminData } from '../../lib/admin.functions';
import { fa, faDate, phaseStatus, trackCode } from '../../lib/levels';
import { Bar, PhaseChip, StatusChip } from '../bits';
import { TimerCard } from './TimerCard';

export type D = Awaited<ReturnType<typeof getAdminData>>;

function useAct<T>(fn: (v: T) => Promise<unknown>, ok?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => { if (ok) toast.success(ok); return qc.invalidateQueries(); }, onError: e => toast.error(e.message) });
}
const Card = ({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) => (
  <div className="glass p-5 md:p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black">{title}</h2>{action}</div>{children}</div>
);
const Kpi = ({ n, l }: { n: string; l: string }) => <div className="rounded-xl bg-muted/60 p-4 text-center"><div className="text-2xl font-black text-primary">{n}</div><div className="text-xs text-muted-foreground">{l}</div></div>;

export function Overview({ d }: { d: D }) {
  const ap = d.teams.filter(t => t.status === 'approved').length, tot = d.assigns.length * 2, done = d.scores.filter(s => s.submitted).length;
  const items: [boolean, string][] = [
    [ap === d.settings.capacity, `ظرفیت: ${fa(ap, 0)} از ${fa(d.settings.capacity, 0)} تیم تأیید شده`],
    [d.settings.started, 'رقابت رسماً شروع شده (فهرست تیم‌ها قفل است)'],
    [d.judges.length >= d.settings.judgesPerTeam, `داوران کافی: ${fa(d.judges.length, 0)} نفر`],
    [d.assigns.length > 0, `تخصیص داوران: ${fa(d.assigns.length, 0)} مورد`],
    [tot > 0 && done >= tot, `امتیازهای ثبت‌شده: ${fa(done, 0)} از ${fa(tot, 0)}`],
    [d.slots.length > 0, 'برنامه ارائه حضوری ساخته شده'],
    [d.settings.published, 'نتایج منتشر شده'],
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <Card title="چک‌لیست برگزاری">
        <div className="space-y-3">{items.map(([ok, l]) => <div key={l} className="flex items-center gap-3"><span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${ok ? 'bg-[hsl(var(--success))] text-background' : 'bg-muted'}`}>{ok ? '✓' : ''}</span><span className={ok ? '' : 'text-muted-foreground'}>{l}</span></div>)}</div>
      </Card>
      <Card title="آمار لحظه‌ای">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Kpi n={fa(d.teams.length, 0)} l="پیش‌ثبت‌نام" /><Kpi n={fa(ap, 0)} l="تأیید شده" /><Kpi n={fa(d.teams.filter(t => t.hasSelf).length, 0)} l="خودارزیابی کامل" />
          <Kpi n={fa(d.judges.length, 0)} l="داور" /><Kpi n={`${fa(tot ? (done / tot) * 100 : 0, 0)}٪`} l="پیشرفت داوری" /><Kpi n={fa(d.ranked.filter(r => r.flag).length, 0)} l="نیازمند بازبینی" />
        </div>
      </Card>
    </div>
  );
}

const toLocal = (iso: string | null) => iso ? new Date(+new Date(iso) + 3.5 * 36e5).toISOString().slice(0, 16) : '';
const fromLocal = (v: string) => new Date(+new Date(v + 'Z') - 3.5 * 36e5).toISOString();

function PhaseRow({ p }: { p: D['phases'][number] }) {
  const [s, setS] = useState(toLocal(p.start)), [e, setE] = useState(toLocal(p.end)), [m, setM] = useState<'auto' | 'open' | 'closed'>((p.manualStatus as 'open') ?? 'auto');
  const save = useAct(() => savePhase({ data: { id: p.id, start: fromLocal(s), end: fromLocal(e), manualStatus: m } }), 'ذخیره شد');
  return (
    <div className="rounded-xl border border-white/[0.07] p-4">
      <div className="mb-3 flex items-center gap-2 font-bold">{p.name}<PhaseChip s={phaseStatus(p)} />{p.manualStatus && <span className="chip bg-white/10">دستی</span>}</div>
      <div className="grid gap-3 md:grid-cols-4">
        <div><label className="text-xs text-muted-foreground">شروع (وقت تهران)</label><Input type="datetime-local" value={s} onChange={x => setS(x.target.value)} /><div className="mt-1 text-xs text-muted-foreground">{faDate(p.start)}</div></div>
        <div><label className="text-xs text-muted-foreground">پایان (وقت تهران)</label><Input type="datetime-local" value={e} onChange={x => setE(x.target.value)} /><div className="mt-1 text-xs text-muted-foreground">{faDate(p.end)}</div></div>
        <div><label className="text-xs text-muted-foreground">وضعیت</label>
          <Select value={m} onValueChange={v => setM(v as 'auto')}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="auto">خودکار بر اساس زمان</SelectItem><SelectItem value="open">باز (دستی)</SelectItem><SelectItem value="closed">بسته (دستی)</SelectItem></SelectContent></Select></div>
        <div className="flex items-end gap-2"><Button className="grad-bg flex-1" disabled={save.isPending} onClick={() => save.mutate(undefined)}>ذخیره</Button><Button variant="outline" className="border-white/15" onClick={() => setE(toLocal(new Date(+new Date(fromLocal(e)) + 864e5).toISOString()))}>+۱ روز</Button></div>
      </div>
    </div>
  );
}
export const PhasesPanel = ({ d }: { d: D }) => <Card title="مدیریت زمان‌بندی (تقویم شمسی، وقت تهران)"><div className="space-y-3">{d.phases.map(p => <PhaseRow key={p.id} p={p} />)}</div></Card>;

export function TeamsPanel({ d }: { d: D }) {
  const [q, setQ] = useState(''), [f, setF] = useState('all');
  const status = useAct((v: { id: string; status: 'approved' | 'waitlist' | 'rejected' }) => setTeamStatus({ data: v }));
  const fill = useAct(() => fillCapacity(), 'ظرفیت تکمیل شد');
  const start = useAct(() => startCompetition(), 'رقابت شروع شد 🚀');
  const c = (k: string) => d.teams.filter(t => t.status === k).length, ap = c('approved');
  const list = d.teams.filter(t => (f === 'all' || t.status === f) && (t.name + t.leaderName + trackCode(t.trackingNumber)).includes(q));
  return (
    <div className="space-y-5">
      <Card title={`انتخاب ${fa(d.settings.capacity, 0)} تیم و شروع رقابت`}>
        <div className="mb-2 text-sm">تأییدشده <b>{fa(ap, 0)}</b> از {fa(d.settings.capacity, 0)} · در انتظار {fa(c('pending'), 0)} · لیست انتظار {fa(c('waitlist'), 0)} · رد {fa(c('rejected'), 0)}</div>
        <Bar value={(ap / d.settings.capacity) * 100} className="h-3" />
        <div className="mt-4 flex flex-wrap gap-2">
          {d.settings.started ? <span className="chip bg-[hsl(var(--success)/.15)] text-[hsl(var(--success))]">رقابت شروع شده؛ فهرست قفل است</span> : <>
            <Button variant="outline" className="border-white/15" disabled={fill.isPending} onClick={() => fill.mutate(undefined)}><Wand2 className="h-4 w-4" />تکمیل خودکار به ترتیب ثبت</Button>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button className="grad-bg font-bold" disabled={ap !== d.settings.capacity}>نهایی‌سازی و شروع رقابت</Button></AlertDialogTrigger>
              <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>شروع رسمی رقابت؟</AlertDialogTitle><AlertDialogDescription>فهرست تیم‌ها قفل می‌شود و تیم‌های در انتظار به لیست انتظار منتقل می‌شوند. این کار برگشت‌پذیر نیست.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>انصراف</AlertDialogCancel><AlertDialogAction onClick={() => start.mutate(undefined)}>شروع کن</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
            </AlertDialog>
          </>}
        </div>
      </Card>
      <Card title="فهرست تیم‌ها" action={<div className="flex gap-2"><div className="relative"><Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="w-52 pr-8" placeholder="جستجو..." value={q} onChange={e => setQ(e.target.value)} /></div>
        <Select value={f} onValueChange={setF}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه</SelectItem><SelectItem value="pending">در انتظار</SelectItem><SelectItem value="approved">تأیید</SelectItem><SelectItem value="waitlist">لیست انتظار</SelectItem><SelectItem value="rejected">رد</SelectItem></SelectContent></Select></div>}>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="text-muted-foreground"><th className="p-2 text-right">کد</th><th className="p-2 text-right">تیم</th><th className="p-2 text-right">سرپرست / تماس</th><th className="p-2 text-right">خودارزیابی</th><th className="p-2 text-right">وضعیت</th><th /></tr></thead>
          <tbody>{list.map(t => (
            <tr key={t.id} className="border-t border-white/5 hover:bg-white/[0.02]">
              <td className="p-2" dir="ltr">{trackCode(t.trackingNumber)}</td>
              <td className="p-2"><b>{t.name}</b><div className="text-xs text-muted-foreground">{t.domain}</div></td>
              <td className="p-2">{t.leaderName}<div className="text-xs text-muted-foreground" dir="ltr">{t.mobile}</div></td>
              <td className="p-2">{t.hasSelf ? <span className="text-[hsl(var(--success))]">✓ کامل</span> : <span className="text-[hsl(var(--warning))]">ناقص</span>}</td>
              <td className="p-2"><StatusChip status={t.status} /></td>
              <td className="whitespace-nowrap p-2">{!d.settings.started && <div className="flex gap-1">
                <Button size="sm" variant="outline" className="h-7 border-white/15" onClick={() => status.mutate({ id: t.id, status: 'approved' })}>تأیید</Button>
                <Button size="sm" variant="outline" className="h-7 border-white/15" onClick={() => status.mutate({ id: t.id, status: 'waitlist' })}>انتظار</Button>
                <Button size="sm" variant="outline" className="h-7 border-white/15 text-destructive" onClick={() => status.mutate({ id: t.id, status: 'rejected' })}>رد</Button></div>}</td>
            </tr>))}</tbody>
        </table>{!list.length && <p className="p-6 text-center text-muted-foreground">تیمی یافت نشد.</p>}</div>
      </Card>
    </div>
  );
}

function JudgeForm({ d, j, onDone }: { d: D; j?: D['judges'][number]; onDone: () => void }) {
  const [f, setF] = useState({ name: j?.name ?? '', mobile: j?.mobile ?? '', expertise: j?.expertise ?? '', conflicts: j?.conflicts ?? [] });
  const [cq, setCq] = useState('');
  const save = useAct(() => saveJudge({ data: { id: j?.id, ...f } }), 'داور ذخیره شد');
  return (
    <div className="space-y-3 rounded-xl border border-primary/30 p-4">
      <div className="grid gap-3 md:grid-cols-3"><Input placeholder="نام داور" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /><Input placeholder="موبایل (برای ورود)" dir="ltr" inputMode="tel" value={f.mobile} onChange={e => setF({ ...f, mobile: e.target.value })} /><Input placeholder="تخصص" value={f.expertise} onChange={e => setF({ ...f, expertise: e.target.value })} /></div>
      <div className="text-sm font-semibold">تضاد منافع با تیم‌ها ({fa(f.conflicts.length, 0)})</div>
      <Input placeholder="جستجوی تیم..." value={cq} onChange={e => setCq(e.target.value)} />
      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">{d.teams.filter(t => t.name.includes(cq)).map(t => {
        const on = f.conflicts.includes(t.id);
        return <button key={t.id} type="button" onClick={() => setF({ ...f, conflicts: on ? f.conflicts.filter(x => x !== t.id) : [...f.conflicts, t.id] })} className={`chip border px-2.5 py-1 ${on ? 'border-destructive bg-destructive/15 text-destructive' : 'border-white/10'}`}>{t.name}</button>;
      })}</div>
      <div className="flex gap-2"><Button className="grad-bg" disabled={save.isPending} onClick={() => save.mutate(undefined, { onSuccess: onDone })}>ذخیره</Button><Button variant="ghost" onClick={onDone}>انصراف</Button></div>
    </div>
  );
}

export function JudgesPanel({ d }: { d: D }) {
  const [edit, setEdit] = useState<string | null>(null);
  const del = useAct((id: string) => deleteJudge({ data: { id } }), 'حذف شد');
  const assign = useAct(() => autoAssign(), 'تخصیص انجام شد');
  const name = (id: string) => d.teams.find(t => t.id === id)?.name ?? '';
  return (
    <Card title="داوران و تضاد منافع" action={<div className="flex gap-2"><Button variant="outline" className="border-white/15" onClick={() => setEdit('new')}>+ داور جدید</Button><Button className="grad-bg" disabled={assign.isPending} onClick={() => assign.mutate(undefined)}><Wand2 className="h-4 w-4" />تخصیص خودکار متعادل</Button></div>}>
      <p className="mb-4 text-sm text-muted-foreground">داور با همان ایمیلی که اینجا ثبت می‌کنید وارد سایت می‌شود و پنل داوری برایش باز است. تخصیص فعلی: {fa(d.assigns.length, 0)} مورد (هر تیم {fa(d.settings.judgesPerTeam, 0)} داور).</p>
      {edit === 'new' && <div className="mb-4"><JudgeForm d={d} onDone={() => setEdit(null)} /></div>}
      <div className="space-y-2">{d.judges.map(j => edit === j.id ? <JudgeForm key={j.id} d={d} j={j} onDone={() => setEdit(null)} /> : (
        <div key={j.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.07] p-3">
          <div className="min-w-[160px] flex-1"><b>{j.name}</b><div className="text-xs text-muted-foreground" dir="ltr">{j.mobile}</div></div>
          <span className="text-sm text-muted-foreground">{j.expertise}</span>
          <span className="text-sm">تخصیص: {fa(d.assigns.filter(a => a.judge === j.id).length, 0)} · ثبت: {fa(d.scores.filter(s => s.judge === j.id && s.submitted).length, 0)}</span>
          <span className="text-xs text-destructive">{j.conflicts.map(name).join('، ')}</span>
          <Button size="sm" variant="outline" className="border-white/15" onClick={() => setEdit(j.id)}>ویرایش</Button>
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del.mutate(j.id)}><Trash2 className="h-4 w-4" /></Button>
        </div>))}
        {!d.judges.length && <p className="text-center text-muted-foreground">هنوز داوری ثبت نشده است.</p>}</div>
    </Card>
  );
}

export function SettingsPanel({ d }: { d: D }) {
  const s = d.settings;
  const [f, setF] = useState({ judgesPerTeam: s.judgesPerTeam, aggregation: s.aggregation as 'mean', weightTrl: s.weightTrl, weightMrl: s.weightMrl, weightSelf: s.weightSelf, threshold: s.threshold, finalists: s.finalists, capacity: s.capacity });
  const save = useAct((v: Parameters<typeof saveSettings>[0]['data']) => saveSettings({ data: v }), 'ذخیره شد');
  const [email, setEmail] = useState('');
  const add = useAct(() => addAdmin({ data: { mobile: email } }), 'ادمین اضافه شد');
  const rm = useAct((id: string) => removeAdmin({ data: { id } }));
  const num = (k: keyof typeof f, l: string) => <div><label className="text-xs text-muted-foreground">{l}</label><Input type="number" value={f[k] as number} onChange={e => setF({ ...f, [k]: Number(e.target.value) })} /></div>;
  return (
    <div className="space-y-5">
      <Card title="موتور داوری">
        <div className="grid gap-3 md:grid-cols-4">
          {num('judgesPerTeam', 'تعداد داور هر تیم')}
          <div><label className="text-xs text-muted-foreground">مدل تجمیع</label><Select value={f.aggregation} onValueChange={v => setF({ ...f, aggregation: v as 'mean' })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="mean">میانگین ساده</SelectItem><SelectItem value="trim">بدون بیشترین و کمترین</SelectItem><SelectItem value="median">میانه</SelectItem></SelectContent></Select></div>
          {num('weightTrl', 'وزن TRL')}{num('weightMrl', 'وزن MRL')}{num('weightSelf', 'وزن خودارزیابی (٪)')}{num('threshold', 'آستانه اختلاف بازبینی')}{num('finalists', 'تعداد فینالیست')}{num('capacity', 'ظرفیت تیم‌ها')}
        </div>
        <p className="mt-3 text-xs leading-6 text-muted-foreground">امتیاز هر معیار = درصد سنجه‌های تأییدشده. نهایی معیار = داوران × (۱ − وزن خود) + خودارزیابی × وزن خود. امتیاز نهایی = میانگین وزنی TRL و MRL.</p>
        <Button className="grad-bg mt-4" disabled={save.isPending} onClick={() => save.mutate(f)}>ذخیره تنظیمات</Button>
      </Card>
      <Card title="کنترل‌ها">
        <div className="space-y-3">
          <label className="flex items-center justify-between rounded-xl bg-muted/50 p-3"><span>قفل امتیازها (داوران نمی‌توانند امتیاز ثبت‌شده را تغییر دهند)</span><Switch checked={s.locked} onCheckedChange={v => save.mutate({ locked: v })} /></label>
          <label className="flex items-center justify-between rounded-xl bg-muted/50 p-3"><span>انتشار عمومی نتایج</span><Switch checked={s.published} onCheckedChange={v => save.mutate({ published: v })} /></label>
        </div>
      </Card>
      <Card title="ادمین‌ها">
        <div className="mb-3 flex gap-2"><Input dir="ltr" placeholder="09121234567" inputMode="tel" value={email} onChange={e => setEmail(e.target.value)} /><Button onClick={() => add.mutate(undefined, { onSuccess: () => setEmail('') })}>افزودن</Button></div>
        {d.admins.map(a => <div key={a.id} className="flex items-center justify-between border-t border-white/5 py-2 text-sm" dir="ltr"><span>{a.mobile}</span><Button size="icon" variant="ghost" className="text-destructive" onClick={() => rm.mutate(a.id)}><Trash2 className="h-4 w-4" /></Button></div>)}
      </Card>
    </div>
  );
}

export function RankingPanel({ d }: { d: D }) {
  const fin = d.settings.finalists;
  const publish = useAct((v: boolean) => saveSettings({ data: { published: v } }), 'به‌روزرسانی شد');
  const csv = () => {
    const rows = [['رتبه', 'تیم', 'TRL داوران', 'MRL داوران', 'TRL خود', 'MRL خود', 'نهایی', 'بازبینی'], ...d.ranked.map((r, i) => [i + 1, r.name, r.TRL.avg?.toFixed(1), r.MRL.avg?.toFixed(1), r.TRL.self.toFixed(1), r.MRL.self.toFixed(1), r.final?.toFixed(1), r.flag ? 'بله' : ''])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'mvpcup-ranking.csv' }).click();
  };
  const tot = d.assigns.length;
  return (
    <div className="space-y-5">
      <Card title="پیشرفت داوری" action={<div className="flex gap-2"><Button variant="outline" className="border-white/15" onClick={csv}><Download className="h-4 w-4" />خروجی CSV</Button><Button className={d.settings.published ? '' : 'grad-bg'} variant={d.settings.published ? 'destructive' : 'default'} onClick={() => publish.mutate(!d.settings.published)}>{d.settings.published ? 'پنهان‌سازی نتایج' : 'انتشار نتایج'}</Button></div>}>
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi n={`${fa(d.scores.filter(s => s.submitted && s.metric === 'TRL').length, 0)}/${fa(tot, 0)}`} l="TRL ثبت‌شده" /><Kpi n={`${fa(d.scores.filter(s => s.submitted && s.metric === 'MRL').length, 0)}/${fa(tot, 0)}`} l="MRL ثبت‌شده" />
          <Kpi n={fa(d.ranked.length, 0)} l="تیم رتبه‌بندی‌شده" /><Kpi n={fa(d.ranked.filter(r => r.flag).length, 0)} l="نیازمند بازبینی" />
        </div>
        {d.judges.map(j => { const a = d.assigns.filter(x => x.judge === j.id).length; if (!a) return null; const n = d.scores.filter(s => s.judge === j.id && s.submitted).length;
          return <div key={j.id} className="flex items-center gap-3 py-1 text-sm"><span className="w-32 truncate">{j.name}</span><Bar value={(n / (a * 2)) * 100} className="flex-1" /><b className="w-14 text-left">{fa(n, 0)}/{fa(a * 2, 0)}</b></div>; })}
      </Card>
      <Card title="رتبه‌بندی نهایی">
        {d.ranked.length ? d.ranked.map((r, i) => (
          <div key={r.id}>
            <div className="flex items-center gap-3 py-1.5">
              <span className={`grid h-7 w-7 place-items-center rounded-lg text-xs font-black ${i < fin ? 'grad-bg text-primary-foreground' : 'bg-muted'}`}>{fa(i + 1, 0)}</span>
              <span className="w-28 truncate text-sm font-bold">{r.name}</span><Bar value={r.final ?? 0} className="flex-1" />
              <span className="hidden w-44 text-xs text-muted-foreground md:block">TRL {fa(r.TRL.avg)}٪ (خود {fa(r.TRL.self)}) · MRL {fa(r.MRL.avg)}٪ (خود {fa(r.MRL.self)})</span>
              {r.flag && <span className="chip bg-[hsl(var(--warning)/.12)] text-[hsl(var(--warning))]">بازبینی</span>}
              <b className="w-12 text-left">{fa(r.final)}</b>
            </div>
            {i === fin - 1 && d.ranked.length > fin && <div className="my-2 flex items-center gap-2 text-xs text-muted-foreground"><span className="flex-1 border-t-2 border-dashed" />حد فینالیست<span className="flex-1 border-t-2 border-dashed" /></div>}
          </div>
        )) : <p className="text-center text-muted-foreground">هنوز تیمی هر دو معیار را از داوران دریافت نکرده است.</p>}
      </Card>
    </div>
  );
}

export function EventPanel({ d }: { d: D }) {
  const [min, setMin] = useState(20);
  const build = useAct(() => buildSchedule({ data: { minutes: min } }), 'برنامه ارائه ساخته شد');
  const set = useAct((v: Parameters<typeof saveSettings>[0]['data']) => saveSettings({ data: v }));
  const name = (id: string) => d.teams.find(t => t.id === id)?.name ?? '—';
  const idx = d.slots.findIndex(s => s.team === d.settings.currentTeamId);
  const go = (k: number) => { const s = d.slots[Math.max(0, Math.min(d.slots.length - 1, idx + k))]; if (s) set.mutate({ currentTeamId: s.team }); };
  const [tick, setTick] = useState(0);
  const timerKey = useMemo(() => `${d.settings.currentTeamId}-${tick}`, [d.settings.currentTeamId, tick]);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="برنامه ارائه حضوری" action={<div className="flex items-center gap-2"><Input type="number" className="w-20" value={min} onChange={e => setMin(Number(e.target.value))} /><span className="text-xs text-muted-foreground">دقیقه</span><Button className="grad-bg" disabled={build.isPending} onClick={() => build.mutate(undefined)}>ساخت از روی فینالیست‌ها</Button></div>}>
        {d.slots.length ? d.slots.map((s, i) => (
          <div key={s.id} className={`flex items-center gap-3 rounded-xl p-2.5 ${s.team === d.settings.currentTeamId ? 'bg-primary/10 ring-1 ring-primary/40' : ''}`}>
            <span className="w-5 text-muted-foreground">{fa(i + 1, 0)}</span><span className="flex-1 font-bold">{name(s.team)}</span><span className="text-xs text-muted-foreground">{faDate(s.at)}</span>
            <Button size="sm" variant="outline" className="border-white/15" onClick={() => set.mutate({ currentTeamId: s.team })}>{s.team === d.settings.currentTeamId ? 'روی سن' : 'تعیین'}</Button>
          </div>)) : <p className="text-sm text-muted-foreground">ابتدا رتبه‌بندی را کامل کنید و سپس برنامه را بسازید.</p>}
      </Card>
      <div className="space-y-5">
        <Card title="کنترل سن">
          <div className="mb-3 text-sm">تیم فعلی: <b className="text-primary">{name(d.settings.currentTeamId ?? '')}</b></div>
          <div className="flex flex-wrap gap-2"><Button variant="outline" className="border-white/15" onClick={() => go(-1)}><SkipForward className="h-4 w-4" />قبلی</Button><Button className="grad-bg" onClick={() => go(1)}>بعدی<SkipBack className="h-4 w-4" /></Button>
            <Button variant="ghost" onClick={() => setTick(t => t + 1)}>بازنشانی تایمر</Button></div>
          <TimerCard key={timerKey} icons={{ Play, Pause }} />
        </Card>
        <Card title="صفحه نمایش روی پروژکتور">
          <label className="flex items-center justify-between rounded-xl bg-muted/50 p-3"><span>نمایش نتایج فینالیست‌ها روی صفحه سن</span><Switch checked={d.settings.projector} onCheckedChange={v => set.mutate({ projector: v })} /></label>
          <Button asChild variant="outline" className="mt-3 border-white/15"><Link to="/stage" target="_blank"><ExternalLink className="h-4 w-4" />باز کردن صفحه سن (تمام‌صفحه)</Link></Button>
        </Card>
      </div>
    </div>
  );
}

export const LogPanel = ({ d }: { d: D }) => (
  <Card title="لاگ تغییرات">
    <div className="overflow-x-auto"><table className="w-full text-sm"><tbody>{d.logs.map(l => <tr key={l.id} className="border-t border-white/5"><td className="whitespace-nowrap p-2 text-muted-foreground">{faDate(l.at)}</td><td className="p-2" dir="ltr">{l.actor}</td><td className="p-2">{l.action}</td></tr>)}</tbody></table>
      {!d.logs.length && <p className="text-center text-muted-foreground">موردی ثبت نشده است.</p>}</div>
  </Card>
);
