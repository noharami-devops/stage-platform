#!/bin/bash
#!/usr/bin/env bash

set -Eeuo pipefail

echo "===== StageConnect Monitoring ====="

: "${NAGIOS_ADMIN_PASSWORD:?Nagios password is required}"

echo "Configuring web authentication..."

printf '%s\n' "$NAGIOS_ADMIN_PASSWORD" | \
    htpasswd -i -B -c /etc/nagios4/htpasswd.users nagiosadmin

chown root:www-data /etc/nagios4/htpasswd.users
chmod 640 /etc/nagios4/htpasswd.users

unset NAGIOS_ADMIN_PASSWORD

echo "Preparing Nagios directories..."

mkdir -p /run/nagios4
mkdir -p /var/lib/nagios4/rw
mkdir -p /var/lib/nagios4/spool/checkresults
mkdir -p /var/log/nagios4

chown -R nagios:nagios \
    /run/nagios4 \
    /var/lib/nagios4 \
    /var/log/nagios4

chgrp www-data /var/lib/nagios4/rw
chmod 2770 /var/lib/nagios4/rw
chmod 751 /var/lib/nagios4

echo "Validating Nagios configuration..."

nagios4 -v /etc/nagios4/nagios.cfg

echo "Validating Apache configuration..."

apache2ctl configtest

echo "Starting Nagios Core..."

nagios4 /etc/nagios4/nagios.cfg &
NAGIOS_PID=$!

echo "Starting Apache..."

apache2ctl -D FOREGROUND &
APACHE_PID=$!

cleanup() {
    echo "Stopping monitoring services..."
    kill "$NAGIOS_PID" "$APACHE_PID" 2>/dev/null || true
    wait 2>/dev/null || true
}

trap cleanup EXIT
trap 'exit 0' TERM INT

wait -n "$NAGIOS_PID" "$APACHE_PID"
