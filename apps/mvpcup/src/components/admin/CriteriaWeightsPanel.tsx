import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { cn } from '@project/components/lib/utils';
import { saveCriteriaWeights } from '../../lib/admin.functions';
import { METRIC_NAMES, SCALES, fa, parseWeights, weightOf, type Metric } from '../../lib/levels';
import type { D } from './panels';

type Map = Record<Metric, Record<string, number>>;

function fullMap(raw: string | null): Map {
  const w = parseWeights(raw), out: Map = { TRL: {}, MRL: {} };
  (['TRL', 'MRL'] as Metric[]).forEach(m => SCALES[m].forEach((l, i) => l.criteria.forEach((_, j) => { out[m][`${i}.${j}`] = weightOf(w, m, `${i}.${j}`); })));
  return out;
}

export function CriteriaWeightsPanel({ d }: { d: D }) {
  const qc = useQueryClient();
  const [map, setMap] = useState<Map>(() => fullMap(d.settings.criteriaWeights));
  const [metric, setMetric] = useState<Metric>('TRL');
  const save = useMutation({
    mutationFn: () => saveCriteriaWeights({ data: map }),
    onSuccess: () => { toast.success('امتیاز سنجه‌ها ذخیره شد'); return qc.invalidateQueries(); },
    onError: e => toast.error(e.message),
  });
  const total = useMemo(() => Object.values(map[metric]).reduce((a, b) => a + b, 0), [map, metric]);
  const setW = (k: string, v: number) => setMap(p => ({ ...p, [metric]: { ...p[metric], [k]: Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0)) } }));
  const reset = () => setMap(p => ({ ...p, [metric]: Object.fromEntries(Object.keys(p[metric]).map(k => [k, 1])) }));
  const wT = d.settings.weightTrl, wM = d.settings.weightMrl, sum = wT + wM || 1;

  return (
    <div className="space-y-5">
      <div className="glass p-5 md:p-6">
        <h2 className="text-lg font-black">امتیاز و وزن هر سنجه کجا تعیین می‌شود؟</h2>
        <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
          <Step n="۱" t="امتیاز هر سنجه" d="در همین صفحه: برای هر سنجه در هر سطح TRL و MRL یک امتیاز (پیش‌فرض ۱) تعیین کنید." />
          <Step n="۲" t="درصد هر معیار" d="درصد TRL یا MRL = مجموع امتیاز سنجه‌های تأییدشده ÷ مجموع امتیاز همه سنجه‌ها." />
          <Step n="۳" t="وزن TRL و MRL" d={`در تب «موتور داوری»: الان TRL ${fa((wT / sum) * 100, 0)}٪ و MRL ${fa((wM / sum) * 100, 0)}٪ از امتیاز نهایی، و خودارزیابی ${fa(d.settings.weightSelf, 0)}٪.`} />
        </div>
      </div>

      <div className="glass p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-xl border border-border bg-card p-1">
            {(['TRL', 'MRL'] as Metric[]).map(m => (
              <button key={m} type="button" onClick={() => setMetric(m)} className={cn('rounded-lg px-4 py-2 text-sm font-bold transition', metric === m ? 'grad-bg text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}>
                {m} · {METRIC_NAMES[m]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip bg-muted tabular-nums">مجموع امتیاز {metric}: {fa(total)}</span>
            <Button variant="outline" size="sm" className="border-border" onClick={reset}><RotateCcw className="h-4 w-4" />همه = ۱</Button>
            <Button size="sm" className="grad-bg" disabled={save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" />{save.isPending ? 'در حال ذخیره…' : 'ذخیره'}</Button>
          </div>
        </div>
        <div className="space-y-3">
          {SCALES[metric].map((l, i) => {
            const lvl = l.criteria.reduce((a, _, j) => a + (map[metric][`${i}.${j}`] ?? 1), 0);
            return (
              <div key={i} className="rounded-xl border border-border">
                <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 px-3 py-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-xs font-black text-primary">{fa(i + 1, 0)}</span>
                  <span className="min-w-0 flex-1 font-bold">{l.title}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{fa(lvl)} امتیاز · {fa(total ? (lvl / total) * 100 : 0)}٪</span>
                </div>
                <div className="divide-y divide-border">
                  {l.criteria.map((c, j) => {
                    const k = `${i}.${j}`, v = map[metric][k] ?? 1;
                    return (
                      <div key={k} className="flex items-center gap-3 px-3 py-2 text-sm">
                        <span className="min-w-0 flex-1 leading-6">{c}</span>
                        <span className="hidden w-14 text-left text-xs tabular-nums text-muted-foreground sm:block">{fa(total ? (v / total) * 100 : 0)}٪</span>
                        <Input type="number" min={0} max={100} step={0.5} value={v} onChange={e => setW(k, parseFloat(e.target.value))} className="h-9 w-20 text-center tabular-nums" aria-label={`امتیاز: ${c}`} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs leading-6 text-muted-foreground">سطح هر تیم همچنان بر اساس تکمیل همه سنجه‌های هر سطح محاسبه می‌شود؛ امتیازها فقط روی درصد و رتبه‌بندی اثر دارند. تغییرات بلافاصله در رتبه‌بندی، کارنامه تیم‌ها و صفحه داوری اعمال می‌شود.</p>
      </div>
    </div>
  );
}

const Step = ({ n, t, d }: { n: string; t: string; d: string }) => (
  <div className="rounded-xl bg-muted/50 p-4">
    <div className="flex items-center gap-2 font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{n}</span>{t}</div>
    <p className="mt-2 leading-6 text-muted-foreground">{d}</p>
  </div>
);
