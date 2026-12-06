import { createFileRoute } from '@tanstack/react-router';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { SearchCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { trackStatus } from '../lib/public.functions';
import { PageHeader, StatusChip } from '../components/bits';

export const Route = createFileRoute('/track')({
  head: () => ({ meta: [{ title: 'پیگیری وضعیت | MVPCup' }] }),
  component: Track,
});

function Track() {
  const [code, setCode] = useState('');
  const m = useMutation({ mutationFn: () => trackStatus({ data: { code } }), onError: e => toast.error(e.message) });
  return (
    <div className="container mx-auto max-w-xl px-4 py-16">
      <PageHeader eyebrow="پیگیری" title="وضعیت پیش‌ثبت‌نام" desc="کد پیگیری‌ای که پس از ثبت دریافت کرده‌اید را وارد کنید." />
      <form className="glass flex gap-2 p-4" onSubmit={e => { e.preventDefault(); if (code.trim()) m.mutate(); }}>
        <Input value={code} onChange={e => setCode(e.target.value)} placeholder="PR-1001" dir="ltr" className="text-left" />
        <Button type="submit" disabled={m.isPending} className="grad-bg font-bold"><SearchCheck className="h-4 w-4" />بررسی</Button>
      </form>
      {m.isSuccess && (
        <div className="glass mt-4 p-5">
          {m.data ? <div className="flex items-center justify-between"><span>تیم «<b>{m.data.name}</b>»</span><StatusChip status={m.data.status} /></div>
            : <span className="text-muted-foreground">کدی با این مشخصات یافت نشد.</span>}
        </div>
      )}
    </div>
  );
}
