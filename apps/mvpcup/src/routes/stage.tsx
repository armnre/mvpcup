import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { stageQuery } from '../lib/queries';
import { fa } from '../lib/levels';

export const Route = createFileRoute('/stage')({
  head: () => ({ meta: [{ title: 'صفحه سن | MVPCup' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(stageQuery),
  component: Stage,
});

function Stage() {
  const { data } = useSuspenseQuery(stageQuery);
  return (
    <div className="dark relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-8 text-foreground">
      <div className="grid-bg absolute inset-0" />
      <Link to="/" className="absolute right-6 top-6 text-xl font-black" dir="ltr">MVP<span className="text-primary">Cup</span></Link>
      <AnimatePresence mode="wait">
        {data.projector ? (
          <motion.div key="res" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative w-full max-w-5xl">
            <h1 className="mb-8 text-center text-5xl font-black">🏆 <span className="grad-text">نتایج نهایی</span></h1>
            <div className="space-y-3">
              {data.finals.map((x, i) => (
                <motion.div key={x.id} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: (data.finals.length - i) * 0.4 }}
                  className={`glass flex items-center justify-between gap-4 p-5 ${i < 3 ? 'text-3xl' : 'text-xl'}`}>
                  <span className="font-black">{['🥇', '🥈', '🥉'][i] ?? fa(i + 1, 0)} {x.name}</span>
                  <span className="text-base text-muted-foreground">TRL {fa(x.trl)}٪ · MRL {fa(x.mrl)}٪</span>
                  <b className="text-primary">{fa(x.final)}</b>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ) : data.current ? (
          <motion.div key={data.current.name} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="relative text-center">
            <div className="chip mx-auto mb-6 bg-primary px-4 py-1.5 text-base text-primary-foreground">🎤 اکنون روی سن</div>
            <h1 className="text-6xl font-black md:text-8xl"><span className="grad-text">{data.current.name}</span></h1>
            <div className="mt-4 text-2xl text-muted-foreground">{data.current.domain}</div>
            <p className="mx-auto mt-6 max-w-2xl text-xl leading-10">{data.current.description}</p>
          </motion.div>
        ) : (
          <motion.h1 key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative text-5xl font-black">به <span className="grad-text">MVPCup</span> خوش آمدید</motion.h1>
        )}
      </AnimatePresence>
    </div>
  );
}
