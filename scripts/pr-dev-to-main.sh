#!/bin/sh
# DESC: Open release Pull Requests from dev to main (UI, scraper, parent)
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"
TODAY="$(date +%Y-%m-%d)"

DRY_RUN=0
TARGET="all"
TITLE="release: promote dev to main (${TODAY})"

print_usage() {
  cat <<'EOF'
Usage: ./run.sh pr-dev-to-main [options] [ui|scraper|parent|all]

Open Pull Requests from dev -> main for repositories whose origin/dev has
commits ahead of origin/main. Never auto-merges any Pull Request.

Options:
  --dry-run         Preview which repositories would open or skip PRs
  --only <target>   One of: all (default), ui, scraper, parent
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
    --only)
      if [ $# -lt 2 ]; then
        echo "Error: --only requires a target (all|ui|scraper|parent)." >&2
        exit 1
      fi
      TARGET="$2"
      shift 2
      ;;
    --title)
      if [ $# -lt 2 ]; then
        echo "Error: --title requires a non-empty string." >&2
        exit 1
      fi
      TITLE="$2"
      shift 2
      ;;
    ui|scraper|parent|all)
      TARGET="$1"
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

case "$TARGET" in
  all|ui|scraper|parent) ;;
  *)
    echo "Error: Invalid target '$TARGET'. Expected all, ui, scraper, or parent." >&2
    exit 1
    ;;
esac

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: GitHub CLI (gh) is required to open Pull Requests." >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Error: gh is not authenticated. Run 'gh auth login' first." >&2
  exit 1
fi

open_release_pr() {
  label="$1"
  repo_dir="$2"
  repo_slug="$3"

  if [ ! -d "$repo_dir/.git" ] && [ ! -f "$repo_dir/.git" ]; then
    echo "[skip] $label ($repo_slug): git repository not found at $repo_dir."
    return 0
  fi

  git -C "$repo_dir" fetch origin dev main --quiet

  ahead="$(git -C "$repo_dir" rev-list --count origin/main..origin/dev)"
  if [ "$ahead" -eq 0 ]; then
    echo "[skip] $label ($repo_slug): origin/dev has no commits ahead of origin/main."
    return 0
  fi

  existing="$(gh pr list -R "$repo_slug" --base main --head dev --state open --json url --jq '.[0].url // empty')"
  if [ -n "$existing" ]; then
    echo "[exists] $label ($repo_slug): $existing"
    return 0
  fi

  if [ "$DRY_RUN" -eq 1 ]; then
    echo "[dry-run] Would open dev -> main PR on $repo_slug ($ahead commits ahead): $TITLE"
    return 0
  fi

  commits="$(git -C "$repo_dir" log --oneline -n 30 origin/main..origin/dev)"
  deploy_note=""
  if [ "$label" = "cohab-hackathon-ui" ]; then
    deploy_note="
Merging this PR into \`main\` triggers \`.github/workflows/deploy.yml\` and DigitalOcean App Platform deployment."
  fi

  pr_body="$(printf "Promotes %s verified commit(s) from \`dev\` to \`main\` in \`%s\`.\n%s\n\n### Commits included (\`origin/main..origin/dev\`)\n\`\`\`\n%s\n\`\`\`\n\n> **PR-Only Policy:** Opened automatically without merging. Review and merge when ready to publish.\n" "$ahead" "$repo_slug" "$deploy_note" "$commits")"

  pr_url="$(gh pr create -R "$repo_slug" --base main --head dev --title "$TITLE" --body "$pr_body")"
  echo "[created] $label ($repo_slug): $pr_url"
}

if [ "$TARGET" = "all" ] || [ "$TARGET" = "ui" ]; then
  open_release_pr "cohab-hackathon-ui" "$ROOT_DIR/cohab-hackathon-ui" "orlinzer/cohab-hackathon-ui"
fi

if [ "$TARGET" = "all" ] || [ "$TARGET" = "scraper" ]; then
  open_release_pr "cohab-hackathon-scriper" "$ROOT_DIR/cohab-hackathon-scriper" "orlinzer/cohab-hackathon-scriper"
fi

if [ "$TARGET" = "all" ] || [ "$TARGET" = "parent" ]; then
  open_release_pr "cohabs-hackathon" "$ROOT_DIR" "orlinzer/cohabs-hackathon"
fi
