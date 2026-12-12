import { createRootRouteWithContext, HeadContent, Outlet, Scripts, useRouterState } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import type { ZiteRouterContext } from 'zitejs/start';
import { Toaster } from '@project/components/ui/sonner';
import appCss from '../index.css?url';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { MobileTabBar } from '../components/MobileTabBar';

function Shell() {
  const stage = useRouterState({ select: s => s.location.pathname.startsWith('/stage') });
  if (stage) return <Outlet />;
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1"><Outlet /></main>
      <div className="pb-20 lg:pb-0"><SiteFooter /></div>
      <MobileTabBar />
    </div>
  );
}

const FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%232563eb'/%3E%3Cstop offset='1' stop-color='%23f59e0b'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='48' height='48' rx='12' fill='%230f172a'/%3E%3Cpath d='M27.5 6 12 27h10l-2.5 15L36 20H25.5L27.5 6Z' fill='url(%23g)'/%3E%3C/svg%3E";

export const Route = createRootRouteWithContext<ZiteRouterContext>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: '#f7f9fc' },
      { title: 'MVPCup | رقابت ملی MVP استارتاپ‌ها' },
      { name: 'description', content: 'MVPCup.ir — رقابت ۳۲ تیم استارتاپی با ارزیابی TRL و MRL، داوری مستقل و ارائه حضوری فینالیست‌ها.' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }, { rel: 'icon', type: 'image/svg+xml', href: FAVICON }, { rel: 'apple-touch-icon', href: FAVICON }],
  }),
  component: Shell,
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        <NavigationProgress />
        {children}
        <Toaster position="bottom-left" richColors />
        <Scripts />
      </body>
    </html>
  );
}

// The bar appears at once and creeps towards the end while the page loads, so opacity and width each get their own timing.
const PHASE_CLASSES = {
  idle: 'scale-x-0 opacity-0 [transition:none]',
  running: 'scale-x-90 opacity-100 [transition:transform_8s_cubic-bezier(0.1,0.7,0.3,1),opacity_150ms]',
  done: 'scale-x-100 opacity-0 [transition:transform_200ms_ease-out,opacity_300ms_ease-out_200ms]',
} as const;

/** A thin bar while a click's next page loads, since the current page stays on screen until it's ready. */
function NavigationProgress() {
  const navigating = useRouterState({ select: state => state.status === 'pending' });
  const [phase, setPhase] = useState<keyof typeof PHASE_CLASSES>('idle');

  useEffect(() => {
    if (navigating) {
      // A click during the last bar's fade starts a new bar from empty, rather than shrinking the full one.
      setPhase(current => (current === 'done' ? 'idle' : current));
      // A quick navigation finishes before the bar would appear, so it never flickers.
      const show = setTimeout(() => setPhase('running'), 150);
      return () => clearTimeout(show);
    }
    setPhase(current => (current === 'running' ? 'done' : 'idle'));
    // Long enough for the done transition: 200 ms to fill, then a 300 ms fade.
    const hide = setTimeout(() => setPhase('idle'), 500);
    return () => clearTimeout(hide);
  }, [navigating]);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary motion-reduce:[transition:none] ${PHASE_CLASSES[phase]}`}
    />
  );
}
