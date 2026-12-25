---
trigger: always_on
description: Two-Track SDLC workflow (Track A 11-step SDLC for features/behavioral changes; Track B Fast-Track for docs/chores/CI tweaks; PR-only, never merge directly) for cohabs-hackathon.
---

# Two-Track SDLC Workflow Rule (Always On)

Single source of truth: [AGENTS.md](../../AGENTS.md) and [docs/workflow/sdlc.md](../../docs/workflow/sdlc.md).

- **Track A (Full 11-Step SDLC):** For new features or schema/API/auth/RBAC/behavioral changes — check/update Plan -> Requirements -> Design (with verification logs) -> Implement -> Test -> log Implementation verification -> bump version -> open PR to `dev`.
- **Track B (Fast-Track):** For typos, docs, CI/workflow tweaks, and isolated non-behavioral fixes — branch from `dev` -> edit -> verify (`./run.sh validate-sh && ./run.sh validate-md && ./run.sh test`) -> log a row in `docs/design/implementation-verification.md` -> bump patch version -> open PR to `dev`.
- **Never merge PRs or push directly to `dev` or `main`.**
