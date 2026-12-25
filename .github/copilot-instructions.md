# GitHub Copilot Instructions — `cohabs-hackathon`

See [AGENTS.md](../AGENTS.md) for the single source of truth covering commands, Two-Track SDLC, boundaries, Next.js 16 invariants, and verification.

**Non-negotiable PR-only rule:** Always branch from `dev` (`feature/*` or `bugfix/*`), run `./run.sh validate-sh && ./run.sh validate-md && ./run.sh test`, bump the version via `./run.sh version-update <X.Y.Z>`, and open a PR targeting `dev`. **Never merge PRs or push directly to `dev` or `main` — only the human owner merges.**

Full guides: [docs/workflow/sdlc.md](../docs/workflow/sdlc.md) · [docs/workflow/git-branching.md](../docs/workflow/git-branching.md)
