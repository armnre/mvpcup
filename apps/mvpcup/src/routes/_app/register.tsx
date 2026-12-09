import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState, type ReactNode } from 'react';
import { CheckCircle2, Loader2, Users, UserRound, Lightbulb, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Checkbox } from '@project/components/ui/checkbox';
import { registerTeam } from '../../lib/team.functions';
import { homeQuery, meQuery } from '../../lib/queries';
import { DOMAINS, trackCode } from '../../lib/levels';
import { PageHeader } from '../../components/bits';

export const Route = createFileRoute('/_app/register')({
  head: () => ({ meta: [{ title: 'پیش‌ثبت‌نام | MVPCup' }] }),
  component: Register,
});

const toEn = (s: string) => s.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
const schema = z.object({
  name: z.string().trim().min(2, { error: 'نام تیم الزامی است' }),
  domain: z.string().min(1),
  leaderName: z.string().trim().min(2, { error: 'نام سرپرست الزامی است' }),
  mobile: z.string().transform(toEn).pipe(z.string().regex(/^09\d{9}$/, { error: 'موبایل معتبر نیست (مثل 09123456789)' })),
  members: z.string(),
  description: z.string().trim().min(10, { error: 'حداقل ۱۰ نویسه درباره ایده بنویسید' }),
  videoLink: z.union([z.literal(''), z.string().url({ error: 'لینک معتبر نیست' })]),
  consent: z.boolean().refine(v => v, { error: 'پذیرش قوانین الزامی است' }),
});
type F = z.input<typeof schema>;

function Register() {
  const { data: me } = useQuery(meQuery);
  const { data: home } = useQuery(homeQuery);
  const qc = useQueryClient();
  const nav = useNavigate();
  const [done, setDone] = useState<number | null>(null);
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<F>({
    resolver: zodResolver(schema), defaultValues: { domain: DOMAINS[0], members: '', videoLink: '', consent: false, mobile: me?.mobile ?? '' },
  });
  const m = useMutation({
    mutationFn: (d: z.output<typeof schema>) => registerTeam({ data: { ...d, consent: true } }),
    onSuccess: async r => { setDone(r.trackingNumber); await qc.invalidateQueries(); },
    onError: e => toast.error(e.message),
  });

  if (me?.teamId && !done) return (
    <div className="container mx-auto max-w-xl px-4 py-16"><div className="glass p-8 text-center"><p className="mb-4 text-lg font-bold">شما قبلاً تیم خود را ثبت کرده‌اید.</p><Button asChild><Link to="/dashboard">رفتن به پنل تیم</Link></Button></div></div>
  );
  if (done) return (
    <div className="container mx-auto max-w-xl px-4 py-16">
      <div className="glass p-8 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-[hsl(var(--success))]" />
        <h1 className="mt-4 text-2xl font-black">پیش‌ثبت‌نام انجام شد!</h1>
        <p className="mt-2 text-muted-foreground">کد پیگیری تیم شما:</p>
        <div className="grad-text my-3 text-4xl font-black" dir="ltr">{trackCode(done)}</div>
        <p className="text-sm text-muted-foreground">گام بعدی: در پنل تیم، خودارزیابی TRL و MRL را تکمیل کنید تا در فهرست انتخاب قرار بگیرید.</p>
        <Button className="grad-bg mt-6 font-bold" onClick={() => nav({ to: '/dashboard' })}>رفتن به پنل تیم</Button>
      </div>
    </div>
  );
  const err = (k: keyof F) => errors[k] && <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{String(errors[k]?.message)}</p>;
  const desc = watch('description') ?? '';
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <PageHeader eyebrow="گام ۱ از ۳" title="پیش‌ثبت‌نام تیم" desc="حدود ۳ دقیقه زمان می‌برد. پس از بررسی صلاحیت، تیم‌های برگزیده انتخاب و رقابت رسماً آغاز می‌شود." />
      {home?.started ? <div className="glass p-6 text-center text-muted-foreground">پیش‌ثبت‌نام بسته شده و رقابت شروع شده است.</div> : (
        <form noValidate onSubmit={handleSubmit(d => m.mutate(d as z.output<typeof schema>))} className="space-y-5">
          <Section icon={<Users className="h-4 w-4" />} title="اطلاعات تیم">
            <div className="sm:col-span-2"><label htmlFor="r-name" className="field-label">نام تیم *</label><Input id="r-name" {...register('name')} className="h-12" placeholder="مثلاً نوآوران آبان" aria-invalid={!!errors.name} />{err('name')}</div>
            <div className="sm:col-span-2"><span className="field-label">حوزه فعالیت</span>
              <div className="flex flex-wrap gap-2">{DOMAINS.map(d => <button type="button" key={d} aria-pressed={watch('domain') === d} onClick={() => setValue('domain', d)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${watch('domain') === d ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25' : 'border-border bg-background/40 text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}>{d}</button>)}</div></div>
          </Section>
          <Section icon={<UserRound className="h-4 w-4" />} title="سرپرست و اعضا">
            <div><label htmlFor="r-leader" className="field-label">نام سرپرست *</label><Input id="r-leader" {...register('leaderName')} className="h-12" autoComplete="name" aria-invalid={!!errors.leaderName} />{err('leaderName')}</div>
            <div><label htmlFor="r-mobile" className="field-label">موبایل سرپرست *</label><Input id="r-mobile" {...register('mobile')} dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09123456789" className="h-12 text-left tracking-wider" aria-invalid={!!errors.mobile} />{err('mobile')}</div>
            <div className="sm:col-span-2"><label htmlFor="r-members" className="field-label">اعضای تیم</label><Textarea id="r-members" rows={3} {...register('members')} placeholder={'هر نفر در یک خط — نام و نقش\nمثلاً: علی رضایی — توسعه‌دهنده'} /></div>
          </Section>
          <Section icon={<Lightbulb className="h-4 w-4" />} title="ایده و محصول">
            <div className="sm:col-span-2"><div className="flex items-baseline justify-between"><label htmlFor="r-desc" className="field-label">معرفی ایده و محصول اولیه *</label><span className="text-xs tabular-nums text-muted-foreground">{desc.length.toLocaleString('fa-IR')} نویسه</span></div><Textarea id="r-desc" rows={5} {...register('description')} placeholder="چه مسئله‌ای را برای چه کسانی حل می‌کنید و MVP شما الان در چه مرحله‌ای است؟" aria-invalid={!!errors.description} />{err('description')}</div>
            <div className="sm:col-span-2"><label htmlFor="r-video" className="field-label">لینک ویدیوی کوتاه <span className="font-normal text-muted-foreground">(اختیاری)</span></label><Input id="r-video" {...register('videoLink')} dir="ltr" inputMode="url" className="h-12 text-left" placeholder="https://" aria-invalid={!!errors.videoLink} />{err('videoLink')}</div>
          </Section>
          <div className="glass p-5">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-7"><Checkbox className="mt-1.5" checked={watch('consent')} onCheckedChange={v => setValue('consent', !!v, { shouldValidate: true })} /><span>قوانین رقابت را می‌پذیرم و با انتشار عمومی نام و حوزه تیم موافقم. <Link to="/guide" className="font-semibold text-primary hover:underline">مطالعه قوانین</Link></span></label>
            {err('consent')}
          </div>
          <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-border bg-background/90 px-4 py-3 backdrop-blur-xl sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none lg:bottom-0">
            <Button type="submit" disabled={m.isPending} size="lg" className="grad-bg h-12 w-full text-base">{m.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}ارسال پیش‌ثبت‌نام</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="glass p-5 sm:p-7">
      <h2 className="section-title mb-5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary">{icon}</span>{title}</h2>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
