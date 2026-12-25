#!/bin/sh
# DESC: Validate Markdown links, stubs, stale/private refs, and optional markdownlint
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

if command -v python3 >/dev/null 2>&1; then
    python3 - "$@" <<'PY'
import re
import sys
from pathlib import Path

SKIP_DIRS = {
    ".git",
    "node_modules",
    "target",
    "build",
    "dist",
    ".next",
    "old",
    "backup",
    "storage",
    "workspace",
    ".venv",
    "vendor",
    "dist-electron",
    "dist-renderer",
    ".expo",
}

LINK_RE = re.compile(r'\[[^\]]*\]\(([^)#\s]+)')
INLINE_CODE_RE = re.compile(r'`[^`]*`')
LAN_IP_RE = re.compile(
    r'\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})\b'
)
STALE_REF_RE = re.compile(r'\bgush\b', re.I)

root = Path(".").resolve()
if len(sys.argv) > 1:
    files = [Path(arg) for arg in sys.argv[1:] if arg.endswith(".md") and Path(arg).is_file()]
else:
    files = []
    for p in sorted(root.rglob("*.md")):
        rel_parts = p.relative_to(root).parts
        if any(part in SKIP_DIRS for part in rel_parts):
            continue
        files.append(p)

errors = []
for p in files:
    rel = p.relative_to(root) if p.is_absolute() and p.is_relative_to(root) else p
    text = p.read_text(encoding="utf-8", errors="replace")
    if len(text.strip()) < 10:
        errors.append(f"{rel}: empty or stub markdown file (< 10 chars)")
        continue

    in_code = False
    for lineno, line in enumerate(text.splitlines(), 1):
        stripped = line.lstrip()
        if stripped.startswith("```"):
            in_code = not in_code
            continue
        if in_code or "validate-md: ignore-line" in line:
            continue

        scrubbed = INLINE_CODE_RE.sub("", line)
        for m in LINK_RE.finditer(scrubbed):
            href = m.group(1).strip("<>")
            if href.startswith(("http://", "https://", "mailto:", "file://", "#", "tel:")):
                continue
            if "{" in href or "<" in href or href.startswith("$") or href in ("url", "URL"):
                continue
            target = (p.parent / href).resolve()
            if not target.exists():
                errors.append(f"{rel}:{lineno}: broken relative link -> {href}")

        for m in LAN_IP_RE.finditer(line):
            ip = m.group(1)
            if ip == "10.0.2.2":  # Android Emulator localhost alias
                continue
            errors.append(f"{rel}:{lineno}: hardcoded private/LAN IP -> {ip}")

        for m in STALE_REF_RE.finditer(line):
            errors.append(f"{rel}:{lineno}: stale personal remote reference -> {m.group(0)}")

if errors:
    for err in errors:
        print(f"ERROR: {err}", file=sys.stderr)
    print(f"FAIL: Markdown hygiene check found {len(errors)} issue(s).", file=sys.stderr)
    sys.exit(1)

print(f"SUCCESS: Markdown hygiene check passed ({len(files)} file(s)).")
PY
else
    echo "Note: python3 not installed; skipping link/stub/IP Markdown checks."
fi

if command -v markdownlint >/dev/null 2>&1; then
    if [ $# -gt 0 ]; then
        markdownlint "$@"
    else
        markdownlint "**/*.md" --ignore node_modules --ignore target --ignore .git
    fi
    echo "SUCCESS: markdownlint passed."
elif command -v markdownlint-cli2 >/dev/null 2>&1; then
    if [ $# -gt 0 ]; then
        markdownlint-cli2 "$@"
    else
        markdownlint-cli2 "**/*.md" "#node_modules" "#target" "#.git"
    fi
    echo "SUCCESS: markdownlint-cli2 passed."
else
    echo "Note: markdownlint not installed; ran built-in hygiene checks only."
fi
