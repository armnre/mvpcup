import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { z } from 'zod';
import { toast } from 'sonner';
import { Smartphone, ArrowRight, Sparkles, Gavel, Users, Trophy } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { requestOtp, verifyOtp } from '../lib/auth.functions';
import { LogoMark } from '../components/Logo';
import { meQuery } from '../lib/queries';
import { cn } from '@project/components/lib/utils';

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ redirect: z.string().optional() }),
  head: () => ({ meta: [{ title: 'ورود | MVPCup' }] }),
  ssr: false,
  component: Login,
});

const toFa = (s: string) => s.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);

function Login() {
  return (
    <div className="relative grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <SidePanel />
      <div className="grid place-items-center px-4 py-8 sm:py-12">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center gap-3 text-center lg:hidden"><LogoMark size={56} /></div>
          <h1 className="font-display text-3xl sm:text-4xl">ورود / ثبت‌نام</h1>
          <p className="mt-2 text-muted-foreground">فقط با شماره موبایل؛ بدون نیاز به رمز عبور.</p>
          <div className="glass mt-6 p-5 sm:p-7">
            <MobileFlow />
          </div>
          <p className="mt-6 text-center text-xs leading-6 text-muted-foreground">با ورود، <Link to="/guide" className="text-primary hover:underline">قوانین رقابت</Link> را می‌پذیرید.</p>
        </motion.div>
      </div>
    </div>
  );
}

function useDone() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const { redirect } = Route.useSearch();
  return async () => {
    await qc.resetQueries();
    const me = await qc.fetchQuery(meQuery);
    const fallback = me.admin ? '/admin' : me.judgeId ? '/judge' : me.teamId ? '/dashboard' : '/register';
    const to = redirect && redirect.startsWith('/') && !redirect.startsWith('//') && redirect !== '/login' ? redirect : fallback;
    nav({ to });
  };
}

function MobileFlow() {
  const [mobile, setMobile] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [info, setInfo] = useState<{ demoCode: string | null; isNew: boolean; mobile: string } | null>(null);
  const [left, setLeft] = useState(0);
  const send = useMutation({
    mutationFn: () => requestOtp({ data: { mobile } }),
    onSuccess: r => { setInfo(r); setStep('code'); setLeft(r.expiresIn); },
    onError: e => toast.error(e.message),
  });
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(t); }, [left]);

  if (step === 'phone') return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); send.mutate(); }}>
      <Label htmlFor="m">شماره موبایل</Label>
      <div className="relative">
        <Input id="m" dir="ltr" inputMode="tel" autoFocus autoComplete="tel" placeholder="0912 345 6789" value={mobile} onChange={e => setMobile(e.target.value)} className="h-14 pl-14 text-left text-lg tracking-widest" />
        <span className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg bg-muted px-2 py-1 text-xs font-bold text-muted-foreground" dir="ltr">IR</span>
      </div>
      <Button disabled={mobile.length < 10 || send.isPending} className="grad-bg h-12 w-full text-base font-bold">{send.isPending ? 'در حال ارسال…' : 'دریافت کد تأیید'}</Button>
    </form>
  );
  return <CodeStep info={info!} left={left} onBack={() => setStep('phone')} onResend={() => send.mutate()} resending={send.isPending} />;
}

function CodeStep({ info, left, onBack, onResend, resending }: { info: { demoCode: string | null; isNew: boolean; mobile: string }; left: number; onBack: () => void; onResend: () => void; resending: boolean }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const done = useDone();
  const verify = useMutation({ mutationFn: () => verifyOtp({ data: { mobile: info.mobile, code, fullName: name || undefined } }), onSuccess: () => { toast.success('خوش آمدید!'); return done(); }, onError: e => toast.error(e.message) });
  const ready = code.length === 5 && (!info.isNew || name.trim().length >= 3);
  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (ready) verify.mutate(); }}>
      <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" />ویرایش شماره <b dir="ltr" className="text-foreground">{toFa(info.mobile)}</b></button>
      {info.demoCode ? (
        <div className="flex items-center gap-3 rounded-xl border border-accent/30 bg-accent/10 p-3 text-sm">
          <Sparkles className="h-5 w-5 shrink-0 text-accent" />
          <span>حالت دمو — کد شما: <b className="font-mono text-lg tracking-[0.3em] text-accent" dir="ltr">{info.demoCode}</b></span>
        </div>
      ) : <p className="text-sm text-muted-foreground">کد ۵ رقمی به شماره شما پیامک شد.</p>}
      <OtpInput value={code} onChange={setCode} />
      {info.isNew && <div className="space-y-2"><Label htmlFor="n">نام و نام خانوادگی</Label><Input id="n" value={name} onChange={e => setName(e.target.value)} placeholder="مثلاً سارا محمدی" className="h-12" /></div>}
      <Button disabled={!ready || verify.isPending} className="grad-bg h-12 w-full text-base font-bold">{verify.isPending ? 'در حال بررسی…' : info.isNew ? 'ساخت حساب و ورود' : 'ورود'}</Button>
      <div className="text-center text-sm text-muted-foreground">
        {left > 0 ? <>ارسال مجدد تا <b className="tabular-nums text-foreground">{toFa(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`)}</b></> : <button type="button" disabled={resending} onClick={onResend} className="font-bold text-primary hover:underline">ارسال مجدد کد</button>}
      </div>
    </form>
  );
}

function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="relative" dir="ltr" onClick={() => ref.current?.focus()}>
      <input ref={ref} value={value} inputMode="numeric" autoComplete="one-time-code" maxLength={5} aria-label="کد تأیید"
        onChange={e => onChange(e.target.value.replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/\D/g, '').slice(0, 5))}
        className="absolute inset-0 opacity-0" />
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={cn('grid h-14 place-items-center rounded-xl border-2 bg-background/50 text-2xl font-black transition', i === value.length ? 'border-primary shadow-lg shadow-primary/20' : value[i] ? 'border-primary/40' : 'border-border')}>{value[i] ?? ''}</div>
        ))}
      </div>
    </div>
  );
}

function SidePanel() {
  const items = [[Users, 'تیم‌ها', 'پیش‌ثبت‌نام، پرونده MVP و خودارزیابی'], [Gavel, 'داوران', 'ارزیابی مستقل و ثبت بازخورد'], [Trophy, 'نتایج', 'رتبه‌بندی شفاف بر پایه TRL و MRL']] as const;
  return (
    <div className="relative hidden overflow-hidden border-l border-border bg-card lg:flex lg:flex-col lg:justify-center lg:p-14">
      <div className="grid-bg absolute inset-0" />
      <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary/25 blur-3xl" />
      <div className="absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
      <div className="relative">
        <LogoMark size={64} />
        <h2 className="mt-8 font-display text-5xl leading-tight">به <span className="grad-text" dir="ltr">MVPCup</span> خوش آمدید</h2>
        <p className="mt-4 max-w-md leading-8 text-muted-foreground">یک حساب برای همه نقش‌ها؛ با شماره موبایل وارد شوید و پنل مخصوص خودتان را ببینید.</p>
        <div className="mt-10 space-y-4">
          {items.map(([I, t, d]) => (
            <div key={t} className="flex items-center gap-4"><div className="grid h-12 w-12 place-items-center rounded-2xl border border-border bg-muted/60 text-primary"><I className="h-5 w-5" /></div><div><b>{t}</b><div className="text-sm text-muted-foreground">{d}</div></div></div>
          ))}
        </div>
      </div>
    </div>
  );
}
