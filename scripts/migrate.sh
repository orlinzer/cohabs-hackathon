#!/bin/sh
# DESC: Apply Drizzle SQL migrations (via app-scripts/migrate.mjs) to PostgreSQL
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

export DATABASE_URL="${DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/cohabs_hackathon}"
npm run db:migrate
