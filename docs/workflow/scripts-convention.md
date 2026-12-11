# Project Scripts Convention (`./run.sh` & `scripts/`)

Following `linzer-examples-ffapp`, developers, CI workflows, and AI agents interact with the parent repository through one consistent POSIX wrapper: **`./run.sh <command> [args...]`**.

---

## Design Rules

1. **Single Entry Point:** Running `./run.sh` or `./run.sh help` scans `scripts/*.sh` and prints every command alongside its `# DESC:` metadata line.
2. **POSIX `/bin/sh` + `set -eu`:** Every script uses `#!/bin/sh` and `set -eu`, avoiding bashisms so it works uniformly across Linux, Alpine, and macOS.
3. **Directory-Independent `ROOT_DIR`:** Every script computes `ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"` dynamically.
4. **Validation:** Run `./run.sh validate-sh` after adding or modifying any script.

## Authoring Template

```sh
#!/bin/sh
# DESC: Brief one-line description of what this command does
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

# Implement command logic here
```
