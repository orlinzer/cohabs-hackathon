# Project Scripts Convention (`./run.sh` & `scripts/`)

Following `linzer-examples-ffapp`, developers, CI workflows, and AI agents interact with operational commands through one consistent POSIX wrapper: **`./run.sh <command> [args...]`** (while Node application scripts live separately in **`app-scripts/*.mjs`**).

---

## Design Rules

1. **Clear Directory Separation (`scripts/` vs `app-scripts/`):** Operational CLI commands live as POSIX `scripts/*.sh` (discovered automatically by `./run.sh`), while Next.js/Postgres Node scripts (`migrate.mjs`, `build-seed-from-mock.mjs`) live in `app-scripts/`.
2. **Single Entry Point:** Running `./run.sh` or `./run.sh help` scans `scripts/*.sh` and prints every command alongside its `# DESC:` metadata line.
3. **POSIX `/bin/sh` + `set -eu`:** Every script uses `#!/bin/sh` and `set -eu`, avoiding bashisms so it works uniformly across Linux, Alpine, and macOS.
4. **Directory-Independent `ROOT_DIR`:** Every script computes `ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"` dynamically.
5. **Validation:** Run `./run.sh validate-sh` after adding or modifying any script.

## Authoring Template

```sh
#!/bin/sh
# DESC: Brief one-line description of what this command does
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

# Implement command logic here
```
