import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { fa } from '../../lib/levels';

/** Presentation / Q&A countdown for the stage host. */
export function TimerCard({ icons }: { icons: { Play: LucideIcon; Pause: LucideIcon } }) {
  const [end, setEnd] = useState<number | null>(null);
  const [label, setLabel] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const r = end ? Math.max(0, Math.round((end - now) / 1000)) : null;
  const start = (sec: number, l: string) => { setEnd(Date.now() + sec * 1000); setLabel(l); };
  const { Play, Pause } = icons;
  return (
    <div className="mt-4 rounded-2xl bg-muted/50 p-4 text-center">
      <div className="text-sm text-muted-foreground">{label || 'تایمر'}</div>
      <div className={`text-6xl font-black tabular-nums ${r != null && r < 60 ? 'text-destructive' : ''}`}>{r == null ? '--:--' : `${fa(Math.floor(r / 60), 0).padStart(2, '۰')}:${fa(r % 60, 0).padStart(2, '۰')}`}</div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button size="sm" className="grad-bg" onClick={() => start(900, 'ارائه')}><Play className="h-4 w-4" />ارائه ۱۵ دقیقه</Button>
        <Button size="sm" variant="outline" className="border-white/15" onClick={() => start(300, 'پرسش و پاسخ')}>پرسش و پاسخ ۵ دقیقه</Button>
        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setEnd(null)}><Pause className="h-4 w-4" />توقف</Button>
      </div>
    </div>
  );
}
