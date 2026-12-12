# Git Branching & PR-Only AI Agent Workflow — Cohabs Pantry

This guide defines the **mandatory PR-only Git branching and deployment workflow** for **both human engineers and AI coding agents** working in `cohabs-hackathon` and its submodules (`cohab-hackathon-ui`, `cohab-hackathon-scriper`).

---

## Core Rule (TL;DR)

1. **Maintain the `main -> dev -> feature/* | bugfix/*` branch hierarchy:**
   - **`dev` always branches out from `main`** (and stays synced from `main` via PR whenever `main` receives release commits).
   - **Features:** branch `feature/<short-kebab-name>` from `dev`.
   - **Bug fixes:** branch `bugfix/<short-kebab-name>` from `dev`.
2. **Never commit, push, or merge directly onto `dev` or `main`:** Active GitHub Rulesets block direct pushes and non-PR merges on both branches for every contributor (including admins).
3. **AI Agents MUST ONLY open Pull Requests (Never Merge):** Once verified, an agent pushes its `feature/*` or `bugfix/*` branch and opens a Pull Request targeting `dev` (`gh pr create --base dev --head <branch>`) for the **repository owner** to review and merge.
4. **Only open a `dev -> main` Pull Request when deployment is needed** (merging `dev` into `main` in `cohab-hackathon-ui` automatically deploys to DigitalOcean App Platform).

```mermaid
flowchart LR
    MAIN["main (Production / Release)"] -->|"dev goes out from main\n(keep synced via PR)"| DEV["dev (Integration Branch)"]
    DEV -->|"git checkout -b feature/<name>"| FEAT["feature/<name>"]
    DEV -->|"git checkout -b bugfix/<name>"| FIX["bugfix/<name>"]
    FEAT -->|"Push branch & open PR to dev"| PRDEV["Pull Request -> dev\n(Owner Merges)"]
    FIX -->|"Push branch & open PR to dev"| PRDEV
    PRDEV -->|"Owner merges (Ruleset Enforced)"| DEV
    DEV -->|"ONLY when deploy needed:\nOpen PR -> main"| PRMAIN["Pull Request -> main\n(Owner Merges)"]
    PRMAIN -->|"Owner merges (Ruleset Enforced)"| MAIN
    MAIN -->|"cohab-hackathon-ui"| DO["DigitalOcean App Platform Deploy"]
```

---

## Step-by-Step Workflow (Humans & AI Agents)

### 1. Start a New Feature or Bugfix from `dev`

Run inside each repository (or submodule) you are modifying:

```sh
git fetch origin
git checkout dev
git pull origin dev
git checkout -b feature/my-short-feature-name   # or bugfix/my-short-fix-name
```

### 2. Complete SDLC Conflict Checks & Verify Before Opening a PR

Before writing application code or opening a Pull Request into `dev`, execute the full cumulative [11-Step SDLC Workflow](./sdlc.md):

1. Check/update **Plan** ([docs/plans/README.md](../plans/README.md)) and log in [plan-verification.md](../plans/plan-verification.md).
2. Check/update **Requirements** (`docs/requirements/*`) and log in [requirements-verification.md](../requirements/requirements-verification.md).
3. Check/update **Design** (`docs/design/*`, `docs/adr/*`) and log in [design-verification.md](../design/design-verification.md).
4. Implement changes, add/update tests, run verification gates from the parent workspace root, confirm zero contradictions with old requirements, and log results in [implementation-verification.md](../design/implementation-verification.md):

```sh
./run.sh validate-sh
./run.sh test
```

If you changed Drizzle schemas or PostgreSQL queries in `cohab-hackathon-ui`, also run `npm --prefix cohab-hackathon-ui run test:integration` with Postgres running.

### 3. Push the Feature/Bugfix Branch & Create a Pull Request into `dev`

Commit all verified changes on your `feature/*` or `bugfix/*` branch, push **only that branch**, and open a Pull Request for the owner to merge:

```sh
git push -u origin feature/my-short-feature-name
gh pr create --base dev --head feature/my-short-feature-name --fill
```

> **Strict Agent Rule:** AI agents must **STOP** after creating the Pull Request(s) and share the PR URL(s) with the user. **Do NOT run `gh pr merge`, `git merge dev`, `git push origin dev`, or `git push origin main`.** Also avoid committing unmerged submodule branch SHAs in parent PRs — open submodule PRs and wait for the owner to merge submodule PRs into `dev` before updating submodule pointers on parent `dev` (via a parent PR).

### 4. Promote `dev` -> `main` (Only When Deployment Is Needed)

When a cloud deployment or release promotion is explicitly requested, run the workspace release PR helper (which opens `dev -> main` PRs across `cohab-hackathon-ui`, `cohab-hackathon-scriper`, and `cohabs-hackathon` whenever `origin/dev` is ahead of `origin/main`, without merging):

```sh
./run.sh pr-dev-to-main --dry-run
./run.sh pr-dev-to-main --title "Release vX.Y.Z"
./run.sh pr-dev-to-main --only ui
```

- **UI Deployment Trigger:** Once the owner merges the `dev -> main` PR in `cohab-hackathon-ui`, [`deploy.yml`](../../cohab-hackathon-ui/.github/workflows/deploy.yml) runs migrations, tests, lint, `next build`, and deploys to DigitalOcean App Platform (`https://cohabs-hackathon-2dp2h.ondigitalocean.app`).
- **Workspace / Scraper CI:** Merging `dev -> main` in parent `cohabs-hackathon` or `cohab-hackathon-scriper` runs their `ci.yml` verification workflows.

---

## GitHub Server-Side Branch Protection / Rulesets (Active)

All three repositories are **Public** with active GitHub Rulesets (`Protect dev and main (PR-only)`) enforcing Pull-Request-only changes on both `dev` and `main` for **every contributor (including admins — zero bypass actors)**:

| Repository | Ruleset ID | Target Branches | Enforced Rules | Bypass Actors |
| --- | --- | --- | --- | --- |
| `orlinzer/cohabs-hackathon` | `29294276` | `refs/heads/main`, `refs/heads/dev` | `pull_request`, `non_fast_forward`, `deletion` | `[]` (None) |
| `orlinzer/cohab-hackathon-ui` | `29294280` | `refs/heads/main`, `refs/heads/dev` | `pull_request`, `non_fast_forward`, `deletion` | `[]` (None) |
| `orlinzer/cohab-hackathon-scriper` | `29294281` | `refs/heads/main`, `refs/heads/dev` | `pull_request`, `non_fast_forward`, `deletion` | `[]` (None) |

`required_approving_review_count` is set to `0` so the solo repository owner (`orlinzer`) can review and merge Pull Requests directly on GitHub while still blocking all direct pushes, force pushes, branch deletions, and non-PR merges across every contributor.

---

## How All AI Agents Automatically Remember This Rule

Every major AI coding tool reads repo-level instruction files at startup. To guarantee zero drift across sessions and agents, the exact same PR-only mandate lives in all auto-loaded agent entry points:

| Tool / Agent | Auto-Loaded Instruction File | Scope |
| --- | --- | --- |
| **Antigravity (`always_on` Rules)** | [`.agents/rules/git-branching.md`](../../.agents/rules/git-branching.md), [`.agents/rules/sdlc-workflow.md`](../../.agents/rules/sdlc-workflow.md) | Parent workspace & submodules |
| **Antigravity / Codex / Cursor / Windsurf** | [`AGENTS.md`](../../AGENTS.md) | Parent workspace |
| **UI Submodule Agents** | [`cohab-hackathon-ui/AGENTS.md`](../../cohab-hackathon-ui/AGENTS.md) | `cohab-hackathon-ui` submodule |
| **Scraper Submodule Agents** | [`cohab-hackathon-scriper/AGENTS.md`](../../cohab-hackathon-scriper/AGENTS.md) | `cohab-hackathon-scriper` submodule |
| **Claude Code** | [`CLAUDE.md`](../../CLAUDE.md) | Parent workspace & submodules |
| **GitHub Copilot** | [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) | Parent workspace & submodules |
