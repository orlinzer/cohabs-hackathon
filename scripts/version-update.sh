#!/bin/sh
# DESC: Sync VERSION.txt, package.json, package-lock.json, and README release badge to a semantic version
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
RAW_VERSION="${1:-}"

if [ -z "$RAW_VERSION" ]; then
  echo "Usage: ./run.sh version-update <version>" >&2
  exit 1
fi

NEW_VERSION="${RAW_VERSION#v}"
NEW_VERSION="${NEW_VERSION#V}"

if ! printf "%s" "$NEW_VERSION" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.-]+)?$'; then
  echo "Error: Invalid semantic version '${RAW_VERSION}'. Expected X.Y.Z." >&2
  exit 1
fi

printf "%s\n" "$NEW_VERSION" > "$ROOT_DIR/VERSION.txt"

if command -v node >/dev/null 2>&1; then
  ROOT_DIR="$ROOT_DIR" NEW_VERSION="$NEW_VERSION" node -e '
    const fs = require("node:fs");
    const path = require("node:path");
    const rootDir = process.env.ROOT_DIR;
    const version = process.env.NEW_VERSION;

    const pkgPath = path.join(rootDir, "package.json");
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      pkg.version = version;
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
    }

    const lockPath = path.join(rootDir, "package-lock.json");
    if (fs.existsSync(lockPath)) {
      const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
      lock.version = version;
      if (lock.packages && lock.packages[""]) {
        lock.packages[""].version = version;
      }
      fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n");
    }

    const readmePath = path.join(rootDir, "README.md");
    if (fs.existsSync(readmePath)) {
      const readme = fs.readFileSync(readmePath, "utf8");
      const updated = readme
        .replace(/Version v[0-9]+\.[0-9]+\.[0-9]+(?:[.-][0-9A-Za-z.-]+)?/g, `Version v${version}`)
        .replace(/Release-v[0-9]+\.[0-9]+\.[0-9]+(?:[.-][0-9A-Za-z.-]+)?/g, `Release-v${version}`);
      if (updated !== readme) {
        fs.writeFileSync(readmePath, updated);
      }
    }
  '
fi

echo "Updated VERSION.txt, package.json, package-lock.json, and README.md badge to ${NEW_VERSION}"
