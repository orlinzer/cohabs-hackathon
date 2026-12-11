# Git Branching & AI Agent Workflow — Cohabs Pantry

This guide defines the **mandatory Git branching, merge, and deployment workflow** for **both human engineers and AI coding agents** working in `cohabs-hackathon` and its submodules (`cohab-hackathon-ui`, `cohab-hackathon-scriper`).

---

## Core Rule (TL;DR)

1. **Always start every new feature or bugfix from `dev`:**
   - Features: branch `feature/<short-kebab-name>` from `dev`
   - Bug fixes: branch `bugfix/<short-kebab-name>` from `dev`
2. **Never implement features or fixes directly on `main` or `dev`.**
3. **Merge completed work back into `dev`** once verified (`./run.sh validate-sh` and `./run.sh test`).
4. **Only merge `dev` into `main` when a production deployment or release promotion is explicitly needed** (pushing `cohab-hackathon-ui` `main` automatically deploys to DigitalOcean App Platform).

```mermaid
flowchart LR
    DEV["dev (Integration Branch)"] -->|"git checkout -b feature/<name>"| FEAT["feature/<name>"]
    DEV -->|"git checkout -b bugfix/<name>"| FIX["bugfix/<name>"]
    FEAT -->|"Verify & merge back into dev"| DEV
    FIX -->|"Verify & merge back into dev"| DEV
    DEV -->|"ONLY when deployment needed"| MAIN["main (Production / Release)"]
    MAIN -->|"cohab-hackathon-ui push"| DO["DigitalOcean App Platform Deploy"]
```

---

## Step-by-Step Workflow (Humans & AI Agents)

### 1. Start a New Feature or Bugfix from `dev`

Run inside the repository (or submodule) you are modifying:

```sh
git fetch origin
git checkout dev
git pull origin dev
git checkout -b feature/my-short-feature-name   # or bugfix/my-short-fix-name
```

> **Tip for multi-submodule changes:** If your change modifies code in `cohab-hackathon-ui` or `cohab-hackathon-scriper`, create the matching `feature/<name>` or `bugfix/<name>` branch from `dev` inside that submodule first, then also branch `cohabs-hackathon` from `dev` so the parent workspace pins the updated submodule commit on `dev`.

### 2. Complete SDLC Conflict Checks & Verify Before Merging

Before writing application code or merging back into `dev`, execute the full cumulative [11-Step SDLC Workflow](./sdlc.md):

1. Check/update **Plan** ([docs/plans/README.md](../plans/README.md)) and log in [plan-verification.md](../plans/plan-verification.md).
2. Check/update **Requirements** (`docs/requirements/*`) and log in [requirements-verification.md](../requirements/requirements-verification.md).
3. Check/update **Design** (`docs/design/*`, `docs/adr/*`) and log in [design-verification.md](../design/design-verification.md).
4. Implement changes, add/update tests, run verification gates from the parent workspace root, confirm zero contradictions with old requirements, and log results in [implementation-verification.md](../design/implementation-verification.md):

```sh
./run.sh validate-sh
./run.sh test
```

If you changed Drizzle schemas or PostgreSQL queries in `cohab-hackathon-ui`, also run `npm --prefix cohab-hackathon-ui run test:integration` with Postgres running.

### 3. Merge Back into `dev` and Clean Up

Once tests pass and changes are committed on `feature/<name>` or `bugfix/<name>`:

```sh
git checkout dev
git pull origin dev
git merge --no-ff feature/my-short-feature-name
git branch -d feature/my-short-feature-name
git push origin dev
```

Push any updated submodule `dev` branches **before** committing and pushing the parent workspace `dev` branch so Git submodule pointers always resolve cleanly.

### 4. Promote `dev` -> `main` (Only When Deployment Is Needed)

Do **not** push or merge into `main` after routine work unless a live cloud deployment or release pin is needed:

- **UI Deployment Trigger:** Merging `dev` -> `main` in `cohab-hackathon-ui` triggers [`deploy.yml`](../../cohab-hackathon-ui/.github/workflows/deploy.yml), which runs migrations, tests, lint, `next build`, and deploys to DigitalOcean App Platform (`https://cohabs-hackathon-2dp2h.ondigitalocean.app`).
- **Workspace / Scraper Release Promotion:** Merging `dev` -> `main` in `cohab-hackathon-scriper` or parent `cohabs-hackathon` runs their verification CI (`ci.yml`) and locks release pins cleanly.

```sh
git checkout main
git pull origin main
git merge --no-ff dev
git push origin main
git checkout dev
```

---

## How All AI Agents Automatically Remember This Rule

Every major AI coding tool reads repo-level instruction files at startup. To guarantee zero drift across sessions and agents, the exact same branching mandate lives in all auto-loaded agent entry points:

| Tool / Agent | Auto-Loaded Instruction File | Scope |
| --- | --- | --- |
| **Antigravity (`always_on` Rule)** | [`.agents/rules/git-branching.md`](../../.agents/rules/git-branching.md) | Parent workspace & submodules |
| **Antigravity / Codex / Cursor / Windsurf** | [`AGENTS.md`](../../AGENTS.md) | Parent workspace |
| **UI Submodule Agents** | [`cohab-hackathon-ui/AGENTS.md`](../../cohab-hackathon-ui/AGENTS.md) | `cohab-hackathon-ui` submodule |
| **Scraper Submodule Agents** | [`cohab-hackathon-scriper/AGENTS.md`](../../cohab-hackathon-scriper/AGENTS.md) | `cohab-hackathon-scriper` submodule |
| **Claude Code** | [`CLAUDE.md`](../../CLAUDE.md) | Parent workspace & submodules |
| **GitHub Copilot** | [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) | Parent workspace & submodules |
