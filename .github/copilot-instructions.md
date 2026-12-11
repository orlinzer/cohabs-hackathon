# GitHub Copilot Instructions — `cohabs-hackathon`

Follow [AGENTS.md](../AGENTS.md) and [docs/workflow/git-branching.md](../docs/workflow/git-branching.md) across `cohabs-hackathon`, `cohab-hackathon-ui`, and `cohab-hackathon-scriper`.

## Mandatory Git Branching Workflow
- Start every new feature or bugfix by branching from `dev` into `feature/<short-name>` or `bugfix/<short-name>`.
- After running `./run.sh validate-sh` and `./run.sh test`, merge the finished branch back into `dev` and push `origin dev`.
- Merge `dev` into `main` **only when deployment is needed** (pushing `cohab-hackathon-ui` `main` automatically deploys to DigitalOcean App Platform).
