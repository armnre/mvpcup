import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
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
    <div className="container mx-auto max-w-xl px-4 py-16 text-center"><p className="mb-4">شما قبلاً تیم خود را ثبت کرده‌اید.</p><Button asChild><Link to="/dashboard">رفتن به پنل تیم</Link></Button></div>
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
  const err = (k: keyof F) => errors[k] && <p className="mt-1 text-xs text-destructive">{String(errors[k]?.message)}</p>;
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <PageHeader eyebrow="گام ۱" title="پیش‌ثبت‌نام تیم" desc="پس از بررسی صلاحیت، تیم‌های برگزیده انتخاب و رقابت رسماً آغاز می‌شود." />
      {home?.started ? <div className="glass p-6 text-center text-muted-foreground">پیش‌ثبت‌نام بسته شده و رقابت شروع شده است.</div> : (
        <form onSubmit={handleSubmit(d => m.mutate(d as z.output<typeof schema>))} className="glass grid gap-5 p-6 md:grid-cols-2 md:p-8">
          <div><label className="mb-1.5 block text-sm font-semibold">نام تیم *</label><Input {...register('name')} />{err('name')}</div>
          <div><label className="mb-1.5 block text-sm font-semibold">حوزه فعالیت</label>
            <div className="flex flex-wrap gap-1.5">{DOMAINS.map(d => <button type="button" key={d} onClick={() => setValue('domain', d)} className={`chip border px-3 py-1.5 ${watch('domain') === d ? 'border-primary bg-primary text-primary-foreground' : 'border-white/10'}`}>{d}</button>)}</div></div>
          <div><label className="mb-1.5 block text-sm font-semibold">نام سرپرست *</label><Input {...register('leaderName')} />{err('leaderName')}</div>
          <div><label className="mb-1.5 block text-sm font-semibold">موبایل سرپرست *</label><Input {...register('mobile')} dir="ltr" placeholder="09123456789" className="text-left" />{err('mobile')}</div>
          <div className="md:col-span-2"><label className="mb-1.5 block text-sm font-semibold">اعضای تیم (هر نفر در یک خط)</label><Textarea rows={3} {...register('members')} /></div>
          <div className="md:col-span-2"><label className="mb-1.5 block text-sm font-semibold">معرفی ایده و محصول اولیه *</label><Textarea rows={4} {...register('description')} />{err('description')}</div>
          <div className="md:col-span-2"><label className="mb-1.5 block text-sm font-semibold">لینک ویدیوی کوتاه</label><Input {...register('videoLink')} dir="ltr" className="text-left" placeholder="https://" />{err('videoLink')}</div>
          <label className="flex items-start gap-2 text-sm md:col-span-2"><Checkbox checked={watch('consent')} onCheckedChange={v => setValue('consent', !!v, { shouldValidate: true })} />قوانین رقابت را می‌پذیرم و با انتشار عمومی مشخصات تیم موافقم.</label>
          {err('consent')}
          <Button type="submit" disabled={m.isPending} size="lg" className="grad-bg font-bold md:col-span-2">{m.isPending && <Loader2 className="h-4 w-4 animate-spin" />}ارسال پیش‌ثبت‌نام</Button>
        </form>
      )}
    </div>
  );
}
