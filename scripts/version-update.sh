#!/bin/sh
# DESC: Update VERSION.txt with a new semantic version
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
NEW_VERSION="${1:-}"

if [ -z "$NEW_VERSION" ]; then
  echo "Usage: ./run.sh version-update <version>" >&2
  exit 1
fi

printf "%s\n" "$NEW_VERSION" > "$ROOT_DIR/VERSION.txt"
echo "Updated VERSION.txt to ${NEW_VERSION}"
