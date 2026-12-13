#!/bin/sh
# DESC: Run typecheck, lint, unit tests, and build
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

npm run verify
echo "SUCCESS: Application verification passed."
