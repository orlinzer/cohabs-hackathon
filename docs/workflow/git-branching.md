# Git Branching & PR-Only AI Agent Workflow — Cohabs Pantry

This guide defines the **mandatory PR-only Git branching and deployment workflow** for **both human engineers and AI coding agents** working in `cohabs-hackathon`. (`cohab-hackathon-scriper` was detached in `v0.12.1`, and `cohab-hackathon-ui` was consolidated into the single repository in `v0.13.0`.)

---

## Core Rule (TL;DR)

1. **Maintain the `main -> dev -> feature/* | bugfix/*` branch hierarchy:**
   - **`dev` always branches out from `main`** (and stays synced from `main` via PR whenever `main` receives release commits).
   - **Features:** branch `feature/<short-kebab-name>` from `dev`.
   - **Bug fixes:** branch `bugfix/<short-kebab-name>` from `dev`.
2. **Never commit, push, or merge directly onto `dev` or `main`:** Active GitHub Rulesets block direct pushes and non-PR merges on both branches for every contributor (including admins).
3. **AI Agents MUST ONLY open Pull Requests (Never Merge):** Once verified, an agent pushes its `feature/*` or `bugfix/*` branch and opens a Pull Request targeting `dev` (`gh pr create --base dev --head <branch>`) for the **repository owner** to review and merge.
4. **Only open a `dev -> main` Pull Request when deployment is needed** (merging `dev` into `main` in `cohabs-hackathon` automatically deploys to DigitalOcean App Platform).
5. **Always bump the version before opening a PR to `dev`:** Run `./run.sh version-update <X.Y.Z>` so `VERSION.txt`, `package.json`, `package-lock.json`, and `GET /api/version` always identify every merged change.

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
    MAIN -.->|"deploy.yml (manually disabled post-hackathon)"| DO["Retired DO App Platform"]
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

Before writing application code or opening a Pull Request into `dev`, follow the [Two-Track SDLC Workflow](./sdlc.md) (**Track A** 11-step cumulative SDLC for features/behavioral changes; **Track B** Fast-Track for typos, docs, CI/workflow tweaks, and isolated non-behavioral fixes):

1. Check/update **Plan** ([docs/plans/README.md](../plans/README.md)) and log in [plan-verification.md](../plans/plan-verification.md) *(Track A)*.
2. Check/update **Requirements** (`docs/requirements/*`) and log in [requirements-verification.md](../requirements/requirements-verification.md) *(Track A)*.
3. Check/update **Design** (`docs/design/*`, `docs/adr/*`) and log in [design-verification.md](../design/design-verification.md) *(Track A)*.
4. Implement changes, add/update tests, run verification gates, confirm zero contradictions, and log results in [implementation-verification.md](../design/implementation-verification.md):

```sh
./run.sh validate-sh
./run.sh validate-md
./run.sh test
```

If you changed Drizzle schemas or PostgreSQL queries, also run `npm run test:integration` with Postgres running.

### 3. Bump Version, Push the Feature/Bugfix Branch & Create a Pull Request into `dev`

Before committing and opening your PR into `dev`, bump the semantic version cleanly (syncing `VERSION.txt`, `package.json`, and `package-lock.json`):

```sh
./run.sh version-update 0.X.Y
```

Then commit all verified changes on your `feature/*` or `bugfix/*` branch, push **only that branch**, and open a Pull Request for the owner to merge:

```sh
git push -u origin feature/my-short-feature-name
gh pr create --base dev --head feature/my-short-feature-name --fill
```

> **Strict Agent Rule:** AI agents must **STOP** after creating the Pull Request and share the PR URL with the user. **Do NOT run `gh pr merge`, `git merge dev`, `git push origin dev`, or `git push origin main`.**

### 4. Promote `dev` -> `main` (Only When Deployment Is Needed)

When a cloud deployment or release promotion is explicitly requested, run the release PR helper (which opens a `dev -> main` PR in `orlinzer/cohabs-hackathon` whenever `origin/dev` is ahead of `origin/main`, without merging):

```sh
./run.sh pr-dev-to-main --dry-run
./run.sh pr-dev-to-main --title "Release vX.Y.Z"
```

- **Unified CI & Disabled Release Deployment Workflow:** Pull requests and pushes to `dev`/`main` run [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml). [`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml) (which targeted the retired hackathon DigitalOcean App Platform deployment) is kept manually disabled post-hackathon (`0` cloud hosting spend). Verify local runtime release via `GET /api/version`.

---

## GitHub Server-Side Branch Protection / Rulesets (Active)

`orlinzer/cohabs-hackathon` is **Public** with an active GitHub Ruleset (`Protect dev and main (PR-only)`) enforcing Pull-Request-only changes on both `dev` and `main` for **every contributor (including admins — zero bypass actors)**:

| Repository | Ruleset ID | Target Branches | Enforced Rules | Bypass Actors |
| --- | --- | --- | --- | --- |
| `orlinzer/cohabs-hackathon` | `29294276` | `refs/heads/main`, `refs/heads/dev` | `pull_request`, `non_fast_forward`, `deletion` | `[]` (None) |

`required_approving_review_count` is set to `0` so the solo repository owner (`orlinzer`) can review and merge Pull Requests directly on GitHub while still blocking all direct pushes, force pushes, branch deletions, and non-PR merges across every contributor.

---

## How All AI Agents Automatically Remember This Rule

Every major AI coding tool reads repo-level instruction files at startup. To guarantee zero drift across sessions and agents, the exact same PR-only mandate lives in all auto-loaded agent entry points:

| Tool / Agent | Auto-Loaded Instruction File | Scope |
| --- | --- | --- |
| **Antigravity (`always_on` Rules)** | [`.agents/rules/git-branching.md`](../../.agents/rules/git-branching.md), [`.agents/rules/sdlc-workflow.md`](../../.agents/rules/sdlc-workflow.md) | Single repository (`cohabs-hackathon`) |
| **Antigravity / Codex / Cursor / Windsurf** | [`AGENTS.md`](../../AGENTS.md) | Single repository (`cohabs-hackathon`) |
| **Claude Code** | [`CLAUDE.md`](../../CLAUDE.md) | Single repository (`cohabs-hackathon`) |
| **GitHub Copilot** | [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) | Single repository (`cohabs-hackathon`) |
