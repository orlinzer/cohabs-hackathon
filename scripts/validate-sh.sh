#!/bin/sh
# DESC: Validate POSIX shell syntax across run.sh and scripts/*.sh
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

sh -n "$ROOT_DIR/run.sh"
for script in "$ROOT_DIR/scripts"/*.sh; do
  [ -e "$script" ] || continue
  sh -n "$script"
done

echo "SUCCESS: All shell scripts passed POSIX syntax validation."
