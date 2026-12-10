#!/usr/bin/env bash
# MVPCup one-shot installer for Ubuntu 22.04/24.04. Run as root:
#   curl -fsSL https://raw.githubusercontent.com/armnre/mvpcup/main/selfhost/deploy/install.sh -o install.sh
#   sudo ADMIN_PASSWORD='...' DOMAIN=mvpcup.ir EMAIL=you@example.com bash install.sh
# DOMAIN/EMAIL are optional: without them the site is served over plain HTTP on the server IP.
set -euo pipefail
REPO="${REPO:-https://github.com/armnre/mvpcup.git}"
BRANCH="${BRANCH:-main}"
APP_DIR="${APP_DIR:-/opt/mvpcup}"
DOMAIN="${DOMAIN:-}"
EMAIL="${EMAIL:-}"
PORT="${PORT:-3000}"
: "${ADMIN_PASSWORD:?Set ADMIN_PASSWORD, e.g. sudo ADMIN_PASSWORD='secret' bash install.sh}"

echo "==> System packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl git nginx postgresql postgresql-contrib ca-certificates gnupg openssl
NODE_BIN=/usr/bin/node
if [ ! -x "$NODE_BIN" ] || [ "$("$NODE_BIN" -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
"$NODE_BIN" -e 'if (+process.versions.node.split(".")[0] < 22) { console.error("Node 22+ required, found " + process.version); process.exit(1) }'
# Always use the system Node 22 (ignore older nodes in /usr/local/bin or nvm)
RUN_AS="sudo -u mvpcup -H env PATH=/usr/bin:/bin"
id mvpcup >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin mvpcup

echo "==> PostgreSQL"
systemctl enable --now postgresql
DB_PASS_FILE=/etc/mvpcup.dbpass
[ -f "$DB_PASS_FILE" ] || { openssl rand -hex 24 > "$DB_PASS_FILE"; chmod 600 "$DB_PASS_FILE"; }
DB_PASS="$(cat "$DB_PASS_FILE")"
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='mvpcup'" | grep -q 1 || sudo -u postgres psql -c "CREATE USER mvpcup PASSWORD '$DB_PASS';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='mvpcup'" | grep -q 1 || sudo -u postgres psql -c "CREATE DATABASE mvpcup OWNER mvpcup;"

echo "==> Code"
git config --global --add safe.directory "$APP_DIR" 2>/dev/null || true
if [ -d "$APP_DIR/.git" ]; then git -C "$APP_DIR" fetch origin "$BRANCH"; git -C "$APP_DIR" reset --hard "origin/$BRANCH"
else git clone --branch "$BRANCH" "$REPO" "$APP_DIR"; fi
chown -R mvpcup:mvpcup "$APP_DIR"
cd "$APP_DIR/selfhost"

if [ -n "$DOMAIN" ]; then URL="https://$DOMAIN"; SECURE=true; else URL="http://$(curl -fs4 https://ifconfig.me || hostname -I | awk '{print $1}')"; SECURE=false; fi
cat > .env <<ENV
DATABASE_URL=postgres://mvpcup:$DB_PASS@127.0.0.1:5432/mvpcup
ZITE_ADMIN_PASSWORD=$ADMIN_PASSWORD
ZITE_APP_URL=$URL
COOKIE_SECURE=$SECURE
PORT=$PORT
HOST=127.0.0.1
${KAVENEGAR_API_KEY:+KAVENEGAR_API_KEY=$KAVENEGAR_API_KEY}
${KAVENEGAR_TEMPLATE:+KAVENEGAR_TEMPLATE=$KAVENEGAR_TEMPLATE}
ENV
chmod 600 .env; chown mvpcup:mvpcup .env

echo "==> Build"
$RUN_AS npm ci --no-audit --no-fund || $RUN_AS npm install --no-audit --no-fund
$RUN_AS npm run build

echo "==> Service (node: $NODE_BIN $("$NODE_BIN" -v))"
cat > /etc/systemd/system/mvpcup.service <<UNIT
[Unit]
Description=MVPCup web app
After=network.target postgresql.service
[Service]
User=mvpcup
WorkingDirectory=$APP_DIR/selfhost
EnvironmentFile=$APP_DIR/selfhost/.env
ExecStart=$NODE_BIN server.mjs
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable mvpcup && systemctl restart mvpcup

echo "==> Nginx"
SERVER_NAME="${DOMAIN:-$(echo "$URL" | sed 's#http://##')}"
[ -n "$DOMAIN" ] && SERVER_NAME="$DOMAIN www.$DOMAIN"
cat > /etc/nginx/sites-available/mvpcup <<NGX
server {
  listen 80;
  server_name $SERVER_NAME;
  client_max_body_size 20m;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_read_timeout 60s;
  }
}
NGX
# remove stale config (older installer used default_server, which clashes with nginx's default site)
rm -f /etc/nginx/sites-enabled/mvpcup
for f in $(grep -rl "default_server" /etc/nginx/sites-enabled/ 2>/dev/null || true); do sed -i 's/ default_server//g' "$f"; done
ln -sf /etc/nginx/sites-available/mvpcup /etc/nginx/sites-enabled/mvpcup
nginx -t && systemctl reload nginx
command -v ufw >/dev/null && ufw status | grep -q active && ufw allow 'Nginx Full' || true

if [ -n "$DOMAIN" ] && [ -n "$EMAIL" ]; then
  echo "==> HTTPS (Let's Encrypt)"
  apt-get install -y certbot python3-certbot-nginx
  certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos -m "$EMAIL" --redirect || certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "$EMAIL" --redirect || echo "certbot failed: check that DNS for $DOMAIN points to this server, then rerun: certbot --nginx -d $DOMAIN"
fi

sleep 2
curl -fsS -o /dev/null -w "Health check: HTTP %{http_code}\n" "http://127.0.0.1:$PORT/" || journalctl -u mvpcup -n 40 --no-pager
echo "Done. Open $URL  (admin: $URL/admin, username: admin)"
