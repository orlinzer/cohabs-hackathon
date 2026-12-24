#!/bin/sh
# DESC: Validate POSIX shell syntax (and shellcheck if installed) across run.sh and scripts/*.sh
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

sh -n "$ROOT_DIR/run.sh"
for script in "$ROOT_DIR/scripts"/*.sh; do
  [ -e "$script" ] || continue
  sh -n "$script"
done

if command -v shellcheck >/dev/null 2>&1; then
  shellcheck "$ROOT_DIR/run.sh" "$ROOT_DIR/scripts"/*.sh
else
  echo "Note: shellcheck not installed; ran POSIX syntax checks only."
fi

echo "SUCCESS: All shell scripts passed validation."
