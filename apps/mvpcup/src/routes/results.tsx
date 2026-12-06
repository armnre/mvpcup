import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { resultsQuery } from '../lib/queries';
import { fa } from '../lib/levels';
import { Bar, Empty, PageHeader } from '../components/bits';

export const Route = createFileRoute('/results')({
  head: () => ({ meta: [{ title: 'نتایج | MVPCup' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(resultsQuery),
  component: Results,
});

const POD = [
  { i: 1, h: 'h-40', bg: 'from-slate-300 to-slate-500', m: '🥈' },
  { i: 0, h: 'h-56', bg: 'from-amber-300 to-orange-500', m: '🥇' },
  { i: 2, h: 'h-32', bg: 'from-orange-400 to-amber-800', m: '🥉' },
];

function Results() {
  const { data } = useSuspenseQuery(resultsQuery);
  if (!data.published) return (
    <div className="container mx-auto max-w-2xl px-4 py-20">
      <Empty icon={<Lock />} title="نتایج هنوز منتشر نشده" desc="پس از پایان داوری و تأیید برگزارکننده، امتیاز TRL و MRL هر تیم به‌صورت جداگانه اینجا اعلام می‌شود." />
    </div>
  );
  const r = data.ranked;
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <PageHeader eyebrow="🏆 نتایج نهایی" title="جدول قهرمانان MVPCup" />
      <div className="mb-10 flex items-end justify-center gap-3">
        {POD.filter(p => r[p.i]).map((p, k) => (
          <motion.div key={p.i} initial={{ height: 0, opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: k * 0.2 }} className="flex w-full max-w-[190px] flex-col items-center">
            <div className="text-4xl">{p.m}</div>
            <div className="mt-1 text-center font-black">{r[p.i].name}</div>
            <div className="text-sm text-muted-foreground">{fa(r[p.i].final)}</div>
            <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.3 + k * 0.2, duration: 0.6 }} style={{ originY: 1 }}
              className={`mt-2 w-full rounded-t-2xl bg-gradient-to-b ${p.bg} ${p.h} grid place-items-start justify-center pt-3 text-3xl font-black text-white/90`}>{fa(p.i + 1, 0)}</motion.div>
          </motion.div>
        ))}
      </div>
      <div className="glass space-y-3 p-5">
        {r.map((x, i) => (
          <div key={x.id} className="flex flex-wrap items-center gap-3">
            <span className={`grid h-8 w-8 place-items-center rounded-lg text-sm font-black ${i < data.finalists ? 'grad-bg text-primary-foreground' : 'bg-muted'}`}>{fa(i + 1, 0)}</span>
            <span className="w-32 truncate font-bold">{x.name}</span>
            <Bar value={x.final} className="min-w-[120px] flex-1" />
            <span className="w-40 text-xs text-muted-foreground">TRL {fa(x.trl)}٪ · MRL {fa(x.mrl)}٪</span>
            <b className="w-12 text-left">{fa(x.final)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
