#!/bin/sh
# DESC: Print the current project version from VERSION.txt
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cat "$ROOT_DIR/VERSION.txt"
