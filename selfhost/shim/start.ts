// Self-host replacement for the zitejs/start pieces MVPCup uses.
import { QueryClient } from '@tanstack/react-query';
import { createRouter, type AnyRoute } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';

export type ZiteRouterContext = { queryClient: QueryClient; user: null };

const STATUS: Record<string, number> = { BAD_REQUEST: 400, UNAUTHORIZED: 401, FORBIDDEN: 403, NOT_FOUND: 404, CONFLICT: 409, RATE_LIMITED: 429 };
export class ZiteError extends Error {
  code: string; status: number;
  constructor(code: string | { code: string; message: string; userFacingMessage?: string }, message?: string) {
    const o = typeof code === 'string' ? { code, message: message ?? code } : code;
    super(o.userFacingMessage ?? o.message);
    this.code = o.code; this.status = STATUS[o.code] ?? 500;
  }
}

export function createZiteRouter<T extends AnyRoute>({ routeTree, defaultPreload }: { routeTree: T; defaultPreload?: 'intent' | false }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });
  const router = createRouter({ routeTree, context: { queryClient, user: null }, defaultPreload, scrollRestoration: true, defaultPreloadStaleTime: 0 });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}
// publicFn is rewritten to createServerFn by scripts/prepare.mjs; this stub only satisfies the import.
export const publicFn = () => { throw new Error('publicFn should have been rewritten at build time'); };
