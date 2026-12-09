#!/usr/bin/env bash
# Daily database backup (keeps 14 days). Add to cron: 0 3 * * * /opt/mvpcup/selfhost/deploy/backup.sh
set -euo pipefail
mkdir -p /var/backups/mvpcup
sudo -u postgres pg_dump -Fc mvpcup > "/var/backups/mvpcup/mvpcup-$(date +%F).dump"
find /var/backups/mvpcup -name '*.dump' -mtime +14 -delete
