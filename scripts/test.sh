#!/bin/sh
# DESC: Run typecheck, lint, unit tests, and build across all submodules
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

for repo in cohab-hackathon-ui cohab-hackathon-scriper; do
  echo "=== Verifying ${repo} ==="
  npm --prefix "$ROOT_DIR/${repo}" run verify
done

echo "SUCCESS: All submodules verified."
