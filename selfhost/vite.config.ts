import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import path from 'node:path';

const r = (p: string) => path.resolve(import.meta.dirname, p);
export default defineConfig({
  resolve: {
    alias: [
      { find: /^zitejs\/db$/, replacement: r('shim/db.ts') },
      { find: /^zitejs\/start$/, replacement: r('shim/start.ts') },
      { find: /^@project\/components\/(.*)$/, replacement: r('components') + '/$1' },
      { find: /^@\/(.*)$/, replacement: r('src') + '/$1' },
    ],
  },
  ssr: { external: ['pg'] },
  plugins: [tanstackStart({ srcDirectory: 'src' }), viteReact()],
});
