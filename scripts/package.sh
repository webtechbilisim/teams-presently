#!/usr/bin/env bash
# Builds the Microsoft Teams app package for Presently.
#
# Usage:   ./scripts/package.sh <host-domain> <entra-client-id> [company-name]
# Example: ./scripts/package.sh presently.contoso.com 00000000-0000-0000-0000-000000000000 "Contoso"
#
# Set TEAMS_APP_ID to keep the same Teams app ID across releases (needed to ship updates).
set -euo pipefail

HOST="${1:?host domain required (without https://)}"
CLIENT="${2:?Entra application (client) ID required}"
COMPANY="${3:-Contoso}"
APPID="${TEAMS_APP_ID:-$(cat /proc/sys/kernel/random/uuid 2>/dev/null || uuidgen | tr 'A-Z' 'a-z')}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/build"
rm -rf "$OUT" && mkdir -p "$OUT/pkg"

sed -e "s#{{HOST_DOMAIN}}#$HOST#g" -e "s#{{AAD_CLIENT_ID}}#$CLIENT#g" \
    -e "s#{{TEAMS_APP_ID}}#$APPID#g" -e "s#{{COMPANY_NAME}}#$COMPANY#g" \
    "$ROOT/appPackage/manifest.json" > "$OUT/pkg/manifest.json"
cp "$ROOT/appPackage/color.png" "$ROOT/appPackage/outline.png" "$ROOT/appPackage/tr.json" "$OUT/pkg/"
(cd "$OUT/pkg" && zip -q ../presently-teams.zip manifest.json tr.json color.png outline.png)

echo "Teams package: $OUT/presently-teams.zip"
echo "Teams app ID:  $APPID   (export TEAMS_APP_ID=$APPID to reuse it for updates)"
grep -q "clientId: \"$CLIENT\"" "$ROOT/web/config.js" \
  || echo "Reminder: set clientId: \"$CLIENT\" in web/config.js before deploying the site."
