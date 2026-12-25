# Software Development Lifecycle (SDLC) Workflow — Cohabs Pantry

This document defines the **Two-Track Software Development Lifecycle (SDLC) & Change-Control Workflow** for **Cohabs Meetups (`cohabs-hackathon`)**, modeled on `linzer-examples-ffapp`.

Every **human engineer** and **AI coding agent** follows the track matching change risk:

## Two-Track Rigor

| Track | When to Use | Required Steps |
| --- | --- | --- |
| **Track A — Full 11-Step SDLC** | New features, schema/API/auth/RBAC/matching changes, behavioral updates | Execute all 11 cumulative steps below and update all 4 verification logs |
| **Track B — Fast-Track** | Typos, doc hygiene, CI/workflow tweaks, isolated non-behavioral fixes | Branch from `dev` -> implement -> run `./run.sh validate-sh && ./run.sh validate-md && ./run.sh test` -> log a concise row in [implementation-verification.md](../design/implementation-verification.md) -> bump patch version -> open PR to `dev` |

---

## 1. Track A — Mandatory 11-Step Cumulative Change Workflow

```mermaid
flowchart LR
    B["1. Branch from dev\nfeature/* | bugfix/*"] --> CP["2. Check Conflicts vs. Plan"]
    CP --> UP["3. Update Plan +\nplan-verification.md"]
    UP --> CR["4. Check Conflicts vs.\nRequirements & Plan"]
    CR --> UR["5. Update Requirements +\nrequirements-verification.md"]
    UR --> CD["6. Check Conflicts vs.\nDesign, Req & Plan"]
    CD --> UD["7. Update Design +\ndesign-verification.md"]
    UD --> IMP["8. Update Implementation"]
    IMP --> TST["9. Update & Run Tests"]
    TST --> VER["10. Verify Non-Contradiction +\nimplementation-verification.md"]
    VER --> BUMP["11a. Bump Version\n(./run.sh version-update)"]
    BUMP --> PR["11b. Push Branch & Open PR to dev\n(Owner Merges; PR -> main Only for Deploy)"]
```

### Exact Sequential Checklist

Before writing or changing application code:

1. **Branch from `dev`:**
   - Checkout `dev`, pull latest `origin/dev`, and create `feature/<short-kebab-name>` or `bugfix/<short-kebab-name>` (see [git-branching.md](./git-branching.md)). Never work directly on `main` or `dev`.
2. **Check Plan Conflicts:**
   - Inspect [docs/plans/README.md](../plans/README.md) against the user prompt to determine whether goals, scope, milestones, or constraints are affected and whether any conflict arises. If conflicting or ambiguous, resolve cleanly or ask the user clarifying questions first.
3. **Update the Plan & Log Verification:**
   - Update [docs/plans/README.md](../plans/README.md) if needed, and log your Plan conflict-check entry in [docs/plans/plan-verification.md](../plans/plan-verification.md).
4. **Check Requirements Conflicts (vs. Requirements & Plan):**
   - Inspect [`docs/requirements/`](../requirements/README.md) (`STK-*`, `FR-*`, `NFR-*`, `ARC-*`, `TEC-*`) and the updated Plan to confirm whether the requested behavior fits existing requirements or introduces a contradiction. Resolve or ask the user if needed.
5. **Update Requirements & Log Verification:**
   - Update affected requirement rows (`stakeholder-requirements.md`, `functional-requirements.md`, `non-functional-requirements.md`, `architectural-technical-requirements.md`) and [implementation-status.md](../requirements/implementation-status.md), and log your conflict & traceability check in [docs/requirements/requirements-verification.md](../requirements/requirements-verification.md).
6. **Check Design Conflicts (vs. Design, Requirements & Plan):**
   - Inspect [`docs/design/`](../design/README.md) (`system-architecture.md`, `data-and-storage.md`, `api-and-integrations.md`) and [`docs/adr/`](../adr/README.md) against Requirements and Plan to verify schemas, APIs, security/RBAC rules, Next.js 16 invariants, and module contracts remain conflict-free.
7. **Update Design & Log Verification:**
   - Update relevant Design docs (and add/update ADRs if an architectural decision changes), and log the `100%` requirements-to-design check in [docs/design/design-verification.md](../design/design-verification.md).
8. **Update Implementation:**
   - Implement the feature or bugfix strictly adhering to the locked Plan, Requirements, and Design specs.
9. **Update & Run Tests:**
   - Add or update unit, integration, and verification tests covering the new or fixed requirements, then run `./run.sh validate-sh`, `./run.sh validate-md`, and `./run.sh test` (plus `npm run test:integration` for DB changes).
10. **Verify Non-Contradiction & Log Implementation Verification:**
    - Confirm the implementation satisfies every new/updated requirement **and does not contradict or regress any prior requirements**, sync `Status` in [docs/requirements/implementation-status.md](../requirements/implementation-status.md), and record exact verified test/build results in [docs/design/implementation-verification.md](../design/implementation-verification.md).
11. **Bump Semantic Version, Push Feature Branch & Open a Pull Request into `dev` (AI Agents MUST NOT Merge):**
    - Before creating a PR from `feature/*` or `bugfix/*` to `dev`, run `./run.sh version-update <X.Y.Z>` to bump and sync `VERSION.txt`, `package.json`, and `package-lock.json`.
    - Push only your verified `feature/*` or `bugfix/*` branch (`git push -u origin <branch>`) and open a Pull Request targeting `dev` (`gh pr create --base dev --head <branch>`) for the **repository owner** to review and merge. Never push or merge directly into `dev` or `main`. Only open a `dev -> main` PR (`./run.sh pr-dev-to-main`) when release promotion is explicitly needed.

---

## 2. Verification Documents & Cumulative Gates

Every Track A SDLC layer has a dedicated verification document that MUST be updated to record conflict checks and observed results:

| SDLC Stage | Authoritative Suite | Verification Document (Required Log) | Gate Criteria |
| --- | --- | --- | --- |
| **1. Planning** | [`docs/plans/README.md`](../plans/README.md) | [docs/plans/plan-verification.md](../plans/plan-verification.md) | `0` goal/scope/constraint conflicts; clear milestone impact logged. |
| **2. Requirements** | [`docs/requirements/README.md`](../requirements/README.md) | [docs/requirements/requirements-verification.md](../requirements/requirements-verification.md) | `0` duplicate IDs, `0` conflicts with `STK`/`FR`/`NFR`/`ARC`/`TEC`/Plan, `100%` traceability. |
| **3. Design** | [`docs/design/README.md`](../design/README.md), [`docs/adr/`](../adr/README.md) | [docs/design/design-verification.md](../design/design-verification.md) | `100%` requirement coverage across Design & ADRs; `0` contradictions with Requirements or Plan. |
| **4–5. Implementation & Tests** | `src/`, `drizzle/`, `app-scripts/`, `./run.sh` | [docs/design/implementation-verification.md](../design/implementation-verification.md) | All tests/builds pass (`./run.sh validate-sh`, `./run.sh validate-md`, `./run.sh test`), `0` broken links, `0` contradictions with existing requirements. |

---

## 3. Conflict Resolution & Question Policy

- **Fix Cleanly When Unambiguous:** If updating a plan, requirement, design spec, or test reveals a formatting mismatch, stale cross-reference, missing index entry, or straightforward conflict with one clear intended resolution, fix it directly and log the fix in the corresponding verification file.
- **Stop & Ask When Ambiguous or Contradictory:** If the user prompt conflicts with a locked constraint (e.g., removing auth routes, weakening `orlinzer@gmail.com` owner RBAC, calling external supermarket APIs from the UI, or changing scope guardrails) or introduces an underspecified product choice, **pause before implementing** and ask concise clarifying questions so Plan, Requirements, and Design stay accurate.
- **Never Silently Diverge:** Never patch code first and leave stale docs behind. Always keep Plan -> Requirements -> Design -> Implementation -> Tests synchronized.
