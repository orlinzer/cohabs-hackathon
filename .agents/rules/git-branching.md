---
trigger: always_on
description: Mandatory Git branching workflow (dev -> feature/* or bugfix/* -> dev -> main only for deploy) for cohabs-hackathon and its submodules.
---

# Mandatory Git Branching Workflow

Before writing code, editing docs, or committing changes in `cohabs-hackathon`, `cohab-hackathon-ui`, or `cohab-hackathon-scriper`:

1. **Always branch from `dev`:**
   - New features -> `feature/<short-kebab-name>`
   - Bug fixes -> `bugfix/<short-kebab-name>`
   - Never commit new work directly onto `main` or `dev`.
2. **Verify before merging:**
   - Run `./run.sh validate-sh` and `./run.sh test` (and `npm --prefix cohab-hackathon-ui run test:integration` for DB changes).
3. **Merge back into `dev`:**
   - When finished, merge the `feature/*` or `bugfix/*` branch back into `dev` (`git checkout dev && git merge --no-ff <branch>`), delete the temporary branch, and push `origin dev`.
4. **Gate `main` strictly for deployments:**
   - **Only merge `dev` into `main` when a production deployment or release promotion is explicitly needed.** Pushing `cohab-hackathon-ui` `main` triggers an automatic DigitalOcean App Platform deployment.

Full guide: [docs/workflow/git-branching.md](../../docs/workflow/git-branching.md)
