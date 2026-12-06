import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@project/components/lib/utils';
import { SCALES, fa, levelOf, pctOf, type Metric } from '../lib/levels';
import { Bar } from './bits';

/** Level-by-level criteria checklist for a TRL or MRL assessment. */
export function CriteriaMatrix({ metric, checks, onChange, disabled }: { metric: Metric; checks: string[]; onChange?: (c: string[]) => void; disabled?: boolean }) {
  const [open, setOpen] = useState<number | null>(Math.min(levelOf(metric, checks), SCALES[metric].length - 1));
  const set = new Set(checks);
  const toggle = (k: string) => {
    if (disabled || !onChange) return;
    const n = new Set(set); n.has(k) ? n.delete(k) : n.add(k); onChange([...n]);
  };
  const lv = levelOf(metric, checks), pct = pctOf(metric, checks);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3 text-sm">
        <span>سطح حاصل: <b className="text-primary">{fa(lv, 0)}</b></span>
        <Bar value={pct} className="flex-1" />
        <span className="tabular-nums">{fa(pct)}٪</span>
      </div>
      {SCALES[metric].map((l, i) => {
        const done = l.criteria.filter((_, j) => set.has(`${i}.${j}`)).length;
        const full = done === l.criteria.length;
        return (
          <div key={i} className={cn('rounded-xl border transition', full ? 'border-[hsl(var(--success)/.35)] bg-[hsl(var(--success)/.05)]' : 'border-white/[0.07]')}>
            <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center gap-3 p-3 text-right">
              <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-black', full ? 'bg-[hsl(var(--success))] text-background' : 'bg-muted')}>{fa(i + 1, 0)}</span>
              <span className="flex-1 font-semibold">{l.title}</span>
              <span className={cn('chip', full ? 'text-[hsl(var(--success))]' : done ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')}>{fa(done, 0)}/{fa(l.criteria.length, 0)}</span>
              <ChevronDown className={cn('h-4 w-4 transition', open === i && 'rotate-180')} />
            </button>
            {open === i && (
              <div className="space-y-2 border-t border-white/[0.06] p-3">
                <p className="text-sm leading-7 text-muted-foreground">{l.desc}</p>
                {l.criteria.map((c, j) => {
                  const k = `${i}.${j}`, on = set.has(k);
                  return (
                    <button type="button" key={k} disabled={disabled} onClick={() => toggle(k)}
                      className={cn('flex w-full items-start gap-3 rounded-lg p-2 text-right text-sm transition', !disabled && 'hover:bg-white/5', on && 'bg-primary/5')}>
                      <span className={cn('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border', on ? 'border-primary bg-primary text-primary-foreground' : 'border-white/20')}>{on && <Check className="h-3.5 w-3.5" />}</span>
                      <span className="leading-6">{c}</span>
                    </button>
                  );
                })}
                <div className="rounded-lg bg-white/[0.03] p-2 text-xs leading-6 text-muted-foreground">📎 {l.evidence.join(' · ')}<br />⚠️ {l.mistake}</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
