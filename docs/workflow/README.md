# Workflow & Conventions

- [SDLC & Cumulative Change-Control Workflow](./sdlc.md) — Mandatory 11-step sequence (Branch from `dev` -> Plan -> Requirements -> Design -> Implementation -> Tests -> Verification Logs -> Merge to `dev` / `main` only when deploy needed) modeled on `linzer-examples-ffapp`.
- [Git Branching & AI Agent Workflow](./git-branching.md) — Mandatory `dev` -> `feature/*` / `bugfix/*` -> `dev` -> `main` (deploy only) flow and auto-loaded agent instruction files.
- [Scripts Convention (`./run.sh` & `scripts/`)](./scripts-convention.md) — POSIX command runner pattern adopted from `linzer-examples-ffapp`.
- [Workspace Agent Rules](../../AGENTS.md) — Always-on rules, coding standards, Next.js 16 invariants, and verification commands.
