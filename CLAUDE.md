# Claude Code Instructions — `cohabs-hackathon`

Read [AGENTS.md](./AGENTS.md) and [docs/workflow/git-branching.md](./docs/workflow/git-branching.md) before modifying code in this repository or its submodules (`cohab-hackathon-ui`, `cohab-hackathon-scriper`).

## Mandatory Git Branching Rule
- **Always branch from `dev` to `feature/<short-name>` or `bugfix/<short-name>`** for every feature or bugfix.
- Never commit feature or bugfix work directly onto `main` or `dev`.
- Once verified (`./run.sh validate-sh` and `./run.sh test`), **merge the branch back into `dev`** and push `origin dev`.
- **Only merge `dev` into `main` when deployment is needed** (pushing `cohab-hackathon-ui` `main` triggers DigitalOcean App Platform deploy).

See [AGENTS.md](./AGENTS.md) for all Next.js 16, DigitalOcean Dev DB, owner RBAC, and verification invariants.
