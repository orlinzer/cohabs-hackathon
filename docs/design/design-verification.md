# Design Verification — Cohabs Pantry

This document records the **Design Verification** audit for **Cohabs Pantry — Maison Louise (`cohabs-hackathon`)**, verifying [`docs/design/`](./README.md) and [`docs/adr/`](../adr/README.md) against [`docs/requirements/`](../requirements/README.md) (`55` requirements: `8 STK`, `47` implementation IDs), [`docs/plans/`](../plans/README.md), and [`docs/workflow/sdlc.md`](../workflow/sdlc.md).

---

## 1. Verification Summary Scorecard

| Design Audit Dimension                     | Status            | Verified Result                                                                                                                                                 |
| ------------------------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Implementation Requirements Coverage**   | `Pass (100%)`     | `47 / 47` implementation requirements (`21 FR`, `11 NFR`, `7 ARC`, `8 TEC`) explicitly mapped to covering Design & ADR specifications (`0` uncovered, `0` unknown). |
| **Stakeholder Need Coverage (Transitive)** | `Pass (100%)`     | `8 / 8` stakeholder needs (`STK-001`–`STK-008`) covered end-to-end across Architecture, Data/Storage, API/Integrations, ADRs, and Workflow specs (`0` orphaned). |
| **Design Completeness (Zero Undecided)**   | `Pass (100%)`     | All Next.js 16 `cacheComponents` & `proxy.ts` rules, Drizzle schema/migrations, DigitalOcean Dev DB workarounds, owner RBAC, and scraper contracts locked.       |
| **Cross-Suite & SDLC Consistency**         | `Pass (100%)`     | Consistent across [Planning](../plans/README.md), [Requirements](../requirements/README.md), `ADR-001`–`003`, `./run.sh`, and submodule boundaries.              |

---

## 2. Implementation-Readiness Audit

| Engineering Area             | Locked Concrete Decisions Verified                                                                                                                               | Authoritative Spec |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **System & Submodule Split** | 3-repo topology (`cohabs-hackathon`, `cohab-hackathon-ui`, `cohab-hackathon-scriper`), Next.js 16 `cacheComponents: true` + `src/proxy.ts`, 12s visible-tab sync | [system-architecture.md](./system-architecture.md), [ADR-001](../adr/ADR-001-submodule-architecture.md) |
| **Data, Schema & Splitting** | 8 Postgres tables (`users`, `sessions`, `houses`, `products`, `scrape_runs`, `house_members`, `batch_items`, `batch_orders`), 3 Drizzle SQL migrations, `distributeCents` | [data-and-storage.md](./data-and-storage.md) |
| **APIs, RBAC & Scraper**     | `/api/health`, `/api/pantry/*` (`DEMO_MODE`), `/api/admin/*` + `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`), Open Prices Belgium + `offline-fixture.ts`          | [api-and-integrations.md](./api-and-integrations.md), [ADR-002](../adr/ADR-002-scraper-and-catalog-sync.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) |
| **SDLC & Automation CLI**    | POSIX `./run.sh` + `scripts/*.sh`, Docker Compose profiles, cumulative 11-step workflow, `dev -> feature/* \| bugfix/* -> PR to dev -> PR to main` (deploy only; AI agents never merge directly) | [sdlc.md](../workflow/sdlc.md), [git-branching.md](../workflow/git-branching.md), [scripts-convention.md](../workflow/scripts-convention.md) |

---

## 3. Bidirectional Requirements-to-Design Coverage (`47 / 47`)

| Requirement ID    | Parent Stakeholder(s)           | Covering Design / ADR Spec(s) | Status |
| ----------------- | ------------------------------- | ----------------------------- | ------ |
| `ARC-001`         | `STK-008`                       | [system-architecture.md](./system-architecture.md), [ADR-001](../adr/ADR-001-submodule-architecture.md) | `Covered` |
| `ARC-002`         | `STK-006`, `STK-008`            | [api-and-integrations.md](./api-and-integrations.md), [ADR-002](../adr/ADR-002-scraper-and-catalog-sync.md) | `Covered` |
| `ARC-003`         | `STK-004`, `STK-007`            | [system-architecture.md](./system-architecture.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `ARC-004`         | `STK-001`, `STK-005`, `STK-007` | [system-architecture.md](./system-architecture.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) | `Covered` |
| `ARC-005`         | `STK-002`, `STK-003`, `STK-007` | [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `ARC-006`         | `STK-002`, `STK-007`            | [system-architecture.md](./system-architecture.md) | `Covered` |
| `ARC-007`         | `STK-007`, `STK-008`            | [system-architecture.md](./system-architecture.md), [ADR-001](../adr/ADR-001-submodule-architecture.md) | `Covered` |
| `FR-ADMIN-001`    | `STK-005`                       | [api-and-integrations.md](./api-and-integrations.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) | `Covered` |
| `FR-ADMIN-002`    | `STK-005`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-ADMIN-003`    | `STK-005`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-AUTH-001`     | `STK-001`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-AUTH-002`     | `STK-001`                       | [api-and-integrations.md](./api-and-integrations.md), [system-architecture.md](./system-architecture.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) | `Covered` |
| `FR-AUTH-003`     | `STK-001`, `STK-005`            | [api-and-integrations.md](./api-and-integrations.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) | `Covered` |
| `FR-AUTH-004`     | `STK-001`, `STK-005`            | [system-architecture.md](./system-architecture.md), [api-and-integrations.md](./api-and-integrations.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) | `Covered` |
| `FR-BATCH-001`    | `STK-004`                       | [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-BATCH-002`    | `STK-004`                       | [DATA_MODEL.md](../DATA_MODEL.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-BATCH-003`    | `STK-004`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-BATCH-004`    | `STK-004`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-HOUSE-001`    | `STK-002`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-HOUSE-002`    | `STK-002`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-HOUSE-003`    | `STK-002`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-HOUSE-004`    | `STK-002`                       | [system-architecture.md](./system-architecture.md) | `Covered` |
| `FR-PANTRY-001`   | `STK-003`                       | [PRD.md](../PRD.md), [api-and-integrations.md](./api-and-integrations.md) | `Covered` |
| `FR-PANTRY-002`   | `STK-003`                       | [PRD.md](../PRD.md), [api-and-integrations.md](./api-and-integrations.md) | `Covered` |
| `FR-PANTRY-003`   | `STK-003`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `FR-PANTRY-004`   | `STK-003`                       | [data-and-storage.md](./data-and-storage.md), [PRD.md](../PRD.md) | `Covered` |
| `FR-SCRAPE-001`   | `STK-006`                       | [api-and-integrations.md](./api-and-integrations.md), [ADR-002](../adr/ADR-002-scraper-and-catalog-sync.md) | `Covered` |
| `FR-SCRAPE-002`   | `STK-006`                       | [api-and-integrations.md](./api-and-integrations.md), [data-and-storage.md](./data-and-storage.md), [ADR-002](../adr/ADR-002-scraper-and-catalog-sync.md) | `Covered` |
| `NFR-ACC-001`     | `STK-004`, `STK-007`            | [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `NFR-PERF-001`    | `STK-007`, `STK-008`            | [system-architecture.md](./system-architecture.md) | `Covered` |
| `NFR-PERF-002`    | `STK-007`, `STK-008`            | [system-architecture.md](./system-architecture.md), [ADR-002](../adr/ADR-002-scraper-and-catalog-sync.md) | `Covered` |
| `NFR-REL-001`     | `STK-007`                       | [system-architecture.md](./system-architecture.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `NFR-REL-002`     | `STK-007`                       | [system-architecture.md](./system-architecture.md), [api-and-integrations.md](./api-and-integrations.md) | `Covered` |
| `NFR-SEC-001`     | `STK-007`                       | [data-and-storage.md](./data-and-storage.md), [api-and-integrations.md](./api-and-integrations.md) | `Covered` |
| `NFR-SEC-002`     | `STK-001`, `STK-007`            | [system-architecture.md](./system-architecture.md), [api-and-integrations.md](./api-and-integrations.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) | `Covered` |
| `NFR-SEC-003`     | `STK-007`                       | [system-architecture.md](./system-architecture.md), [api-and-integrations.md](./api-and-integrations.md) | `Covered` |
| `NFR-SEC-004`     | `STK-001`, `STK-005`, `STK-007` | [api-and-integrations.md](./api-and-integrations.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md) | `Covered` |
| `NFR-UX-001`      | `STK-003`, `STK-007`            | [PRD.md](../PRD.md), [system-architecture.md](./system-architecture.md) | `Covered` |
| `NFR-UX-002`      | `STK-002`, `STK-007`            | [system-architecture.md](./system-architecture.md) | `Covered` |
| `TEC-001`         | `STK-008`                       | [scripts-convention.md](../workflow/scripts-convention.md), [system-architecture.md](./system-architecture.md) | `Covered` |
| `TEC-002`         | `STK-007`, `STK-008`            | [system-architecture.md](./system-architecture.md), [ADR-001](../adr/ADR-001-submodule-architecture.md) | `Covered` |
| `TEC-003`         | `STK-003`, `STK-008`            | [data-and-storage.md](./data-and-storage.md), [SEED_CATALOG.json](../SEED_CATALOG.json) | `Covered` |
| `TEC-004`         | `STK-007`, `STK-008`            | [system-architecture.md](./system-architecture.md), [data-and-storage.md](./data-and-storage.md) | `Covered` |
| `TEC-005`         | `STK-006`, `STK-008`            | [api-and-integrations.md](./api-and-integrations.md), [ADR-002](../adr/ADR-002-scraper-and-catalog-sync.md) | `Covered` |
| `TEC-006`         | `STK-004`, `STK-006`, `STK-008` | [system-architecture.md](./system-architecture.md), [scripts-convention.md](../workflow/scripts-convention.md) | `Covered` |
| `TEC-007`         | `STK-007`, `STK-008`            | [system-architecture.md](./system-architecture.md), [ADR-001](../adr/ADR-001-submodule-architecture.md) | `Covered` |
| `TEC-008`         | `STK-008`                       | [sdlc.md](../workflow/sdlc.md), [git-branching.md](../workflow/git-branching.md), [design-verification.md](./design-verification.md) | `Covered` |

---

## 4. Verification Change Log

| Date       | Branch / Change | Design, Requirements & Plan Conflict Check | Actions Taken |
| ---------- | --------------- | ------------------------------------------ | ------------- |
| 2026-12-11 | `feature/sdlc-workflow-and-verification-docs` | `Pass (0 conflicts)` — Checked against [system-architecture.md](./system-architecture.md), [data-and-storage.md](./data-and-storage.md), [api-and-integrations.md](./api-and-integrations.md), `ADR-001`–`003`, `47/47` requirements, and [docs/plans/README.md](../plans/README.md); zero contradictions found. | Created [design-verification.md](./design-verification.md) (`47/47` requirement coverage) and [implementation-verification.md](./implementation-verification.md); updated [docs/design/README.md](./README.md). |
| 2026-12-11 | `feature/real-auth-and-account-switcher` | `Resolved Conflict -> Updated Design` — Replaced Demo Persona Switcher + `DEMO_MODE=true` default across [system-architecture.md](./system-architecture.md), [api-and-integrations.md](./api-and-integrations.md), [ADR-003](../adr/ADR-003-admin-rbac-and-demo-mode.md), and `AGENTS.md` with credentialed auth (`DEMO_MODE=false`), `src/proxy.ts` coverage across Pantry routes, `/login?switch=1`, pure `remembered-accounts.ts` (`name`/`email` only + Forget controls), and `ensureUserLinkedMember`. | Verified `47/47` requirements remain covered with zero undecided choices. |
| 2026-12-11 | `feature/pr-only-workflow-rules` | `Pass (0 conflicts)` — Updated workflow specs ([sdlc.md](../workflow/sdlc.md), [git-branching.md](../workflow/git-branching.md)), always-on AI rules (`.agents/rules/*`), and repo `AGENTS.md`/`CLAUDE.md`/`copilot-instructions.md` to forbid direct agent merges to `dev`/`main` and require Pull Requests (`gh pr create --base dev`) for human owner review. Zero contradictions with system architecture or submodule CI triggers. | Verified `47/47` requirements remain 100% covered. |
| 2026-12-11 | `feature/github-rulesets-and-dev-from-main` | `Pass (0 conflicts)` — Checked `dev`-from-`main` branch initialization diagram and active GitHub Rulesets (`29294276`, `29294280`, `29294281`) against [system-architecture.md](./system-architecture.md) and `ADR-001`; zero architectural conflicts. | Updated [git-branching.md](../workflow/git-branching.md) and verified `47/47` requirements remain 100% covered. |
| 2026-12-11 | `feature/community-matching-spark` (`v0.4.0`) | `Pass (0 conflicts)` — Reviewed `ADR-004`, additive migration `0003_community_matching.sql`, pure `src/lib/matcher.ts`, `/api/community/*`, `/api/admin/community`, and `(community)` routes (`/matches`, `/explore`, `/my-sparks`, `/account`, `/join/[code]`) against Next.js 16 `cacheComponents: true` (`await connection()`, `<Suspense>`), `src/proxy.ts`, DigitalOcean `public`-schema `migrate.mjs`, and `cohab-hackathon-scriper` table contracts; zero conflicts found. | Added [ADR-004](../adr/ADR-004-community-matching-pivot.md) and updated [system-architecture.md](./system-architecture.md), [data-and-storage.md](./data-and-storage.md), and [api-and-integrations.md](./api-and-integrations.md). |
| 2026-12-11 | `feature/cohabs-mock-data-integration` (`v0.5.0`) | `Pass (0 conflicts)` — Reviewed `build-seed-from-mock.mjs`, batched `ensureCommunitySeeded()` (`houseCount < 20` auto-upgrade), city-scoped `GET /api/community`, global `GET /api/admin/community`, and same-city guardrails in `matcher.ts` against FK constraints (`spark_participants.member_id -> house_members.id`), `390px` UI, and `next build` bundle constraints; zero conflicts found. | Updated [data-and-storage.md](./data-and-storage.md). |
| 2026-12-11 | `feature/jury-survey-requirements` (`v0.6.0`) | `Pass (0 conflicts)` — Reviewed additive migration `0004_jury_feedback_enhancements.sql`, `DinnerKitConfig` JSONB logistics + cent-exact splitting, `socialScope` house-first filtering, `commitmentStatus` lock-in, and new `/api/community/sparks/[id]/{finalize,dinner-kit}` endpoints against Next.js 16 `cacheComponents`, DigitalOcean `public`-schema `migrate.mjs`, and `390px` mobile UX; zero conflicts found. | Updated [data-and-storage.md](./data-and-storage.md) and [api-and-integrations.md](./api-and-integrations.md). |
| 2026-12-12 | `feature/cohabs-app-native-shell` (`v0.7.0`) | `Pass (0 conflicts)` — Reviewed the 5-tab Cohabs shell routes (`/feed`, `/home`, `/chat` -> `/my-sparks`, `/matches`, `/explore?tab=...`, `/account`), `src/proxy.ts` protected matchers, `Newsreader` typography with `next/font/google`, pure `src/lib/cohabs-app-data.ts` (`import type` only), `<Suspense>` boundaries around `useSearchParams()` in `/explore`, and zero DB schema mutations; zero conflicts found. | Updated [system-architecture.md](./system-architecture.md). |
| 2026-12-12 | `feature/cohabs-perks-and-perk-events` (`v0.8.0`) | `Pass (0 conflicts)` — Reviewed pure `src/lib/cohabs-perks.ts` (22 partners + `recommendPerksForMember` with `import type` only), `/perks` route protection in `src/proxy.ts` + `<Suspense>` wrapper around `useSearchParams()`, and zero DB schema changes (reusing `createSpark`); zero conflicts found. | Updated [system-architecture.md](./system-architecture.md). |
| 2026-12-12 | `feature/full-requirements-and-hackathon-ui` (`v0.9.0`) | `Pass (0 conflicts)` — Reviewed `0005_requirements_v090.sql` additive tables (`availabilities`, `partners`) & columns against DigitalOcean `public`-schema `migrate.mjs`, server-only `@google/genai` usage (`GEMINI_API_KEY` never exposed to client), `${HACKATHON_TOKEN}` env ref in `components.json`, Next.js 16 `cacheComponents` & `<Suspense>`, and pure `src/lib/matcher.ts` (`import type` only); zero conflicts found. | Updated [system-architecture.md](./system-architecture.md), [data-and-storage.md](./data-and-storage.md), and [api-and-integrations.md](./api-and-integrations.md). |
| 2026-12-12 | `bugfix/fix-prod-pg-pool-and-seeding` | `Pass (0 conflicts)` — Reviewed production `pg.Pool` singleton reuse (`max: 8`, `idleTimeoutMillis: 20_000`, `pool.on("error")`), single-flight deduplicated `ensureCommunitySeeded()` / `ensureSeeded()` with `pg_advisory_xact_lock(74839202)` and `jsonb_to_recordset` batch backfill, and branded `src/app/error.tsx` boundary against Next.js 16 App Router and DigitalOcean Managed Postgres limits (`0` conflicts). | Updated [data-and-storage.md](./data-and-storage.md). |
| 2026-12-12 | `feature/adriaan-tali-ux-onboarding-and-fixes` (`v0.10.0`) | `Pass (0 conflicts)` — Reviewed additive migration `0006_v0100_onboarding_and_prefs.sql`, `/onboarding` matcher in `src/proxy.ts` + `<Suspense>` wrapping in `(community)/layout.tsx`, `PATCH /api/admin/users` house assignment, `POST /api/community/sparks/[id]/respond` snapshot payload + `mutationEpochRef` anti-race guard, push-only cap separation, passed-event filtering, food-only `isFoodOrDinnerSpark`, and calm color token overrides against all Next.js 16, DO DB, and pure `matcher.ts` invariants (`0` conflicts). | Updated [system-architecture.md](./system-architecture.md), [data-and-storage.md](./data-and-storage.md), and [api-and-integrations.md](./api-and-integrations.md). |
| 2026-12-12 | `feature/pr-dev-to-main-script` | `Pass (0 conflicts)` — Reviewed `scripts/pr-dev-to-main.sh` against [scripts-convention.md](../workflow/scripts-convention.md) (strict `#!/bin/sh` + `set -eu` POSIX compatibility, `# DESC:` metadata, non-merging `gh pr create --base main --head dev`) and [git-branching.md](../workflow/git-branching.md) (`0` conflicts). | Documented `./run.sh pr-dev-to-main` in [git-branching.md](../workflow/git-branching.md). |
