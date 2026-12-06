import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@project/components/lib/utils';
import { fa, STATUS_LABEL, type PhaseStatus } from '../lib/levels';

export function PageHeader({ eyebrow, title, desc, children }: { eyebrow?: string; title: string; desc?: string; children?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{eyebrow}</div>}
        <h1 className="font-display text-4xl leading-tight md:text-5xl">{title}</h1>
        {desc && <p className="mt-2 max-w-2xl leading-8 text-muted-foreground">{desc}</p>}
      </div>
      {children}
    </motion.div>
  );
}

const STATUS_CLS: Record<string, string> = {
  approved: 'bg-[hsl(var(--success)/.15)] text-[hsl(var(--success))]',
  pending: 'bg-[hsl(var(--warning)/.15)] text-[hsl(var(--warning))]',
  waitlist: 'bg-sky-500/15 text-sky-300',
  rejected: 'bg-destructive/15 text-destructive',
};
export const StatusChip = ({ status }: { status: string }) => <span className={cn('chip', STATUS_CLS[status])}>{STATUS_LABEL[status] ?? status}</span>;

const PHASE: Record<PhaseStatus, [string, string]> = {
  open: ['باز', 'bg-[hsl(var(--success)/.15)] text-[hsl(var(--success))]'],
  soon: ['به‌زودی', 'bg-[hsl(var(--warning)/.15)] text-[hsl(var(--warning))]'],
  closed: ['بسته', 'bg-white/10 text-muted-foreground'],
};
export const PhaseChip = ({ s }: { s: PhaseStatus }) => <span className={cn('chip', PHASE[s][1])}>{s === 'open' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}{PHASE[s][0]}</span>;

export const Bar = ({ value, className }: { value: number; className?: string }) => (
  <div className={cn('bar', className)}><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
);

const hue = (s: string) => ([...s].reduce((a, c) => a + c.charCodeAt(0), 0) * 37) % 360;
export const Avatar = ({ name, size = 48 }: { name: string; size?: number }) => (
  <div className="grid shrink-0 place-items-center rounded-2xl font-black text-white shadow-lg"
    style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, hsl(${hue(name)} 70% 52%), hsl(${(hue(name) + 40) % 360} 70% 40%))` }}>
    {name.slice(0, 1)}
  </div>
);

export function Countdown({ target, label }: { target: string; label: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const e = Math.max(0, +new Date(target) - (now ?? +new Date(target)));
  const units: [string, number][] = [['روز', Math.floor(e / 864e5)], ['ساعت', Math.floor(e / 36e5) % 24], ['دقیقه', Math.floor(e / 6e4) % 60], ['ثانیه', Math.floor(e / 1e3) % 60]];
  return (
    <div>
      <div className="flex gap-2 sm:gap-3" dir="rtl">
        {units.map(([l, v]) => (
          <div key={l} className="min-w-[64px] rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 text-center backdrop-blur sm:min-w-[78px]">
            <div className="text-2xl font-black tabular-nums sm:text-3xl">{now == null ? '—' : fa(v, 0)}</div>
            <div className="text-xs text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

export const Empty = ({ icon, title, desc, children }: { icon: ReactNode; title: string; desc?: string; children?: ReactNode }) => (
  <div className="glass flex flex-col items-center gap-3 px-6 py-14 text-center">
    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">{icon}</div>
    <h3 className="text-lg font-bold">{title}</h3>
    {desc && <p className="max-w-md text-sm leading-7 text-muted-foreground">{desc}</p>}
    {children}
  </div>
);
