import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Mic2, Scale } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { judgeHomeQuery } from '../../../lib/queries';
import { fa } from '../../../lib/levels';
import { Avatar, Bar, Empty, PageHeader } from '../../../components/bits';

export const Route = createFileRoute('/_app/judge/')({
  head: () => ({ meta: [{ title: 'پنل داوری | MVPCup' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(judgeHomeQuery),
  component: JudgeHome,
  errorComponent: ({ error }) => <div className="container mx-auto max-w-xl px-4 py-16"><Empty icon={<Scale />} title="دسترسی داوری ندارید" desc={(error as Error).message} /></div>,
});

const LBL = { done: ['ثبت‌شده', 'bg-[hsl(var(--success)/.15)] text-[hsl(var(--success))]'], draft: ['پیش‌نویس', 'bg-[hsl(var(--warning)/.12)] text-[hsl(var(--warning))]'], new: ['شروع‌نشده', 'bg-muted text-muted-foreground'] } as const;

function JudgeHome() {
  const { data } = useSuspenseQuery(judgeHomeQuery);
  const done = data.teams.filter(t => t.trl === 'done' && t.mrl === 'done').length;
  const cur = data.teams.find(t => t.id === data.current);
  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('todo');
  const isDone = (t: (typeof data.teams)[number]) => t.trl === 'done' && t.mrl === 'done';
  const shown = [...data.teams].sort((a, b) => Number(isDone(a)) - Number(isDone(b))).filter(t => filter === 'all' || (filter === 'done') === isDone(t));
  const tabs = [['todo', `در انتظار (${fa(data.teams.length - done, 0)})`], ['done', `تکمیل (${fa(done, 0)})`], ['all', 'همه']] as const;
  return (
    <div className="container mx-auto px-4 py-6 sm:py-10">
      <PageHeader eyebrow="پنل داوری" title={`خوش آمدید، ${data.name}`} desc="ابتدا مستقل ارزیابی کنید؛ خودارزیابی تیم پس از ثبت رأی شما نمایش داده می‌شود.">
        <div className="glass w-full p-4 sm:w-72"><div className="mb-2 text-sm">{fa(done, 0)} از {fa(data.teams.length, 0)} تیم کامل</div><Bar value={data.teams.length ? (done / data.teams.length) * 100 : 0} /></div>
      </PageHeader>
      {cur && <div className="glass mb-6 flex items-center gap-3 border-primary/50 p-4"><Mic2 className="text-primary" /><span>تیم فعلی روی سن: <b>{cur.name}</b></span><Button asChild size="sm" className="mr-auto"><Link to="/judge/$teamId" params={{ teamId: cur.id }}>امتیازدهی</Link></Button></div>}
      {data.teams.length > 0 && <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">{tabs.map(([k, l]) => <button key={k} type="button" onClick={() => setFilter(k)} className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition ${filter === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>{l}</button>)}</div>}
      {data.teams.length && !shown.length ? <Empty icon={<Scale />} title={filter === 'todo' ? 'همه تیم‌ها را داوری کرده‌اید 🎉' : 'موردی نیست'} desc="از سایر زبانه‌ها استفاده کنید." /> : data.teams.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(t => (
            <div key={t.id} className="glass flex flex-col p-5 transition hover:-translate-y-1 hover:border-primary/30">
              <div className="flex items-center gap-3"><Avatar name={t.name} /><div><h3 className="font-bold">{t.name}</h3><span className="chip bg-primary/10 text-primary">{t.domain}</span></div></div>
              <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted-foreground">{t.description}</p>
              <div className="mt-3 flex gap-2">{(['trl', 'mrl'] as const).map(k => <span key={k} className={`chip ${LBL[t[k]][1]}`}>{k.toUpperCase()}: {LBL[t[k]][0]}</span>)}</div>
              <Button asChild variant={isDone(t) ? 'outline' : 'default'} className={`mt-4 font-bold ${isDone(t) ? '' : 'grad-bg'}`}><Link to="/judge/$teamId" params={{ teamId: t.id }}>{isDone(t) ? 'مشاهده / ویرایش' : 'امتیازدهی'}</Link></Button>
            </div>
          ))}
        </div>
      ) : <Empty icon={<Scale />} title="هنوز تیمی تخصیص نیافته" desc="پس از شروع رقابت، ادمین تیم‌ها را به شما تخصیص می‌دهد." />}
    </div>
  );
}
