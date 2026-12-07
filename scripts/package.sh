#!/usr/bin/env bash
# Builds an organization's Microsoft Teams app package for Presently.
#
# Usage:   ./scripts/package.sh <entra-client-id> [company-name] [site-url]
# Example: ./scripts/package.sh 00000000-0000-0000-0000-000000000000 "Contoso"
#          ./scripts/package.sh 00000000-0000-0000-0000-000000000000 "Contoso" https://presently.contoso.com
#
# site-url is where the web/ folder is served. It defaults to the shared deployment
# (https://webtechbilisim.github.io/teams-presently); pass your own URL if you host a fork.
# The client ID is written into the tab URLs (?clientId=...), so the site itself needs no
# per-organization configuration.
#
# Environment:
#   TEAMS_APP_ID  Keep the same Teams app ID across releases (needed to ship updates).
#   APP_VERSION   Manifest version, e.g. 1.0.1. Teams only installs an update when it is higher.
#
# Works on Linux, macOS and Windows (Git Bash). The zip is made with `zip`, Python or PowerShell,
# whichever is available.
set -euo pipefail

DEFAULT_SITE="https://webtechbilisim.github.io/teams-presently"
CLIENT="${1:?Entra application (client) ID required}"
COMPANY="${2:-Contoso}"
SITE="${3:-$DEFAULT_SITE}"

[[ "$CLIENT" =~ ^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$ ]] \
  || { echo "Client ID must be a GUID, got: $CLIENT" >&2; exit 1; }
case "$SITE" in
  https://*) ;;
  http://*) echo "Site URL must use HTTPS" >&2; exit 1 ;;
  *) SITE="https://$SITE" ;;
esac
SITE="${SITE%/}"
HOST="${SITE#https://}"; HOST="${HOST%%/*}"

new_uuid() {
  if [ -r /proc/sys/kernel/random/uuid ]; then cat /proc/sys/kernel/random/uuid
  elif command -v uuidgen >/dev/null 2>&1; then uuidgen
  elif command -v python3 >/dev/null 2>&1; then python3 -c 'import uuid; print(uuid.uuid4())'
  elif command -v python >/dev/null 2>&1; then python -c 'import uuid; print(uuid.uuid4())'
  elif command -v powershell.exe >/dev/null 2>&1; then powershell.exe -NoProfile -Command '[guid]::NewGuid().ToString()'
  else echo "Cannot generate a UUID: set TEAMS_APP_ID" >&2; exit 1
  fi | tr -d '\r' | tr 'A-Z' 'a-z'
}
APPID="${TEAMS_APP_ID:-$(new_uuid)}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/build"
rm -rf "$OUT" && mkdir -p "$OUT/pkg"

sed -e "s#{{BASE_URL}}#$SITE#g" -e "s#{{HOST_DOMAIN}}#$HOST#g" -e "s#{{AAD_CLIENT_ID}}#$CLIENT#g" \
    -e "s#{{TEAMS_APP_ID}}#$APPID#g" -e "s#{{COMPANY_NAME}}#$COMPANY#g" \
    "$ROOT/appPackage/manifest.json" > "$OUT/pkg/manifest.json"

if [ -n "${APP_VERSION:-}" ]; then
  [[ "$APP_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "APP_VERSION must look like 1.2.3" >&2; exit 1; }
  sed -i.bak -E "s#(\"version\":[[:space:]]*)\"[0-9]+\.[0-9]+\.[0-9]+\"#\1\"$APP_VERSION\"#" "$OUT/pkg/manifest.json"
  rm -f "$OUT/pkg/manifest.json.bak"
fi
VERSION="$(sed -nE 's#.*"version":[[:space:]]*"([0-9.]+)".*#\1#p' "$OUT/pkg/manifest.json" | head -1)"

cp "$ROOT/appPackage/color.png" "$ROOT/appPackage/outline.png" "$ROOT/appPackage/tr.json" "$OUT/pkg/"

FILES=(manifest.json tr.json color.png outline.png)
ZIP="$OUT/presently-teams.zip"
(
  cd "$OUT/pkg"
  if command -v zip >/dev/null 2>&1; then
    zip -q "$ZIP" "${FILES[@]}"
  elif command -v python3 >/dev/null 2>&1 || command -v python >/dev/null 2>&1; then
    PY="$(command -v python3 || command -v python)"
    "$PY" -c 'import sys, zipfile
with zipfile.ZipFile(sys.argv[1], "w", zipfile.ZIP_DEFLATED) as z:
    for f in sys.argv[2:]: z.write(f, f)' ../presently-teams.zip "${FILES[@]}"
  elif command -v powershell.exe >/dev/null 2>&1; then
    powershell.exe -NoProfile -Command "Compress-Archive -Force -Path manifest.json,tr.json,color.png,outline.png -DestinationPath ..\\presently-teams.zip"
  else
    echo "No zip tool found (install zip, Python or PowerShell)" >&2; exit 1
  fi
)

echo "Teams package: $ZIP"
echo "Teams app ID:  $APPID   (export TEAMS_APP_ID=$APPID to reuse it for updates)"
echo "Version:       $VERSION   (export APP_VERSION=x.y.z to ship an update)"
echo "Site:          $SITE"
echo
echo "Entra app redirect URIs (Single-page application platform):"
echo "  $SITE/redirect.html"
echo "  brk-multihub://$HOST"
