#!/bin/sh
# DESC: Start PostgreSQL and Cohabs Meetups app via Docker Compose
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

docker compose "$@" up -d --build --wait
