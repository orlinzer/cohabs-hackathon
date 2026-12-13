#!/bin/sh
# DESC: Restart the Docker Compose stack cleanly
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

sh "$ROOT_DIR/scripts/stop.sh" "$@"
sh "$ROOT_DIR/scripts/start.sh" "$@"
