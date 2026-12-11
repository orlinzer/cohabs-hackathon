# GitHub Copilot Instructions — `cohabs-hackathon`

Follow [AGENTS.md](../AGENTS.md), [docs/workflow/sdlc.md](../docs/workflow/sdlc.md), and [docs/workflow/git-branching.md](../docs/workflow/git-branching.md) across `cohabs-hackathon`, `cohab-hackathon-ui`, and `cohab-hackathon-scriper`.

## Mandatory Cumulative SDLC & Git Workflow (Before Implementing Anything)
1. Branch from `dev` (`feature/<short-name>` or `bugfix/<short-name>`). Never implement directly on `main` or `dev`.
2. Check & update **Plan** (`docs/plans/README.md`) -> log conflicts/checks in `docs/plans/plan-verification.md`.
3. Check & update **Requirements** (`docs/requirements/*`) -> log conflicts/checks in `docs/requirements/requirements-verification.md`.
4. Check & update **Design** (`docs/design/*`, `docs/adr/*`) -> log conflicts/checks in `docs/design/design-verification.md`.
5. Resolve any conflicts cleanly or ask clarifying questions before coding when requirements/design choices conflict.
6. Update **Implementation** + **Tests**, verify zero contradictions against prior requirements (`./run.sh validate-sh`, `./run.sh test`), and log observed results in `docs/design/implementation-verification.md`.
7. Merge back into `dev` and push `origin dev` — merge `dev` into `main` **only when deployment is needed**.
