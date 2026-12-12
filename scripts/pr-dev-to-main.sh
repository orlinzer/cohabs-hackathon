#!/bin/sh
# DESC: Open a release Pull Request from dev to main in cohabs-hackathon
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
REPO_SLUG="orlinzer/cohabs-hackathon"
TODAY="$(date +%Y-%m-%d)"

DRY_RUN=0
TITLE="release: promote dev to main (${TODAY})"

print_usage() {
  cat <<'EOF'
Usage: ./run.sh pr-dev-to-main [options]

Open a Pull Request from dev -> main in orlinzer/cohabs-hackathon when origin/dev
has commits ahead of origin/main. Never auto-merges any Pull Request.

Options:
  --dry-run         Preview whether a release PR would be opened or skipped
  --title <text>    Custom Pull Request title
  -h, --help        Show this help message
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --title)
      if [ $# -lt 2 ]; then
        echo "Error: --title requires a non-empty string." >&2
        exit 1
      fi
      TITLE="$2"
      shift 2
      ;;
    parent|all)
      shift
      ;;
    -h|--help)
      print_usage
      exit 0
      ;;
    *)
      echo "Error: Unknown option '$1'." >&2
      print_usage >&2
      exit 1
      ;;
  esac
done

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: GitHub CLI (gh) is required to open Pull Requests." >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Error: gh is not authenticated. Run 'gh auth login' first." >&2
  exit 1
fi

git -C "$ROOT_DIR" fetch origin dev main --quiet

ahead="$(git -C "$ROOT_DIR" rev-list --count origin/main..origin/dev)"
if [ "$ahead" -eq 0 ]; then
  echo "[skip] cohabs-hackathon ($REPO_SLUG): origin/dev has no commits ahead of origin/main."
  exit 0
fi

existing="$(gh pr list -R "$REPO_SLUG" --base main --head dev --state open --json url --jq '.[0].url // empty')"
if [ -n "$existing" ]; then
  echo "[exists] cohabs-hackathon ($REPO_SLUG): $existing"
  exit 0
fi

if [ "$DRY_RUN" -eq 1 ]; then
  echo "[dry-run] Would open dev -> main PR on $REPO_SLUG ($ahead commits ahead): $TITLE"
  exit 0
fi

commits="$(git -C "$ROOT_DIR" log --oneline -n 30 origin/main..origin/dev)"
pr_body="$(printf "Promotes %s verified commit(s) from \`dev\` to \`main\` in \`%s\`.\n\nMerging this PR into \`main\` triggers \`.github/workflows/deploy.yml\` and DigitalOcean App Platform deployment.\n\n### Commits included (\`origin/main..origin/dev\`)\n\`\`\`\n%s\n\`\`\`\n\n> **PR-Only Policy:** Opened automatically without merging. Review and merge when ready to publish.\n" "$ahead" "$REPO_SLUG" "$commits")"

pr_url="$(gh pr create -R "$REPO_SLUG" --base main --head dev --title "$TITLE" --body "$pr_body")"
echo "[created] cohabs-hackathon ($REPO_SLUG): $pr_url"
