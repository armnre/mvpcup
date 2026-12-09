import { Link, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Menu, X, LogOut, LogIn, Home, Users, BookOpen, CalendarDays, Trophy, Search, LayoutDashboard, Gavel, ShieldCheck, UserPlus, type LucideIcon } from 'lucide-react';
import { signOut } from '../lib/auth.functions';
import { Button } from '@project/components/ui/button';
import { meQuery } from '../lib/queries';
import { LogoMark } from './Logo';

type L = { to: string; label: string; icon: LucideIcon };
const PUBLIC: L[] = [
  { to: '/', label: 'خانه', icon: Home },
  { to: '/teams', label: 'تیم‌ها', icon: Users },
  { to: '/guide', label: 'راهنما', icon: BookOpen },
  { to: '/program', label: 'برنامه', icon: CalendarDays },
  { to: '/results', label: 'نتایج', icon: Trophy },
  { to: '/track', label: 'پیگیری', icon: Search },
];

export function SiteHeader() {
  const { data: me } = useQuery(meQuery);
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const nav = useNavigate();
  const doLogout = async () => { await signOut(); qc.clear(); nav({ to: '/' }); };
  const roleLinks = [
    me?.teamId ? { to: '/dashboard', label: 'پنل تیم', icon: LayoutDashboard } : me?.signedIn ? { to: '/register', label: 'ثبت تیم', icon: UserPlus } : null,
    me?.judgeId ? { to: '/judge', label: 'داوری', icon: Gavel } : null,
    me?.admin ? { to: '/admin', label: 'مدیریت', icon: ShieldCheck } : null,
  ].filter(Boolean) as L[];

  const item = (l: L, mobile = false) => (
    <Link key={l.to} to={l.to} activeOptions={{ exact: l.to === '/' }} onClick={() => setOpen(false)}
      className={mobile ? 'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted' : 'flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground'}
      activeProps={{ className: '!text-primary bg-primary/10' }}>
      <l.icon className="h-4 w-4" />{l.label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center gap-2 px-4 sm:gap-3">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <LogoMark />
          <span className="text-xl font-black tracking-tight" dir="ltr">MVP<span className="grad-text">Cup</span></span>
        </Link>
        <nav className="mr-4 hidden flex-1 items-center gap-1 overflow-x-auto xl:flex">
          {PUBLIC.map(l => item(l))}
          <span className="mx-1 h-5 w-px bg-border" />
          {roleLinks.map(l => item(l))}
        </nav>
        <div className="mr-auto flex items-center gap-2">
          {me?.signedIn
            ? <Button variant="ghost" size="sm" onClick={doLogout}><LogOut className="h-4 w-4" /><span className="hidden sm:inline">خروج</span></Button>
            : <Button asChild variant="outline" size="sm" className="rounded-xl border-border bg-transparent"><Link to="/login"><LogIn className="h-4 w-4" />ورود</Link></Button>}
          {!me?.teamId && <Button asChild size="sm" className="grad-bg hidden rounded-full font-bold sm:inline-flex"><Link to="/register"><UserPlus className="h-4 w-4" />پیش‌ثبت‌نام</Link></Button>}
          <Button variant="ghost" size="icon" className="xl:hidden" onClick={() => setOpen(o => !o)} aria-label="منو">{open ? <X /> : <Menu />}</Button>
        </div>
      </div>
      {open && (
        <nav className="grid max-h-[70vh] grid-cols-2 gap-1 overflow-y-auto border-t border-border p-3 sm:grid-cols-3 xl:hidden">
          {[...PUBLIC, ...roleLinks].map(l => item(l, true))}
        </nav>
      )}
    </header>
  );
}
