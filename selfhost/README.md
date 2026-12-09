# MVPCup — self-hosted build

This folder runs MVPCup (from `apps/mvpcup`) on your own Ubuntu server with Node.js 22 + PostgreSQL, behind Nginx.

- `scripts/prepare.mjs` copies `apps/mvpcup/src` and `packages/components` here and adapts them to plain TanStack Start.
- `shim/db.ts` stores every table in PostgreSQL (created automatically on first run; phases and scoring settings come from `data/seed.json`).
- `server.mjs` serves the built app (`npm run build`, then `npm start`).

## Install (first time)
```bash
ssh root@87.107.40.130
curl -fsSL https://raw.githubusercontent.com/armnre/mvpcup/main/selfhost/deploy/install.sh -o install.sh
sudo ADMIN_PASSWORD='YOUR_ADMIN_PASSWORD' bash install.sh
# with a domain + HTTPS (point DNS A record to the server first):
sudo ADMIN_PASSWORD='YOUR_ADMIN_PASSWORD' DOMAIN=mvpcup.ir EMAIL=you@example.com bash install.sh
```
Optional SMS (Kavenegar) for login codes: add `KAVENEGAR_API_KEY=... KAVENEGAR_TEMPLATE=...` to the command. Without it, login codes are shown on screen (demo mode).

## Update / logs / backup
```bash
sudo bash /opt/mvpcup/selfhost/deploy/update.sh
journalctl -u mvpcup -f
sudo bash /opt/mvpcup/selfhost/deploy/backup.sh
```
Admin panel: `/admin` — username `admin`, password = `ZITE_ADMIN_PASSWORD` in `/opt/mvpcup/selfhost/.env` (change it there, then `systemctl restart mvpcup`).
