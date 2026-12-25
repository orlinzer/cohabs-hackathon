---
trigger: always_on
description: Mandatory PR-only Git branching workflow (AI agents NEVER merge into dev or main; push feature/* or bugfix/* and open a PR for the repository owner to merge) for cohabs-hackathon.
---

# PR-Only Git Branching Rule (Always On)

Single source of truth: [AGENTS.md](../../AGENTS.md) and [docs/workflow/git-branching.md](../../docs/workflow/git-branching.md).

- Branch from `dev` (`feature/<short-name>` or `bugfix/<short-name>`). Never commit, push, or merge directly onto `dev` or `main`.
- Bump version via `./run.sh version-update <X.Y.Z>` before opening a PR to `dev`.
- Push only your branch and open a PR (`gh pr create --base dev --head <branch>`). **AI agents MUST NOT merge PRs — only the human owner merges.**
- Open a `dev -> main` PR (`./run.sh pr-dev-to-main`) only when explicitly requested.
