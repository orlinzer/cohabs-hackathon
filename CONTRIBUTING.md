# Contributing

Thank you for contributing to **Cohabs Meetups (`cohabs-hackathon`)**.

## Quick Start

1. Read [docs/workflow/sdlc.md](./docs/workflow/sdlc.md) (**Track A** 11-step SDLC vs. **Track B** Fast-Track) and [docs/workflow/git-branching.md](./docs/workflow/git-branching.md) (PR-only ruleset).
2. Enable local hooks once per clone: `./run.sh git-hooks-init`.
3. Branch from `dev` (`feature/<name>` or `bugfix/<name>`), verify locally (`./run.sh validate-sh`, `./run.sh validate-md`, `./run.sh test`), bump the version with `./run.sh version-update <X.Y.Z>`, and open a PR targeting `dev`.
4. Never push or merge directly into `dev` or `main` — only the repository owner merges PRs.

For security reports, see [SECURITY.md](./SECURITY.md).
