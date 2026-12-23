#!/usr/bin/env bash
# Post a sweep file to the site.
#   SITE_URL=https://cartelera.example.com ADMIN_TOKEN=... scripts/push.sh sweeps/2026-10-22.json
set -euo pipefail

file="${1:-}"
if [[ -z "$file" || ! -f "$file" ]]; then
  echo "usage: SITE_URL=... ADMIN_TOKEN=... $0 <file.json>" >&2
  exit 2
fi
: "${SITE_URL:?SITE_URL is not set}"
: "${ADMIN_TOKEN:?ADMIN_TOKEN is not set}"

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

status="$(curl -sS -o "$tmp" -w '%{http_code}' \
  -X POST "${SITE_URL%/}/api/ingest" \
  -H "Authorization: Bearer ${ADMIN_TOKEN}" \
  -H "Content-Type: application/json" \
  --data-binary "@${file}")"

if command -v jq >/dev/null 2>&1; then jq . "$tmp"; else cat "$tmp"; echo; fi

if [[ "$status" != "200" ]]; then
  echo "ingest failed: HTTP $status (nothing was written)" >&2
  exit 1
fi
echo "ingest ok" >&2
