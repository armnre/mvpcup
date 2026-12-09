import { Link, useRouterState } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Home, Users, Trophy, LayoutDashboard, Gavel, ShieldCheck, LogIn, UserPlus, type LucideIcon } from 'lucide-react';
import { meQuery } from '../lib/queries';

type T = { to: string; label: string; icon: LucideIcon };

/** Thumb-reachable navigation for phones; hidden on large screens where the header shows everything. */
export function MobileTabBar() {
  const { data: me } = useQuery(meQuery);
  const path = useRouterState({ select: s => s.location.pathname });
  const tabs: T[] = [
    { to: '/', label: 'خانه', icon: Home },
    { to: '/teams', label: 'تیم‌ها', icon: Users },
    { to: '/results', label: 'نتایج', icon: Trophy },
  ];
  if (me?.admin) tabs.push({ to: '/admin', label: 'مدیریت', icon: ShieldCheck });
  if (me?.judgeId) tabs.push({ to: '/judge', label: 'داوری', icon: Gavel });
  if (me?.teamId) tabs.push({ to: '/dashboard', label: 'پنل تیم', icon: LayoutDashboard });
  else if (me?.signedIn && !me.admin && !me.judgeId) tabs.push({ to: '/register', label: 'ثبت تیم', icon: UserPlus });
  if (!me?.signedIn) tabs.push({ to: '/login', label: 'ورود', icon: LogIn });

  return (
    <nav aria-label="ناوبری اصلی" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map(t => {
          const active = t.to === '/' ? path === '/' : path.startsWith(t.to);
          return (
            <Link key={t.to} to={t.to} className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${active ? 'text-primary' : 'text-muted-foreground'}`}>
              {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
              <t.icon className="h-5 w-5" />{t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
