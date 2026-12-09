#!/usr/bin/env bash
# Pull the latest code, rebuild and restart. Run as root: sudo bash /opt/mvpcup/selfhost/deploy/update.sh
set -euo pipefail
APP_DIR="${APP_DIR:-/opt/mvpcup}"; BRANCH="${BRANCH:-main}"
git -C "$APP_DIR" fetch origin "$BRANCH" && git -C "$APP_DIR" reset --hard "origin/$BRANCH"
chown -R mvpcup:mvpcup "$APP_DIR"
cd "$APP_DIR/selfhost"
sudo -u mvpcup -H npm install --no-audit --no-fund
sudo -u mvpcup -H npm run build
systemctl restart mvpcup
sleep 2; curl -fsS -o /dev/null -w "Health check: HTTP %{http_code}\n" "http://127.0.0.1:$(grep -oP '^PORT=\K.*' .env || echo 3000)/"
