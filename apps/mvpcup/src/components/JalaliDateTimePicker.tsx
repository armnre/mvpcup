import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@project/components/ui/popover';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { MONTHS, WEEKDAYS, faNum, isoToJ, jToIso, monthLength, weekdayOf, type JParts } from '../lib/jalali';

type Props = { value: string | null; onChange: (iso: string) => void; placeholder?: string };

export function JalaliDateTimePicker({ value, onChange, placeholder = 'انتخاب تاریخ و ساعت' }: Props) {
  const cur = value ? isoToJ(value) : null;
  const base = cur ?? { ...isoToJ(new Date().toISOString()), hh: 9, mm: 0 };
  const [view, setView] = useState({ jy: base.jy, jm: base.jm });
  const set = (p: Partial<JParts>) => onChange(jToIso({ ...base, ...p }));
  const shift = (d: number) => setView(v => { const m = v.jm + d; return m < 1 ? { jy: v.jy - 1, jm: 12 } : m > 12 ? { jy: v.jy + 1, jm: 1 } : { jy: v.jy, jm: m }; });
  const lead = weekdayOf(view.jy, view.jm, 1), len = monthLength(view.jy, view.jm);
  const today = isoToJ(new Date().toISOString());
  const label = cur ? `${faNum(cur.jd)} ${MONTHS[cur.jm - 1]} ${faNum(cur.jy)} — ${faNum(cur.hh, 2)}:${faNum(cur.mm, 2)}` : placeholder;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className={cn('h-10 w-full justify-start gap-2 border-border font-normal', !cur && 'text-muted-foreground')}>
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" /><span className="truncate">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-3" align="start" dir="rtl">
        <div className="mb-2 flex items-center justify-between">
          <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => shift(-1)} aria-label="ماه قبل"><ChevronRight className="h-4 w-4" /></Button>
          <div className="text-sm font-bold">{MONTHS[view.jm - 1]} {faNum(view.jy)}</div>
          <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => shift(1)} aria-label="ماه بعد"><ChevronLeft className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {WEEKDAYS.map(w => <div key={w} className="py-1 text-muted-foreground">{w}</div>)}
          {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: len }, (_, i) => {
            const d = i + 1, sel = cur && cur.jy === view.jy && cur.jm === view.jm && cur.jd === d;
            const isToday = today.jy === view.jy && today.jm === view.jm && today.jd === d;
            return (
              <button key={d} type="button" onClick={() => set({ jy: view.jy, jm: view.jm, jd: d })}
                className={cn('h-9 rounded-lg text-sm transition-colors hover:bg-muted', sel && 'bg-primary text-primary-foreground hover:bg-primary', !sel && isToday && 'ring-1 ring-primary')}>
                {faNum(d)}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-sm" dir="ltr">
          <TimeSelect max={23} v={base.hh} on={hh => set({ hh })} />:<TimeSelect max={59} step={5} v={base.mm} on={mm => set({ mm })} />
          <span className="mr-auto text-xs text-muted-foreground" dir="rtl">ساعت (تهران)</span>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TimeSelect({ max, v, on, step = 1 }: { max: number; v: number; on: (n: number) => void; step?: number }) {
  const opts = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  if (!opts.includes(v)) opts.push(v);
  return (
    <select value={v} onChange={e => on(+e.target.value)} className="h-9 rounded-md border border-border bg-background px-2 tabular-nums">
      {opts.sort((a, b) => a - b).map(n => <option key={n} value={n}>{faNum(n, 2)}</option>)}
    </select>
  );
}
