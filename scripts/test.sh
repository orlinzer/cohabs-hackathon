#!/bin/sh
# DESC: Run typecheck, lint, unit tests, and build in UI submodule
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

for repo in cohab-hackathon-ui; do
  echo "=== Verifying ${repo} ==="
  npm --prefix "$ROOT_DIR/${repo}" run verify
done

echo "SUCCESS: UI submodule verified."
