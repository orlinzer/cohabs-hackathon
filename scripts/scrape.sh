#!/bin/sh
# DESC: Run the on-demand supermarket scraper and update PostgreSQL catalog
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

export DATABASE_URL="${DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/cohabs_hackathon}"
npm --prefix "$ROOT_DIR/cohab-hackathon-scriper" run scrape -- "$@"
