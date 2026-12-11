#!/bin/sh
# DESC: Build Docker Compose images across submodules
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

docker compose "$@" build
