#!/usr/bin/env bash
# Pull the latest code, rebuild and restart. Run as root: sudo bash /opt/mvpcup/selfhost/deploy/update.sh
set -euo pipefail
APP_DIR="${APP_DIR:-/opt/mvpcup}"; BRANCH="${BRANCH:-main}"
git config --global --add safe.directory "$APP_DIR" 2>/dev/null || true
git -C "$APP_DIR" fetch origin "$BRANCH"; git -C "$APP_DIR" reset --hard "origin/$BRANCH"
chown -R mvpcup:mvpcup "$APP_DIR"
cd "$APP_DIR/selfhost"
RUN_AS="sudo -u mvpcup -H env PATH=/usr/bin:/bin"
$RUN_AS npm install --no-audit --no-fund
$RUN_AS npm run build
sed -i "s#^ExecStart=.*#ExecStart=/usr/bin/node server.mjs#" /etc/systemd/system/mvpcup.service
systemctl daemon-reload
systemctl restart mvpcup
sleep 2; curl -fsS -o /dev/null -w "Health check: HTTP %{http_code}\n" "http://127.0.0.1:$(grep -oP '^PORT=\K.*' .env || echo 3000)/"
