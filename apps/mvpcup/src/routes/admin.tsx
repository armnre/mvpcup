import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { KeyRound, CalendarDays, RefreshCw, ExternalLink, LogOut } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { adminLogin, signOut } from '../lib/auth.functions';
import { LogoMark } from '../components/Logo';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ListChecks, ShieldCheck, LayoutDashboard, CalendarClock, Users, Scale, Settings2, BarChart3, Mic2, ScrollText } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { adminQuery, meQuery } from '../lib/queries';
import { PageHeader } from '../components/bits';
import { CriteriaWeightsPanel } from '../components/admin/CriteriaWeightsPanel';
import { Overview, PhasesPanel, TeamsPanel, JudgesPanel, SettingsPanel, RankingPanel, EventPanel, LogPanel } from '../components/admin/panels';

export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ title: 'مدیریت | MVPCup' }] }),
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me.admin) await context.queryClient.ensureQueryData(adminQuery);
  },
  ssr: false,
  component: Admin,
});

function Admin() {
  const { data: me } = useSuspenseQuery(meQuery);
  if (!me.admin) return <AdminLogin />;
  return <AdminBody />;
}

const TABS = [
  ['overview', 'نمای کلی', LayoutDashboard, Overview], ['phases', 'زمان‌بندی', CalendarClock, PhasesPanel], ['teams', 'تیم‌ها', Users, TeamsPanel],
  ['judges', 'داوران', Scale, JudgesPanel], ['settings', 'موتور داوری', Settings2, SettingsPanel], ['weights', 'امتیاز سنجه‌ها', ListChecks, CriteriaWeightsPanel], ['ranking', 'رتبه‌بندی', BarChart3, RankingPanel],
  ['event', 'روز رویداد', Mic2, EventPanel], ['log', 'لاگ', ScrollText, LogPanel],
] as const;

function AdminBody() {
  const { data } = useSuspenseQuery(adminQuery);
  return (
    <div className="container mx-auto px-4 py-6 sm:py-10">
      <PageHeader eyebrow="پنل مدیریت" title="مرکز کنترل رقابت" desc="از پیش‌ثبت‌نام تا اعلام نتایج روی سن، همه‌چیز از اینجا مدیریت می‌شود."><AdminToolbar /></PageHeader>
      <Tabs defaultValue="overview" dir="rtl">
        <div className="sticky top-16 z-30 -mx-4 mb-6 bg-background/85 px-4 py-2 backdrop-blur-xl sm:static sm:mx-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto border border-border bg-card p-1 [scrollbar-width:none] sm:flex-wrap">
            {TABS.map(([v, l, I]) => <TabsTrigger key={v} value={v} className="shrink-0 gap-1.5 px-3 py-2"><I className="h-4 w-4" />{l}</TabsTrigger>)}
          </TabsList>
        </div>
        {TABS.map(([v, , , C]) => <TabsContent key={v} value={v}><C d={data} /></TabsContent>)}
      </Tabs>
    </div>
  );
}

function AdminToolbar() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const out = useMutation({ mutationFn: () => signOut(), onSuccess: () => qc.resetQueries(), onError: e => toast.error(e.message) });
  const today = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Tehran' }).format(new Date());
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="chip bg-muted text-xs"><CalendarDays className="h-3.5 w-3.5" />{today}</span>
      <Button variant="outline" size="sm" className="border-border" disabled={busy} onClick={async () => { setBusy(true); await qc.invalidateQueries(); setBusy(false); toast.success('داده‌ها به‌روز شد'); }}><RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />به‌روزرسانی</Button>
      <Button variant="outline" size="sm" className="border-border" asChild><Link to="/"><ExternalLink className="h-4 w-4" />مشاهده سایت</Link></Button>
      <Button variant="ghost" size="sm" className="text-destructive" disabled={out.isPending} onClick={() => out.mutate()}><LogOut className="h-4 w-4" />خروج</Button>
    </div>
  );
}

function AdminLogin() {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const qc = useQueryClient();
  const login = useMutation({
    mutationFn: () => adminLogin({ data: { username: u, password: p } }),
    onSuccess: async () => { toast.success('خوش آمدید'); await qc.resetQueries(); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="relative grid min-h-[calc(100vh-4rem)] place-items-center overflow-hidden px-4 py-16">
      <div className="absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/25 blur-3xl" />
      <form className="glass relative w-full max-w-md space-y-5 p-8" onSubmit={e => { e.preventDefault(); if (u && p) login.mutate(); }}>
        <div className="flex flex-col items-center gap-3 text-center">
          <LogoMark size={60} />
          <h1 className="font-display text-3xl">پنل مدیریت MVPCup</h1>
          <p className="text-sm text-muted-foreground">ورود ویژه ادمین‌های رقابت</p>
        </div>
        <div className="space-y-2"><Label htmlFor="u">نام کاربری</Label><Input id="u" dir="ltr" autoComplete="username" value={u} onChange={e => setU(e.target.value)} className="h-12" /></div>
        <div className="space-y-2"><Label htmlFor="p">رمز عبور</Label><Input id="p" dir="ltr" type="password" autoComplete="current-password" value={p} onChange={e => setP(e.target.value)} className="h-12" /></div>
        <Button type="submit" disabled={!u || !p || login.isPending} className="grad-bg h-12 w-full text-base font-bold"><KeyRound className="h-4 w-4" />{login.isPending ? 'در حال بررسی…' : 'ورود به پنل'}</Button>
      </form>
    </div>
  );
}
