---
trigger: always_on
description: Mandatory PR-only Git branching workflow (AI agents NEVER merge into dev or main; push feature/* or bugfix/* and open a PR for the repository owner to merge) for cohabs-hackathon and its submodules.
---

# Mandatory PR-Only Git Branching Workflow

Before writing code, editing docs, or committing changes in `cohabs-hackathon`, `cohab-hackathon-ui`, or `cohab-hackathon-scriper`:

1. **Always branch from `dev`:**
   - New features -> `feature/<short-kebab-name>`
   - Bug fixes -> `bugfix/<short-kebab-name>`
   - **Never commit, push, or merge directly onto `main` or `dev`.**
2. **Verify before opening a Pull Request:**
   - Run `./run.sh validate-sh` and `./run.sh test` (and `npm --prefix cohab-hackathon-ui run test:integration` for DB changes).
3. **PR-Only Integration into `dev` (Do NOT Merge Yourself):**
   - Push only your `feature/*` or `bugfix/*` branch (`git push -u origin <branch>`).
   - **Open a Pull Request targeting `dev`** (`gh pr create --base dev --head <branch>`) and send the PR URL(s) to the repository owner.
   - **AI agents are strictly forbidden from merging PRs or running `git merge` into `dev` or `main` — only the human repository owner merges PRs.**
4. **Gate `main` strictly for deployments (via PR from `dev`):**
   - When deployment or release promotion is explicitly needed, **open a Pull Request from `dev` targeting `main`** (`gh pr create --base main --head dev`) for the owner to merge. Pushing `cohab-hackathon-ui` `main` triggers DigitalOcean App Platform deployment.

Full guide: [docs/workflow/git-branching.md](../../docs/workflow/git-branching.md)
