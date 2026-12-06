import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Search, Users } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { galleryQuery } from '../lib/queries';
import { DOMAINS, fa } from '../lib/levels';
import { Avatar, Empty, PageHeader } from '../components/bits';

export const Route = createFileRoute('/teams')({
  head: () => ({ meta: [{ title: 'گالری تیم‌ها | MVPCup' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(galleryQuery),
  component: Gallery,
});

function Gallery() {
  const { data } = useSuspenseQuery(galleryQuery);
  const [q, setQ] = useState('');
  const [dom, setDom] = useState('');
  const list = data.filter(t => (!dom || t.domain === dom) && (t.name + t.description).includes(q));
  return (
    <div className="container mx-auto px-4 py-12">
      <PageHeader eyebrow="گالری" title="تیم‌های رقابت" desc={`${fa(data.length, 0)} تیم تأییدشده که رضایت انتشار عمومی داده‌اند.`}>
        <div className="relative w-full sm:w-72"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="جستجوی تیم..." className="pr-9" /></div>
      </PageHeader>
      <div className="mb-6 flex flex-wrap gap-2">
        {['', ...DOMAINS].map(d => (
          <button key={d} onClick={() => setDom(d)} className={`chip border px-3 py-1.5 transition ${dom === d ? 'border-primary bg-primary text-primary-foreground' : 'border-white/10 hover:border-primary/40'}`}>{d || 'همه'}</button>
        ))}
      </div>
      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.04 }}
              className="glass glass-hover group flex flex-col p-5 transition hover:-translate-y-1 hover:border-primary/30">
              <div className="flex items-center gap-3"><Avatar name={t.name} /><div><h3 className="font-bold">{t.name}</h3><span className="chip bg-primary/10 text-primary">{t.domain}</span></div></div>
              <p className="mt-4 flex-1 text-sm leading-7 text-muted-foreground">{t.description}</p>
              {t.mvpLink && <a href={t.mvpLink} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">مشاهده محصول<ExternalLink className="h-3.5 w-3.5" /></a>}
            </motion.div>
          ))}
        </div>
      ) : <Empty icon={<Users />} title="تیمی یافت نشد" desc="فیلتر یا جستجو را تغییر دهید." />}
    </div>
  );
}
