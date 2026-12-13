# Claude Code Instructions — `cohabs-hackathon`

Read [AGENTS.md](./AGENTS.md), [docs/workflow/sdlc.md](./docs/workflow/sdlc.md), and [docs/workflow/git-branching.md](./docs/workflow/git-branching.md) before implementing **anything** in this single-repository workspace (`cohabs-hackathon`).

## Mandatory 11-Step Cumulative SDLC & PR-Only Workflow
Modeled on `linzer-examples-ffapp`, execute these steps in exact order on every feature or bugfix:
1. Checkout a new branch from `dev`: `feature/<short-name>` or `bugfix/<short-name>` (**never commit, push, or merge directly on `main` or `dev`**).
2. Check for conflicts against the Plan ([docs/plans/README.md](./docs/plans/README.md)); resolve or ask clarifying questions if needed.
3. Update [docs/plans/README.md](./docs/plans/README.md) if needed and log in [docs/plans/plan-verification.md](./docs/plans/plan-verification.md).
4. Check for conflicts against Requirements (`docs/requirements/*`) and the Plan; resolve or ask questions if needed.
5. Update affected Requirements + `implementation-status.md` if needed and log in [docs/requirements/requirements-verification.md](./docs/requirements/requirements-verification.md).
6. Check for conflicts against Design (`docs/design/*`, `docs/adr/*`), Requirements, and Plan; resolve or ask questions if needed.
7. Update Design/ADRs if needed and log in [docs/design/design-verification.md](./docs/design/design-verification.md).
8. Update the implementation to satisfy the updated Requirements and Design.
9. Update/add tests for the new/fixed requirements and run `./run.sh validate-sh` + `./run.sh test`.
10. Verify the implementation fulfills all new requirements without contradicting any old requirements; log observed checks in [docs/design/implementation-verification.md](./docs/design/implementation-verification.md).
11. **Bump semantic version before opening PR to `dev`:** Run `./run.sh version-update <X.Y.Z>` (syncing `VERSION.txt`, `package.json`, and `package-lock.json`), commit, push only the `feature/*` or `bugfix/*` branch, and **open a Pull Request targeting `dev`** (`gh pr create --base dev --head <branch>`). **AI agents MUST NOT merge PRs or push directly to `dev` or `main` — only the human repository owner merges.** Open a `dev -> main` PR (`./run.sh pr-dev-to-main`) only when deployment is needed.

See [AGENTS.md](./AGENTS.md) for all Next.js 16, DigitalOcean Dev DB, owner RBAC, and verification invariants.
