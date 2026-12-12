import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, Cpu, TrendingUp, BadgeCheck, ClipboardCheck, EyeOff, FlaskConical, MessageSquareText, Mic2, Scale, Sparkles, Target, Trophy, Users } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { homeQuery } from '../lib/queries';
import { fa, faDate, phaseStatus } from '../lib/levels';
import { Countdown, PhaseChip } from '../components/bits';

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  component: Home,
});

const fade = { initial: { opacity: 0, y: 20 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.55 } };

type HomeData = ReturnType<typeof useHome>;
const useHome = () => useSuspenseQuery(homeQuery).data;

function Home() {
  const data = useHome();
  return (
    <>
      <Hero data={data} />
      <Stats data={data} />
      <Journey />
      <Metrics />
      <Timeline data={data} />
      <Values />
      <FinalCta started={data.started} />
    </>
  );
}

function SectionHead({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <motion.div {...fade} className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
      <span className="chip bg-secondary text-secondary-foreground">{eyebrow}</span>
      <h2 className="mt-4 font-display text-3xl leading-snug sm:text-4xl">{title}</h2>
      {desc && <p className="mt-3 leading-8 text-muted-foreground">{desc}</p>}
    </motion.div>
  );
}

function Hero({ data }: { data: HomeData }) {
  const next = data.phases.find(p => phaseStatus(p) !== 'closed');
  const ns = next ? phaseStatus(next) : null;
  return (
    <section className="relative overflow-hidden">
      <div className="dot-bg absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      <div className="container relative mx-auto grid items-center gap-10 px-4 pb-16 pt-10 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:pb-24 lg:pt-20">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="chip border border-primary/20 bg-secondary px-3 py-1.5 text-secondary-foreground">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />{data.started ? 'رقابت آغاز شده است' : 'پیش‌ثبت‌نام دوره جدید باز است'}
          </span>
          <h1 className="mt-6 font-display text-[2.4rem] leading-[1.3] sm:text-5xl lg:text-[4.1rem]">
            محصولت را بساز،<br /><span className="grad-text">جام را ببر.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg sm:leading-9">
            MVPCup رقابت ملی {fa(data.capacity, 0)} تیم استارتاپی است؛ با معیار شفاف آمادگی فناوری (TRL) و بازار (MRL)، داوری مستقل و ارائه حضوری فینالیست‌ها.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {!data.started && <Button asChild size="lg" className="grad-bg h-12 rounded-xl px-7 text-base"><Link to="/register">پیش‌ثبت‌نام تیم<ArrowLeft className="h-4 w-4" /></Link></Button>}
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl px-7 text-base"><Link to="/guide">قوانین و راهنما</Link></Button>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {['داوری کور و مستقل', 'بازخورد اختصاصی', 'ارائه روی سن'].map(x => <span key={x} className="flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-primary" />{x}</span>)}
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} className="relative">
          <div className="navy-panel relative overflow-hidden rounded-[2rem] p-5 shadow-2xl sm:p-7">
            <img src="https://images.fillout.com/950640/uy875qmdtu/generated-images/9XFo7hdqyWtuLcP1YDgZ7h/img_an10jQnOrYwsdA2i.jpg" alt="جام MVPCup" className="mx-auto aspect-square w-full max-w-[420px] object-cover [mask-image:radial-gradient(circle,black_55%,transparent_72%)]" />
            {next && (
              <div className="relative -mt-6 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur [&_.text-muted-foreground]:text-white/60 [&_.border-border]:border-white/10 [&_.bg-muted\/60]:bg-white/[0.06]">
                <Countdown target={(ns === 'soon' ? next.start : next.end) ?? new Date().toISOString()} label={`تا ${ns === 'soon' ? 'شروع' : 'پایان'}: ${next.name}`} />
              </div>
            )}
          </div>
          <div className="absolute -bottom-5 -right-3 hidden items-center gap-3 rounded-2xl border border-border bg-card p-3 pl-5 shadow-xl sm:flex">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-accent"><Trophy className="h-5 w-5" /></span>
            <div><div className="text-xs text-muted-foreground">فینالیست‌ها</div><div className="font-black">{fa(data.finalists, 0)} تیم برتر</div></div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Stats({ data }: { data: HomeData }) {
  const items = [
    [Users, `${fa(data.approved, 0)}/${fa(data.capacity, 0)}`, 'تیم تأییدشده'],
    [ClipboardCheck, fa(data.registered, 0), 'پیش‌ثبت‌نام'],
    [Scale, fa(data.judges, 0), 'داور متخصص'],
    [Trophy, fa(data.finalists, 0), 'فینالیست'],
  ] as const;
  return (
    <section className="container mx-auto px-4">
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:grid-cols-4">
        {items.map(([I, n, l], i) => (
          <motion.div key={l} {...fade} transition={{ delay: i * 0.06, duration: 0.5 }} className="flex items-center gap-3 border-border p-5 [&:nth-child(-n+2)]:border-b md:border-b-0 md:[&:not(:first-child)]:border-r sm:p-6 [&:nth-child(even)]:border-r">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><I className="h-5 w-5" /></span>
            <div><div className="text-2xl font-black tabular-nums sm:text-3xl">{n}</div><div className="text-xs text-muted-foreground sm:text-sm">{l}</div></div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Journey() {
  const steps = [
    [ClipboardCheck, 'پیش‌ثبت‌نام', 'ثبت تیم با موبایل، معرفی ایده و دریافت کد پیگیری.'],
    [FlaskConical, 'MVP و خودارزیابی', 'ارسال لینک محصول و تیک‌زدن سنجه‌های TRL و MRL همراه با شاهد.'],
    [Scale, 'داوری مستقل', 'داوران اول مستقل رأی می‌دهند، سپس خودارزیابی تیم را می‌بینند.'],
    [Mic2, 'فینال روی سن', 'تیم‌های برتر ارائه حضوری می‌دهند و برنده معرفی می‌شود.'],
  ] as const;
  return (
    <section className="container mx-auto mt-24 px-4 sm:mt-32">
      <SectionHead eyebrow="مسیر رقابت" title="چهار گام تا جام" desc="هر گام در پنل اختصاصی شما انجام می‌شود و وضعیتش همیشه شفاف است." />
      <div className="relative grid gap-4 md:grid-cols-4">
        <div className="absolute inset-x-[12%] top-11 hidden h-px bg-gradient-to-l from-transparent via-border to-transparent md:block" />
        {steps.map(([I, t, d], i) => (
          <motion.div key={t} {...fade} transition={{ delay: i * 0.08, duration: 0.5 }} className="glass glass-hover relative p-6">
            <div className="flex items-center justify-between">
              <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25"><I className="h-6 w-6" /></span>
              <span className="font-mono text-3xl font-bold text-foreground/10">۰{fa(i + 1, 0)}</span>
            </div>
            <h3 className="mt-5 text-lg font-bold">{t}</h3>
            <p className="mt-1.5 text-sm leading-7 text-muted-foreground">{d}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Metrics() {
  return (
    <section className="container mx-auto mt-24 px-4 sm:mt-32">
      <SectionHead eyebrow="معیار مشترک داوری" title="دو سنجه، یک زبان مشترک" desc="به‌جای قضاوت سلیقه‌ای، هر تیم با سنجه‌های مشخص و شاهد قابل راستی‌آزمایی ارزیابی می‌شود." />
      <div className="grid gap-5 md:grid-cols-2 md:gap-6">
        {METRIC_CARDS.map((c, i) => <MetricCard key={c.m} c={c} i={i} />)}
      </div>
    </section>
  );
}

const METRIC_CARDS = [
  { m: 'TRL' as const, range: '۱–۹', title: 'آمادگی فناوری', icon: Cpu, img: 'https://images.fillout.com/950640/uy875qmdtu/generated-images/fawmW7faxqAJhri2yASzgj/img_B-7sOceCStHuzCcB.jpg',
    desc: 'محصول از نظر فنی چقدر بالغ است؛ از ایده روی کاغذ تا سیستم اثبات‌شده در محیط واقعی، بر پایه NASA / ISO 16290.', steps: ['ایده', 'نمونه آزمایشگاهی', 'محیط واقعی'], tone: 'from-primary/90 to-primary/40' },
  { m: 'MRL' as const, range: '۱–۱۰', title: 'آمادگی بازار', icon: TrendingUp, img: 'https://images.fillout.com/950640/uy875qmdtu/generated-images/ptzynHd9VUYQFHGWP2A2uf/img_MiZEY-NZk4VrpyoV.jpg',
    desc: 'بازار چقدر محصول را پذیرفته؛ از شناخت مسئله تا مشتری پرداخت‌کننده و رشد تکرارپذیر، با شاهد از مشتری واقعی.', steps: ['شناخت مسئله', 'مشتری پرداخت‌کننده', 'رشد تکرارپذیر'], tone: 'from-accent/90 to-accent/40' },
];

function MetricCard({ c, i }: { c: (typeof METRIC_CARDS)[number]; i: number }) {
  const Icon = c.icon;
  return (
    <motion.div {...fade} transition={{ delay: i * 0.1, duration: 0.55 }} className="h-full">
      <Link to="/guide" search={{ m: c.m }} aria-label={`راهنمای ${c.title}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm outline-none transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-primary">
        <div className="relative aspect-[16/8] overflow-hidden">
          <img src={c.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-bold text-white backdrop-blur">{c.m} · {c.range}</span>
              <h3 className="mt-2 text-2xl font-black text-white sm:text-3xl">{c.title}</h3>
            </div>
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${c.tone} text-white shadow-lg`}><Icon className="h-6 w-6" /></span>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="text-sm leading-7 text-muted-foreground">{c.desc}</p>
          <div className="mt-5 flex items-center gap-2 text-xs">
            {c.steps.map((s, k) => (
              <div key={s} className="flex min-w-0 flex-1 items-center gap-2">
                <span className="truncate rounded-lg bg-muted px-2 py-1 font-medium">{s}</span>
                {k < c.steps.length - 1 && <span className="h-px flex-1 bg-border" />}
              </div>
            ))}
          </div>
          <span className="mt-6 inline-flex items-center gap-2 self-start text-sm font-bold text-primary">
            مشاهده سطوح و سنجه‌ها<ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

function Timeline({ data }: { data: HomeData }) {
  return (
    <section className="container mx-auto mt-24 grid gap-6 px-4 sm:mt-32 lg:grid-cols-[1fr_1.1fr]">
      <motion.div {...fade} className="glass p-6 sm:p-8">
        <span className="chip bg-secondary text-secondary-foreground">زمان‌بندی</span>
        <h2 className="mt-3 font-display text-3xl">تقویم رقابت</h2>
        <ol className="mt-7">
          {data.phases.map((p, i) => {
            const s = phaseStatus(p);
            return (
              <li key={p.id} className="relative flex gap-4 pb-7 last:pb-0">
                {i < data.phases.length - 1 && <span className="absolute right-[9px] top-6 h-full w-px bg-border" />}
                <span className={`relative z-10 mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${s === 'open' ? 'border-[hsl(var(--success))] bg-[hsl(var(--success))] shadow-[0_0_0_5px_hsl(var(--success)/.15)]' : s === 'soon' ? 'border-[hsl(var(--warning))] bg-card' : 'border-border bg-muted'}`} />
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2 font-bold">{p.name}<PhaseChip s={s} /></div><div className="mt-1 text-sm text-muted-foreground">{faDate(p.start)} ← {faDate(p.end)}</div></div>
              </li>
            );
          })}
        </ol>
      </motion.div>
      <motion.div {...fade} className="relative min-h-[360px] overflow-hidden rounded-2xl shadow-lg">
        <img src="https://images.fillout.com/950640/uy875qmdtu/generated-images/5BB5cNyvt8wYXvjV2ggAm5/img_DalZWWUCBOlRVGkw.jpg" alt="ارائه فینالیست‌ها روی سن" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--navy))] via-[hsl(var(--navy)/.6)] to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-6 text-white sm:p-8">
          <span className="chip w-fit bg-accent text-accent-foreground"><Mic2 className="h-3.5 w-3.5" />روز رویداد</span>
          <h2 className="mt-3 font-display text-3xl">فینال روی سن</h2>
          <p className="mt-2 max-w-md leading-8 text-white/75">{fa(data.finalists, 0)} تیم برتر محصولشان را زنده ارائه می‌دهند و جام MVPCup به بهترین تیم می‌رسد.</p>
          <Button asChild variant="secondary" className="mt-5 w-fit bg-white text-[hsl(var(--navy))] hover:bg-white/90"><Link to="/program">برنامه ارائه‌ها<ArrowLeft className="h-4 w-4" /></Link></Button>
        </div>
      </motion.div>
    </section>
  );
}

function Values() {
  const items = [
    [EyeOff, 'داوری کور', 'داور پیش از دیدن خودارزیابی تیم رأی مستقل خود را ثبت می‌کند.'],
    [Target, 'شاهدمحور', 'هر سنجه فقط با شاهد قابل راستی‌آزمایی پذیرفته می‌شود.'],
    [MessageSquareText, 'بازخورد واقعی', 'هر تیم بازخورد اختصاصی داوران را در پنل خود می‌بیند.'],
    [Sparkles, 'شفافیت کامل', 'وزن‌ها و روش امتیازدهی از پیش اعلام و رتبه‌بندی منتشر می‌شود.'],
  ] as const;
  return (
    <section className="container mx-auto mt-24 px-4 sm:mt-32">
      <SectionHead eyebrow="چرا MVPCup" title="رقابتی منصفانه، برای رشد واقعی" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([I, t, d], i) => (
          <motion.div key={t} {...fade} transition={{ delay: i * 0.06, duration: 0.5 }} className="rounded-2xl border border-border bg-card/60 p-6 transition hover:bg-card hover:shadow-md">
            <I className="h-6 w-6 text-primary" />
            <h3 className="mt-4 font-bold">{t}</h3>
            <p className="mt-1.5 text-sm leading-7 text-muted-foreground">{d}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function FinalCta({ started }: { started: boolean }) {
  return (
    <section className="container mx-auto my-24 px-4 sm:my-32">
      <motion.div {...fade} className="navy-panel relative overflow-hidden rounded-[2rem] px-6 py-14 text-center sm:px-12 sm:py-20">
        <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-primary/40 blur-3xl" />
        <div className="absolute -bottom-24 -right-10 h-72 w-72 rounded-full bg-accent/30 blur-3xl" />
        <div className="relative">
          <h2 className="font-display text-3xl leading-snug sm:text-5xl">آماده‌ای MVP خودت را<br />به جام برسانی؟</h2>
          <p className="mx-auto mt-4 max-w-lg leading-8 text-white/70">{started ? 'رقابت آغاز شده است؛ نتایج و برنامه ارائه‌ها را دنبال کنید.' : 'پیش‌ثبت‌نام کمتر از سه دقیقه طول می‌کشد. کد پیگیری را نگه دارید.'}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 rounded-xl bg-white px-8 text-base font-bold text-[hsl(var(--navy))] hover:bg-white/90"><Link to={started ? '/results' : '/register'}>{started ? 'دیدن نتایج' : 'شروع پیش‌ثبت‌نام'}</Link></Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl border-white/25 bg-transparent px-8 text-base text-white hover:bg-white/10 hover:text-white"><Link to="/track">پیگیری با کد</Link></Button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
