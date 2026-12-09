// Copies the MVPCup app source from the monorepo and adapts it to plain TanStack Start.
import { cpSync, rmSync, readdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
const here = path.resolve(import.meta.dirname, '..');
const root = path.resolve(here, '..');
const app = path.join(root, 'apps/mvpcup');
for (const d of ['src', 'components']) rmSync(path.join(here, d), { recursive: true, force: true });
cpSync(path.join(app, 'src'), path.join(here, 'src'), { recursive: true });
cpSync(path.join(root, 'packages/components'), path.join(here, 'components'), { recursive: true, filter: s => !s.includes('node_modules') });
rmSync(path.join(here, 'src/routeTree.gen.ts'), { force: true });
let tw = readFileSync(path.join(app, 'tailwind.config.ts'), 'utf8');
writeFileSync(path.join(here, 'tailwind.config.ts'), tw.replace(/content:\s*\[[^\]]*\]/, "content: ['./src/**/*.{ts,tsx}', './components/**/*.{ts,tsx}']"));

const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk(path.join(here, 'src')).filter(f => /\.(ts|tsx)$/.test(f))) {
  let s = readFileSync(f, 'utf8');
  if (!s.includes('publicFn(')) continue;
  s = s.replace(/publicFn\(\{\s*method:\s*'(GET|POST)'[^}]*\}\)/g, "createServerFn({ method: '$1' })");
  s = "import { createServerFn } from '@tanstack/react-start';\n" + s;
  writeFileSync(f, s);
}
// Cookies: Secure/partitioned under HTTPS (default); plain HTTP (an IP without a certificate) needs COOKIE_SECURE=false.
const authFile = path.join(here, 'src/lib/auth.server.ts');
let auth = readFileSync(authFile, 'utf8');
auth = auth.replaceAll("secure: true, sameSite: 'none', partitioned: true", "secure: process.env.COOKIE_SECURE !== 'false', sameSite: (process.env.COOKIE_SECURE === 'false' ? 'lax' : 'none') as 'lax' | 'none', partitioned: process.env.COOKIE_SECURE !== 'false'");
writeFileSync(authFile, auth);
if (!existsSync(path.join(here, 'data/seed.json'))) console.warn('No data/seed.json: the database will start empty.');
console.log('Source prepared.');
