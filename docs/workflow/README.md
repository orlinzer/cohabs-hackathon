# Workflow & Conventions

- [SDLC & Cumulative Change-Control Workflow](./sdlc.md) — Two-Track Rigor (Track A: 11-step cumulative SDLC for features/behavioral changes; Track B: Fast-Track for docs/chores/CI tweaks) modeled on `linzer-examples-ffapp`.
- [Git Branching & PR-Only AI Agent Workflow](./git-branching.md) — Mandatory `dev` -> `feature/*` / `bugfix/*` -> PR to `dev` -> PR to `main` (deploy only; AI agents never merge directly) flow and auto-loaded agent instruction files.
- [Scripts Convention (`./run.sh` & `scripts/`)](./scripts-convention.md) — POSIX command runner pattern adopted from `linzer-examples-ffapp`.
- [Workspace Agent Rules](../../AGENTS.md) — Always-on rules, coding standards, Next.js 16 invariants, and verification commands.
