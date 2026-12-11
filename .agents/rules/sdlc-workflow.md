---
trigger: always_on
description: Mandatory 11-step cumulative SDLC workflow (branch from dev -> Plan -> Requirements -> Design -> Implementation -> Tests -> Verification logs -> merge to dev) modeled on linzer-examples-ffapp.
---

# Mandatory SDLC & Verification Workflow (Always On)

Before implementing **anything** in `cohabs-hackathon`, `cohab-hackathon-ui`, or `cohab-hackathon-scriper`, execute these steps in exact order (modeled on `linzer-examples-ffapp`, full guide in [docs/workflow/sdlc.md](../../docs/workflow/sdlc.md)):

1. **Branch from `dev`:** Checkout `dev`, pull latest `origin/dev`, and create `feature/<short-name>` or `bugfix/<short-name>` first. Never implement directly on `main` or `dev`.
2. **Check Plan Conflicts:** Inspect `docs/plans/README.md` against the user prompt for conflicts with goals, scope, milestones, or constraints (fix or ask clarifying questions if needed).
3. **Update Plan & Log Verification:** Update `docs/plans/README.md` if needed and log the check in `docs/plans/plan-verification.md`.
4. **Check Requirements Conflicts:** Inspect `docs/requirements/*` and the updated Plan for conflicts or gaps (fix or ask questions if needed).
5. **Update Requirements & Log Verification:** Update affected requirements (`STK`/`FR`/`NFR`/`ARC`/`TEC` + `implementation-status.md`) if needed and log the check in `docs/requirements/requirements-verification.md`.
6. **Check Design Conflicts:** Inspect `docs/design/*`, `docs/adr/*`, Requirements, and Plan for architectural, schema, API, or invariant conflicts (fix or ask questions if needed).
7. **Update Design & Log Verification:** Update `docs/design/*` / `docs/adr/*` if needed and log the check in `docs/design/design-verification.md`.
8. **Update Implementation:** Implement code changes strictly aligned with the verified Plan, Requirements, and Design.
9. **Update Tests:** Add or update unit/integration tests covering the new or fixed requirements, and run `./run.sh validate-sh` + `./run.sh test` (plus `test:integration` for DB changes).
10. **Verify Non-Contradiction & Log Results:** Confirm the implementation satisfies all new/updated requirements and contradicts zero existing requirements; sync `docs/requirements/implementation-status.md` and log exact observed verification results in `docs/design/implementation-verification.md`.
11. **Merge to `dev` (and `main` Only If Deployment Is Needed):** Merge back into `dev`, delete the temporary branch, and push `origin dev` (push submodule `dev` before parent `dev`). Only merge `dev` -> `main` when a cloud deployment or release promotion is explicitly needed.
