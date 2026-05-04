#!/usr/bin/env sh
set -e
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$HERE"
if [ ! -f .env ]; then
  echo "No .env here. Copy env.example to .env and set BEDROCK_API_KEY (see README-TEAM.md)."
  exit 1
fi
export NODE_ENV=production
export PORT="${PORT:-3000}"
echo "Starting Prompt Coach at http://localhost:${PORT} ..."
exec node run.cjs
