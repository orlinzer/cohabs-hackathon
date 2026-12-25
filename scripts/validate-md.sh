#!/bin/sh
# DESC: Validate Markdown links, anchors, stubs, private/local refs, and optional orphans/markdownlint
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
cd "$ROOT_DIR"

if command -v python3 >/dev/null 2>&1; then
    python3 - "$@" <<'PY'
import re
import sys
from pathlib import Path
from urllib.parse import unquote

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

LINK_RE = re.compile(r'\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)')
INLINE_CODE_RE = re.compile(r'`[^`]*`')
HEADING_RE = re.compile(r'^#{1,6}\s+(.+?)\s*#*\s*$')
LAN_IP_RE = re.compile(
    r'\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})\b'
)
STALE_REF_RE = re.compile(r'\bgush\b', re.I)
LOCAL_PATH_RE = re.compile(r'(file:///(?:home|Users)/[^\s\)\]>]+)')

args = sys.argv[1:]
check_orphans = False
file_args = []
for arg in args:
    if arg == "--check-orphans":
        check_orphans = True
    elif arg.endswith(".md") and Path(arg).is_file():
        file_args.append(Path(arg).resolve())

root = Path(".").resolve()

def collect_all_md():
    out = []
    for p in sorted(root.rglob("*.md")):
        rel_parts = p.relative_to(root).parts
        if any(part in SKIP_DIRS for part in rel_parts):
            continue
        out.append(p)
    return out

all_md = collect_all_md()
files = file_args if file_args else all_md

heading_cache = {}

def slugify(text):
    # Strip inline markdown links [label](url) -> label
    s = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
    # Remove backticks and emphasis markers
    s = s.replace("`", "").replace("*", "").strip().lower()
    # Keep word chars (unicode-aware), spaces, and hyphens
    s = re.sub(r'[^\w\s-]', '', s)
    # Match GitHub-Flavored Markdown: replace each space with '-' (preserving '--' from ' & ')
    s = s.strip().replace(' ', '-')
    return s

def get_headings(md_path):
    md_path = md_path.resolve()
    if md_path in heading_cache:
        return heading_cache[md_path]
    slugs = set()
    counts = {}
    in_code = False
    try:
        content = md_path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        heading_cache[md_path] = slugs
        return slugs
    for line in content.splitlines():
        if line.lstrip().startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        m = HEADING_RE.match(line)
        if not m:
            continue
        base = slugify(m.group(1))
        if not base:
            continue
        if base in counts:
            counts[base] += 1
            slugs.add(f"{base}-{counts[base]}")
        else:
            counts[base] = 0
            slugs.add(base)
    heading_cache[md_path] = slugs
    return slugs

def rel_label(p):
    return p.relative_to(root) if p.is_absolute() and p.is_relative_to(root) else p

errors = []
referenced_docs = set()

for p in files:
    rel = rel_label(p)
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

        for m in LOCAL_PATH_RE.finditer(scrubbed):
            errors.append(f"{rel}:{lineno}: hardcoded local machine path -> {m.group(1)}")

        for m in LINK_RE.finditer(scrubbed):
            raw_href = m.group(1).strip("<>")
            if raw_href.startswith(("http://", "https://", "mailto:", "file://", "tel:")):
                continue
            if raw_href.startswith(("/home/", "/Users/")):
                errors.append(f"{rel}:{lineno}: hardcoded local machine path -> {raw_href}")
                continue

            if "#" in raw_href:
                file_part, anchor = raw_href.split("#", 1)
                anchor = unquote(anchor).strip().lower()
            else:
                file_part, anchor = raw_href, ""

            if file_part:
                if "{" in file_part or "<" in file_part or file_part.startswith("$") or file_part in ("url", "URL"):
                    continue
                target = (p.parent / unquote(file_part)).resolve()
                if not target.exists():
                    errors.append(f"{rel}:{lineno}: broken relative link -> {file_part}")
                    continue
                referenced_docs.add(target)
            else:
                target = p.resolve()

            if anchor and target.is_file() and target.suffix.lower() == ".md":
                slugs = get_headings(target)
                if anchor not in slugs:
                    errors.append(f"{rel}:{lineno}: broken anchor link -> {raw_href}")

        for m in LAN_IP_RE.finditer(line):
            ip = m.group(1)
            if ip == "10.0.2.2":  # Android Emulator localhost alias
                continue
            errors.append(f"{rel}:{lineno}: hardcoded private/LAN IP -> {ip}")

        for m in STALE_REF_RE.finditer(line):
            errors.append(f"{rel}:{lineno}: stale personal remote reference -> {m.group(0)}")

if check_orphans:
    # Build reference graph across all repo docs when file args were omitted
    if file_args:
        graph_files = [p for p in files if p.exists()]
    else:
        graph_files = all_md
        referenced_docs = set()
        for gp in graph_files:
            gtext = gp.read_text(encoding="utf-8", errors="replace")
            in_code = False
            for line in gtext.splitlines():
                if line.lstrip().startswith("```"):
                    in_code = not in_code
                    continue
                if in_code:
                    continue
                scrubbed = INLINE_CODE_RE.sub("", line)
                for m in LINK_RE.finditer(scrubbed):
                    raw_href = m.group(1).strip("<>")
                    if raw_href.startswith(("http://", "https://", "mailto:", "file://", "tel:", "#")):
                        continue
                    fp = raw_href.split("#", 1)[0]
                    if not fp or "{" in fp or "<" in fp or fp.startswith("$"):
                        continue
                    t = (gp.parent / unquote(fp)).resolve()
                    if t.exists() and t != gp.resolve():
                        referenced_docs.add(t)

    for dp in graph_files:
        if not dp.is_relative_to(root):
            parts = dp.parts
        else:
            parts = dp.relative_to(root).parts
        if "docs" not in parts:
            continue
        docs_idx = parts.index("docs")
        subparts = parts[docs_idx + 1:]
        if not subparts:
            continue
        if subparts == ("README.md",):
            continue
        if subparts[0] in ("archive", "notes"):
            continue
        if dp.resolve() not in referenced_docs:
            errors.append(f"{rel_label(dp)}: orphan doc under docs/ (not linked from any Markdown file)")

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

# Strip --check-orphans before invoking markdownlint
HAS_FILES=0
for arg in "$@"; do
    case "$arg" in
        --check-orphans) ;;
        *) HAS_FILES=1 ;;
    esac
done

if command -v markdownlint >/dev/null 2>&1; then
    if [ "$HAS_FILES" -eq 1 ]; then
        set -- $(printf '%s\n' "$@" | grep -v '^--check-orphans$' || true)
        markdownlint "$@"
    else
        markdownlint "**/*.md" --ignore node_modules --ignore target --ignore .git
    fi
    echo "SUCCESS: markdownlint passed."
elif command -v markdownlint-cli2 >/dev/null 2>&1; then
    if [ "$HAS_FILES" -eq 1 ]; then
        set -- $(printf '%s\n' "$@" | grep -v '^--check-orphans$' || true)
        markdownlint-cli2 "$@"
    else
        markdownlint-cli2 "**/*.md" "#node_modules" "#target" "#.git"
    fi
    echo "SUCCESS: markdownlint-cli2 passed."
else
    echo "Note: markdownlint not installed; ran built-in hygiene checks only."
fi
