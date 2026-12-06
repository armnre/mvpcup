import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { CalendarClock, Mic2 } from 'lucide-react';
import { programQuery } from '../lib/queries';
import { fa, faDate } from '../lib/levels';
import { Avatar, Empty, PageHeader } from '../components/bits';

export const Route = createFileRoute('/program')({
  head: () => ({ meta: [{ title: 'برنامه رویداد | MVPCup' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(programQuery),
  component: Program,
});

function Program() {
  const { data } = useSuspenseQuery(programQuery);
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <PageHeader eyebrow="روز رویداد" title="برنامه ارائه حضوری" desc="هر فینالیست ۱۵ دقیقه ارائه و ۵ دقیقه پرسش و پاسخ دارد. این صفحه به‌صورت زنده به‌روز می‌شود." />
      {data.slots.length ? (
        <div className="space-y-3">
          {data.slots.map((s, i) => {
            const live = data.current === s.teamId;
            return (
              <div key={s.id} className={`glass flex items-center gap-4 p-4 ${live ? 'border-primary/60 shadow-primary/20' : ''}`}>
                <span className="w-6 text-center font-black text-muted-foreground">{fa(i + 1, 0)}</span>
                <Avatar name={s.name} size={42} />
                <div className="flex-1"><div className="font-bold">{s.name}</div><div className="text-xs text-muted-foreground">{s.domain}</div></div>
                <div className="text-left text-sm text-muted-foreground">{faDate(s.at)}</div>
                {live && <span className="chip bg-primary text-primary-foreground"><Mic2 className="h-3 w-3" />روی سن</span>}
              </div>
            );
          })}
        </div>
      ) : <Empty icon={<CalendarClock />} title="برنامه هنوز اعلام نشده" desc="پس از پایان داوری و تعیین فینالیست‌ها، ترتیب ارائه اینجا منتشر می‌شود." />}
    </div>
  );
}
