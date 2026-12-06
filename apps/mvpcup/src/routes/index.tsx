import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, ClipboardCheck, FlaskConical, Scale, Mic2, Rocket, Trophy, Users, Gauge, Sparkles } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { homeQuery } from '../lib/queries';
import { fa, faDate, phaseStatus } from '../lib/levels';
import { Countdown, PhaseChip } from '../components/bits';

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  component: Home,
});

const fade = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.6 } };

function Home() {
  const { data } = useSuspenseQuery(homeQuery);
  const next = data.phases.find(p => phaseStatus(p) !== 'closed');
  const ns = next ? phaseStatus(next) : null;
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="grid-bg absolute inset-0" />
        <div className="container relative mx-auto grid items-center gap-12 px-4 pb-20 pt-14 lg:grid-cols-[1.2fr_1fr] lg:pt-24">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <span className="chip border border-primary/30 bg-primary/10 px-3 py-1 text-primary"><Sparkles className="h-3.5 w-3.5" />{data.started ? 'رقابت آغاز شده است' : 'پیش‌ثبت‌نام باز است'}</span>
            <h1 className="mt-6 font-display text-5xl leading-[1.3] md:text-7xl">
              رقابت بزرگ استارتاپ‌ها<br /><span className="grad-text">از ایده تا MVP</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-9 text-muted-foreground">
              {fa(data.capacity, 0)} تیم، یک معیار مشترک: آمادگی فناوری (TRL) و آمادگی بازار (MRL). داوری مستقل، بازخورد واقعی و ارائه حضوری فینالیست‌ها.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="grad-bg h-12 rounded-xl px-6 text-base font-bold shadow-xl shadow-primary/25"><Link to="/register">پیش‌ثبت‌نام تیم<ArrowLeft className="h-4 w-4" /></Link></Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-xl border-white/15 bg-white/[0.03] px-6"><Link to="/guide">راهنمای TRL و MRL</Link></Button>
            </div>
            {next && <div className="mt-10"><Countdown target={(ns === 'soon' ? next.start : next.end) ?? new Date().toISOString()} label={`تا ${ns === 'soon' ? 'شروع' : 'پایان'}: ${next.name}`} /></div>}
          </motion.div>
          <HeroArt />
        </div>
      </section>

      <section className="container mx-auto px-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            [Users, `${fa(data.approved, 0)}/${fa(data.capacity, 0)}`, 'تیم تأییدشده'],
            [ClipboardCheck, fa(data.registered, 0), 'پیش‌ثبت‌نام'],
            [Scale, fa(data.judges, 0), 'داور متخصص'],
            [Trophy, fa(data.finalists, 0), 'فینالیست'],
          ].map(([Icon, n, l], i) => {
            const I = Icon as typeof Users;
            return (
              <motion.div key={i} {...fade} transition={{ delay: i * 0.08, duration: 0.5 }} className="glass glass-hover p-5">
                <I className="h-5 w-5 text-primary" />
                <div className="mt-3 text-3xl font-black">{n as string}</div>
                <div className="text-sm text-muted-foreground">{l as string}</div>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="container mx-auto mt-24 px-4">
        <motion.div {...fade} className="mb-10 text-center">
          <div className="text-sm font-bold text-primary">مسیر رقابت</div>
          <h2 className="mt-2 font-display text-4xl">چهار گام تا جام</h2>
        </motion.div>
        <div className="grid gap-4 md:grid-cols-4">
          {[
            [ClipboardCheck, 'پیش‌ثبت‌نام', 'ثبت تیم، معرفی ایده و دریافت کد پیگیری'],
            [FlaskConical, 'MVP و خودارزیابی', 'ارسال محصول و تیک‌زدن سنجه‌های TRL و MRL با شاهد'],
            [Scale, 'داوری مستقل', 'داوران ابتدا مستقل ارزیابی می‌کنند، سپس خودارزیابی را می‌بینند'],
            [Mic2, 'ارائه حضوری', 'فینالیست‌ها روی سن ارائه می‌دهند و برنده معرفی می‌شود'],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof Users;
            return (
              <motion.div key={i} {...fade} transition={{ delay: i * 0.1, duration: 0.5 }} className="glass glass-hover group relative overflow-hidden p-6 transition hover:-translate-y-1 hover:border-primary/30">
                <div className="absolute -left-6 -top-6 text-8xl font-black text-white/[0.03]">{fa(i + 1, 0)}</div>
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><I className="h-6 w-6" /></div>
                <h3 className="mt-4 text-lg font-bold">{t as string}</h3>
                <p className="mt-1 text-sm leading-7 text-muted-foreground">{d as string}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="container mx-auto mt-24 grid gap-6 px-4 lg:grid-cols-2">
        <motion.div {...fade} className="glass glass-hover p-6 md:p-8">
          <h2 className="font-display text-3xl">زمان‌بندی</h2>
          <div className="mt-6 space-y-1">
            {data.phases.map((p, i) => {
              const s = phaseStatus(p);
              return (
                <div key={p.id} className="relative flex gap-4 pb-6">
                  {i < data.phases.length - 1 && <span className="absolute right-[7px] top-6 h-full w-0.5 bg-border" />}
                  <span className={`relative z-10 mt-1.5 h-4 w-4 shrink-0 rounded-full ${s === 'open' ? 'bg-[hsl(var(--success))] shadow-[0_0_0_6px_hsl(var(--success)/.2)]' : s === 'soon' ? 'bg-[hsl(var(--warning))]' : 'bg-muted-foreground/50'}`} />
                  <div><div className="flex items-center gap-2 font-bold">{p.name}<PhaseChip s={s} /></div><div className="mt-1 text-sm text-muted-foreground">{faDate(p.start)} ← {faDate(p.end)}</div></div>
                </div>
              );
            })}
          </div>
        </motion.div>
        <motion.div {...fade} className="glass glass-hover relative overflow-hidden p-6 md:p-8">
          <Gauge className="absolute -bottom-6 -left-6 h-40 w-40 text-primary/10" />
          <h2 className="font-display text-3xl">چرا TRL و MRL؟</h2>
          <p className="mt-4 leading-8 text-muted-foreground">به‌جای قضاوت سلیقه‌ای، هر تیم با سنجه‌های مشخص و شاهد قابل راستی‌آزمایی ارزیابی می‌شود: TRL نشان می‌دهد محصول از نظر فنی چقدر بالغ است و MRL نشان می‌دهد بازار چقدر آن را پذیرفته.</p>
          <ul className="mt-5 space-y-3 text-sm">
            {['۹ سطح آمادگی فناوری بر پایه NASA / ISO 16290', '۱۰ سطح آمادگی بازار با شاهد از مشتری واقعی', 'داوری کور: داور پیش از دیدن خودارزیابی رأی می‌دهد', 'بازخورد اختصاصی برای هر تیم پس از انتشار نتایج'].map(x => (
              <li key={x} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-accent" />{x}</li>
            ))}
          </ul>
          <Button asChild variant="outline" className="mt-6 border-white/15"><Link to="/guide">مطالعه راهنما</Link></Button>
        </motion.div>
      </section>

      <section className="container mx-auto mt-24 px-4">
        <motion.div {...fade} className="relative overflow-hidden rounded-3xl p-10 text-center md:p-16 grad-bg">
          <div className="grid-bg absolute inset-0 opacity-40" />
          <Rocket className="floaty relative mx-auto h-12 w-12 text-primary-foreground" />
          <h2 className="relative mt-4 font-display text-4xl text-primary-foreground md:text-4xl">آماده‌ای MVP خودت رو به جام برسونی؟</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-primary-foreground/80">پیش‌ثبت‌نام چند دقیقه بیشتر طول نمی‌کشد. کد پیگیری را نگه دارید.</p>
          <Button asChild size="lg" className="relative mt-6 h-12 rounded-xl bg-background px-8 font-bold text-foreground hover:bg-background/90"><Link to="/register">شروع کنیم</Link></Button>
        </motion.div>
      </section>
    </>
  );
}

function HeroArt() {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9 }} className="relative mx-auto w-full max-w-[520px]">
      <div className="absolute inset-8 rounded-full bg-primary/30 blur-3xl" />
      <div className="relative" style={{ maskImage: 'radial-gradient(circle at center, black 58%, transparent 71%)' }}>
        <img src="https://images.fillout.com/947325/2eq4qujx94/generated-images/tyfmzRZvdeb7YENtX3U6Zd/img_4jqOZaBsuVKRkd6e.jpg" alt="موشک MVPCup" className="floaty aspect-square w-full object-cover" />
      </div>
    </motion.div>
  );
}
