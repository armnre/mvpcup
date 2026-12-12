import { createFileRoute, Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, TrendingUp, CheckCircle2, Paperclip, AlertTriangle, Search, ShieldCheck, ShieldAlert, ShieldX, Scale as ScaleIcon, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@project/components/ui/accordion';
import { cn } from '@project/components/lib/utils';
import { MRL, RULES, TRL, fa, type Level, type Metric } from '../lib/levels';
import { PageHeader } from '../components/bits';

export const Route = createFileRoute('/guide')({
  head: () => ({ meta: [{ title: 'راهنمای TRL و MRL | MVPCup' }, { name: 'description', content: 'راهنمای کامل سطوح آمادگی فناوری و بازار برای تیم‌ها و داوران MVPCup' }] }),
  validateSearch: (s: Record<string, unknown>): { m?: Metric } => (s.m === 'MRL' || s.m === 'TRL' ? { m: s.m } : {}),
  component: Guide,
});

const META: Record<Metric, { levels: Level[]; name: string; icon: typeof Cpu; tone: string; desc: string }> = {
  TRL: { levels: TRL, name: 'آمادگی فناوری', icon: Cpu, tone: 'accent', desc: 'محصول از نظر فنی چقدر بالغ است؟ از ایده اولیه تا سامانه پایدار در محیط واقعی.' },
  MRL: { levels: MRL, name: 'آمادگی بازار', icon: TrendingUp, tone: 'primary', desc: 'بازار چقدر محصول را پذیرفته؟ از فرضیه مشتری تا درآمد تکرارشونده.' },
};

function Guide() {
  const { m: initial } = Route.useSearch();
  const [metric, setMetric] = useState<Metric>(initial ?? 'TRL');
  return (
    <div className="container mx-auto max-w-6xl px-4 py-12">
      <PageHeader eyebrow="راهنمای تیم‌ها و داوران" title="سطوح آمادگی TRL و MRL" desc="معیار مشترک رقابت: هر سطح با سنجه‌های مشخص و شاهد قابل راستی‌آزمایی سنجیده می‌شود. سطح خود را پیدا کنید و ببینید برای سطح بعد چه لازم است." />
      <div className="mb-10 grid gap-4 md:grid-cols-2">
        {(['TRL', 'MRL'] as Metric[]).map(m => {
          const M = META[m]; const on = metric === m;
          return (
            <button key={m} onClick={() => setMetric(m)} className={cn('glass glass-hover group flex items-start gap-4 p-6 text-right', on && 'border-primary/50 ring-1 ring-primary/40')}>
              <div className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-2xl transition', on ? 'grad-bg' : 'bg-muted text-muted-foreground')}><M.icon className="h-7 w-7" /></div>
              <div className="flex-1">
                <div className="flex items-center gap-2"><b className="text-2xl font-black" dir="ltr">{m}</b><span className="text-muted-foreground">— {M.name}</span><span className="chip mr-auto bg-muted text-muted-foreground">{fa(M.levels.length, 0)} سطح</span></div>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{M.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
      <Explorer key={metric} metric={metric} />
      <div className="mt-16 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Rules />
        <Evidence />
      </div>
      <Faq />
      <div className="glass mt-16 flex flex-col items-center justify-between gap-4 p-8 text-center md:flex-row md:text-right">
        <div><h3 className="font-display text-3xl">آماده خودارزیابی هستید؟</h3><p className="mt-1 text-muted-foreground">بعد از ثبت تیم، همین سنجه‌ها را در پنل تیم تیک می‌زنید و شاهد پیوست می‌کنید.</p></div>
        <Button asChild size="lg" className="grad-bg h-12 rounded-xl px-6 font-bold"><Link to="/register">ثبت تیم<ArrowLeft className="h-4 w-4" /></Link></Button>
      </div>
    </div>
  );
}

function Explorer({ metric }: { metric: Metric }) {
  const levels = META[metric].levels;
  const [sel, setSel] = useState(0);
  const [q, setQ] = useState('');
  const hits = useMemo(() => {
    const s = q.trim(); if (!s) return null;
    return levels.map((l, i) => ({ i, l })).filter(({ l }) => [l.title, l.en, l.desc, ...l.criteria, ...l.evidence].some(x => x.includes(s)));
  }, [q, levels]);
  const l = levels[sel];
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl">نردبان <span dir="ltr">{metric}</span></h2>
        <div className="relative w-full sm:w-72"><Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="جستجو در سنجه‌ها و شواهد…" className="h-11 pr-9" /></div>
      </div>
      {hits && (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {hits.length ? hits.map(h => <button key={h.i} onClick={() => { setSel(h.i); setQ(''); }} className="chip bg-primary/15 px-3 py-1 text-primary hover:bg-primary/25">سطح {fa(h.i + 1, 0)}: {h.l.title}</button>) : <span className="text-muted-foreground">موردی پیدا نشد.</span>}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="glass flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible">
          {levels.map((x, i) => (
            <button key={i} onClick={() => setSel(i)} className={cn('flex min-w-[150px] items-center gap-3 rounded-xl p-2.5 text-right transition lg:min-w-0', sel === i ? 'bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
              <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-black', sel === i ? 'grad-bg' : i < sel ? 'bg-primary/20 text-primary' : 'bg-muted')}>{fa(i + 1, 0)}</span>
              <span className="truncate text-sm font-semibold">{x.title}</span>
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={sel} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="glass p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="chip bg-primary/15 px-3 py-1 text-primary" dir="ltr">{metric} {sel + 1}</span>
              <span className="text-sm text-muted-foreground" dir="ltr">{l.en}</span>
              <span className="mr-auto text-xs text-muted-foreground">سطح {fa(sel + 1, 0)} از {fa(levels.length, 0)}</span>
            </div>
            <h3 className="mt-3 text-2xl font-black md:text-3xl">{l.title}</h3>
            <div className="bar mt-4"><i style={{ width: `${((sel + 1) / levels.length) * 100}%` }} /></div>
            <p className="mt-5 leading-8 text-muted-foreground">{l.desc}</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Box icon={<CheckCircle2 className="h-4 w-4" />} title="سنجه‌ها (باید همه برقرار باشد)" cls="text-[hsl(var(--success))]">{l.criteria.map(c => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[hsl(var(--success))]" />{c}</li>)}</Box>
              <Box icon={<Paperclip className="h-4 w-4" />} title="شواهد قابل قبول" cls="text-accent">{l.evidence.map(c => <li key={c} className="flex gap-2"><Paperclip className="mt-1 h-4 w-4 shrink-0 text-accent" />{c}</li>)}</Box>
            </div>
            <div className="mt-4 flex gap-3 rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-sm leading-7"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" /><div><b className="text-destructive">خطای رایج: </b>{l.mistake}</div></div>
            <div className="mt-6 flex justify-between">
              <Button variant="ghost" disabled={sel === 0} onClick={() => setSel(sel - 1)}><ChevronRight className="h-4 w-4" />سطح قبل</Button>
              <Button variant="ghost" disabled={sel === levels.length - 1} onClick={() => setSel(sel + 1)}>سطح بعد<ChevronLeft className="h-4 w-4" /></Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

const Box = ({ icon, title, cls, children }: { icon: React.ReactNode; title: string; cls: string; children: React.ReactNode }) => (
  <div className="rounded-xl border border-border bg-muted/60 p-4">
    <div className={cn('mb-3 flex items-center gap-2 text-sm font-bold', cls)}>{icon}{title}</div>
    <ul className="space-y-2 text-sm leading-7">{children}</ul>
  </div>
);

function Rules() {
  return (
    <div className="glass p-6 md:p-8">
      <div className="mb-5 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-primary"><ScaleIcon className="h-5 w-5" /></div><h2 className="font-display text-2xl">قواعد تصمیم‌گیری</h2></div>
      <ol className="space-y-4">{RULES.map((r, i) => <li key={i} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-primary/40 text-xs font-bold text-primary">{fa(i + 1, 0)}</span><span className="leading-7">{r}</span></li>)}</ol>
    </div>
  );
}

function Evidence() {
  const rows = [
    [ShieldCheck, 'شاهد قوی', 'گزارش آزمون مستقل، لاگ سیستم، قرارداد، فاکتور', 'سطح را بپذیرید', 'success'],
    [ShieldAlert, 'شاهد متوسط', 'سند داخلی، نامه علاقه غیرالزام‌آور', 'در پرسش حضوری راستی‌آزمایی کنید', 'warning'],
    [ShieldX, 'شاهد ضعیف', 'ادعای شفاهی، دمو، اسلاید، اندازه بازار (TAM)', 'نپذیرید', 'destructive'],
  ] as const;
  return (
    <div className="glass p-6 md:p-8">
      <h2 className="mb-5 font-display text-2xl">قدرت شاهد</h2>
      <div className="space-y-3">
        {rows.map(([I, t, ex, act, c]) => (
          <div key={t} className="flex gap-4 rounded-xl border border-border bg-muted/60 p-4">
            <I className="h-6 w-6 shrink-0" style={{ color: `hsl(var(--${c}))` }} />
            <div className="flex-1"><b>{t}</b><div className="text-sm text-muted-foreground">{ex}</div><div className="mt-2 text-sm font-semibold" style={{ color: `hsl(var(--${c}))` }}>← {act}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Faq() {
  const qs = [
    ['اگر فقط بخشی از سنجه‌های یک سطح را داشته باشیم؟', 'سطح فقط وقتی حاصل می‌شود که همه سنجه‌های آن و سطوح پایین‌تر برقرار باشد. سنجه‌های تیک‌خورده سطوح بالاتر در درصد پیشرفت اثر دارند ولی سطح را بالا نمی‌برند.'],
    ['داوران خودارزیابی ما را می‌بینند؟', 'بله، اما فقط بعد از ثبت ارزیابی مستقل خودشان. این کار از سوگیری لنگر جلوگیری می‌کند.'],
    ['چه شاهدی بهتر است؟', 'شاهد قابل راستی‌آزمایی توسط شخص ثالث: لینک محصول زنده، گزارش آزمون، فاکتور یا قرارداد. اسلاید و ادعای شفاهی پذیرفته نمی‌شود.'],
    ['امتیاز نهایی چطور محاسبه می‌شود؟', 'میانگین (یا میانه) درصد ارزیابی داوران برای TRL و MRL با وزن‌هایی که ادمین اعلام می‌کند ترکیب می‌شود. اختلاف زیاد داوران یا با خودارزیابی برای بازبینی علامت می‌خورد.'],
  ];
  return (
    <section className="mt-16">
      <h2 className="mb-5 font-display text-3xl">پرسش‌های پرتکرار</h2>
      <Accordion type="single" collapsible className="glass px-6">
        {qs.map(([q, a], i) => (
          <AccordionItem key={i} value={String(i)} className="border-border">
            <AccordionTrigger className="text-right font-bold hover:no-underline">{q}</AccordionTrigger>
            <AccordionContent className="leading-8 text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
