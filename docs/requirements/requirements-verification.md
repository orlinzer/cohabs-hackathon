# Requirements Verification — Cohabs Pantry

This document records the **Requirements Verification** results for **Cohabs Pantry — Maison Louise (`cohabs-hackathon`)** (`55` requirements across [`docs/requirements/`](./README.md): `8 STK`, `21 FR`, `11 NFR`, `7 ARC`, `8 TEC`), cross-checked against [docs/README.md](../README.md), [PRD.md](../PRD.md), [DATA_MODEL.md](../DATA_MODEL.md), [system-architecture.md](../design/system-architecture.md), [data-and-storage.md](../design/data-and-storage.md), [api-and-integrations.md](../design/api-and-integrations.md), and [ADRs (ADR-001–003)](../adr/README.md).

## Verification Summary Scorecard

| Check Dimension                                  | Status        | Verified Result                                                                                                                                                                        |
| ------------------------------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Conflicts and Contradictions**                 | `Pass (100%)` | `0` security, RBAC, Next.js 16 `cacheComponents`, DigitalOcean Dev DB migration, submodule boundary, or offline-fallback conflicts remaining across specs and implemented code.        |
| **Duplications and Repetitions**                 | `Pass (100%)` | `55 / 55` unique IDs (`8 STK`, `21 FR`, `11 NFR`, `7 ARC`, `8 TEC`); strict Single-Responsibility Layer separation across `STK`, `FR`, `NFR`, `ARC`, and `TEC`.                        |
| **Taxonomy and Cross-Document Drift**            | `Pass (100%)` | `0` redundant scope tags (`All` never paired with `UI`/`Scraper`), `0` canonical tag-order violations, `5 / 5` NFR attributes active, and all `7 / 7` `ARC-*` rows include fitness checks. |
| **Quality and Consistency (ISO/IEC/IEEE 29148)** | `Pass (100%)` | Quantifiable defaults anchored across all `32` `FR`/`NFR` statements (e.g., `390px` viewport, 12s visible sync, €5.95 delivery fee, 7d cookie TTL, `0` cent drift, `401`/`403`/`307`).  |
| **Traceability**                                 | `Pass (100%)` | `8 / 8` `STK` traced to child requirements (`0` orphaned), `47 / 47` implementation IDs trace upward (`100%`), `47 / 47` synced in [implementation-status.md](./implementation-status.md). |

---

## Conflicts and Contradictions

All key engineering tension points identified in [PRD.md](../PRD.md), [AGENTS.md](../../AGENTS.md), and the `v0.2.0` upgrade are resolved consistently across requirements and implementation:

- **One-Click Hackathon Demo vs. Strict Admin RBAC (`CNF-1`):** `FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-003`, `FR-AUTH-004`, `NFR-SEC-002`, and `NFR-SEC-004` preserve existing `/login`/`/signup`/`/account` authentication, allow 1-click Demo Persona Switching when `DEMO_MODE=true` (gating Pantry writes when `DEMO_MODE=false`), restrict automatic admin bootstrap solely to `orlinzer@gmail.com`, and enforce server-side `requireRole("admin")` checks on `/admin` and `/api/admin/*`.
- **No External Supermarket APIs in Web UI vs. Live Supermarket Data (`CNF-2`):** `ARC-002`, `FR-PANTRY-002`, `FR-SCRAPE-001`, and `FR-SCRAPE-002` keep `cohab-hackathon-ui` isolated from external retail endpoints (`SEED_CATALOG.json` + Postgres `products` only) while delegating live Open Prices Belgium scraping to the on-demand `cohab-hackathon-scriper` submodule.
- **Submodule CI Independence vs. Private Submodules in Parent CI (`CNF-3`):** `ARC-001` and `TEC-007` separate `cohab-hackathon-ui` cloud deploys from `cohab-hackathon-scriper` and parent `Workspace CI` (which runs `./run.sh validate-sh` and `docker compose config` without `submodules: recursive` fetch failures on private submodules).
- **DigitalOcean Managed Dev DB Permissions vs. Drizzle Migrations (`CNF-4`):** `NFR-REL-001` and `TEC-004` resolve `SQLSTATE 42501` (`CREATE SCHEMA` denied) and `SELF_SIGNED_CERT_IN_CHAIN` by applying Drizzle SQL files directly in `public` under advisory locking and stripping `sslmode` when `DATABASE_CA_CERT` is present.

---

## Duplications and Repetitions

- **Unique ID Integrity:** `55 / 55` requirement IDs (`8 STK`, `21 FR`, `11 NFR`, `7 ARC`, `8 TEC`) are unique with zero duplicates.
- **Single-Responsibility Layer Separation:** `STK-*` captures stakeholder goals, `FR-*` specifies observable behaviors (`The system shall...`), `NFR-*` specifies verifiable security/accounting/UX/reliability thresholds, `ARC-*` captures structural boundaries and fitness functions, and `TEC-*` specifies exact scripts, containers, migrations, test suites, and CI workflows.

---

## Taxonomy and Cross-Document Drift

- **Canonical Scope Tag Ordering:** Every row uses canonical order (`Workspace`, `UI`, `Scraper`, `All`) with `0` redundant combinations (`All` is never combined with `UI` or `Scraper`).
- **Active Requirement Attributes:** All `6 / 6` FR domain prefixes (`AUTH`, `HOUSE`, `PANTRY`, `BATCH`, `ADMIN`, `SCRAPE`), all `5 / 5` NFR attribute prefixes (`SEC`, `ACC`, `UX`, `REL`, `PERF`), and all `3 / 3` Delivery Modes (`Live`, `Local On-Demand`, `Demo/Fallback`) are actively used and defined in [requirements/README.md](./README.md).
- **Cross-Suite Alignment:** [implementation-status.md](./implementation-status.md) mirrors the exact `Status` (`Implemented (v0.1.0)` or `Implemented (v0.2.0)`) of all `47` implementation IDs across [functional-requirements.md](./functional-requirements.md), [non-functional-requirements.md](./non-functional-requirements.md), and [architectural-technical-requirements.md](./architectural-technical-requirements.md).

---

## Quality and Consistency

Every `FR-*` and `NFR-*` row is stated unambiguously with concrete pass/fail verification criteria:

- **Security & RBAC Metrics:** `crypto.scrypt` + SHA-256 session tokens (`7` days), HTTP `401`/`403`/`307` status assertions on protected endpoints, and strict Zod schema parsing on mutations.
- **Accounting Precision Metrics:** Integer-cent rounding and `distributeCents` reconciliation tested by `11/11` assertions in `split.test.ts` with `€0.00` total drift.
- **Mobile & Runtime Constraints:** `390px` mobile-first viewport (`0` horizontal overflow), `12s` visible-tab polling pause when hidden, `cacheComponents: true` compliance across all Next.js 16 routes, and clean `docker compose config` / `./run.sh validate-sh` checks.

---

## Traceability

### Quantitative Verification Metrics

| Traceability Link                                                                     | Verified Count                               | Coverage | Status |
| ------------------------------------------------------------------------------------- | -------------------------------------------- | -------: | ------ |
| **Stakeholder (`STK-001`–`STK-008`) -> Child Implementation Requirements**            | `8 / 8` `STK` have children (`0` orphaned)   | `100.0%` | `Pass` |
| **Implementation (`FR`/`NFR`/`ARC`/`TEC`) -> Parent Stakeholder (`STK-*`)**           | `47 / 47` trace upward (`0` unmotivated)     | `100.0%` | `Pass` |
| **Implementation (`FR`/`NFR`/`ARC`/`TEC`) -> [implementation-status.md](./implementation-status.md)** | `47 / 47` synchronized (`0` mismatches)      | `100.0%` | `Pass` |
| **Internal Cross-References & Relative Markdown Links**                               | `0` unknown IDs, `0` broken relative links   | `100.0%` | `Pass` |

### Stakeholder Coverage Breakdown (`STK-001` – `STK-008`)

| Stakeholder ID | Mapped Child Requirements (`FR` / `NFR` / `ARC` / `TEC`)                                                                                                          | Count |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----: |
| `STK-001`      | `Auth, Demo Switcher & Owner RBAC` (`FR-AUTH-001`–`004`, `NFR-SEC-002`, `NFR-SEC-004`, `ARC-004`)                                                                  |     7 |
| `STK-002`      | `Multi-House, Invites & Live Sync` (`FR-HOUSE-001`–`004`, `NFR-UX-002`, `ARC-005`, `ARC-006`)                                                                     |     7 |
| `STK-003`      | `Pantry, Catalog, Images & Custom Items` (`FR-PANTRY-001`–`004`, `NFR-UX-001`, `ARC-005`, `TEC-003`)                                                              |     7 |
| `STK-004`      | `Batch Cart, Cent-Exact Splits & Orders` (`FR-BATCH-001`–`004`, `NFR-ACC-001`, `ARC-003`, `TEC-006`)                                                              |     7 |
| `STK-005`      | `Admin Console Governance` (`FR-AUTH-003`, `FR-AUTH-004`, `FR-ADMIN-001`–`003`, `NFR-SEC-004`, `ARC-004`)                                                          |     7 |
| `STK-006`      | `On-Demand Belgian Supermarket Scraper` (`FR-SCRAPE-001`, `FR-SCRAPE-002`, `ARC-002`, `TEC-005`, `TEC-006`)                                                       |     5 |
| `STK-007`      | `Security, Next.js 16 & Cloud Reliability` (`NFR-SEC-001`–`004`, `NFR-ACC-001`, `NFR-UX-001`, `002`, `NFR-REL-001`, `002`, `NFR-PERF-001`, `002`, `ARC-003`–`007`, `TEC-002`, `004`, `007`) |    19 |
| `STK-008`      | `Submodule Architecture, CLI Scripts & Docs` (`NFR-PERF-001`, `002`, `ARC-001`, `ARC-002`, `ARC-007`, `TEC-001`–`008`)                                            |    13 |

---

## Sign-Off Status

**Requirements Approved & Verified (`100%` Coverage at `v0.2.0`):** All 5 verification dimensions pass at `100%` with zero open conflicts, zero duplicate IDs, zero taxonomy drift, and complete bidirectional traceability across all `55` requirements (`8 STK`, `47 / 47` Implemented across `cohab-hackathon-ui`, `cohab-hackathon-scriper`, and `cohabs-hackathon`), verified locally and live in DigitalOcean App Platform at `https://cohabs-hackathon-2dp2h.ondigitalocean.app`.

---

## Verification Change Log

| Date       | Branch / Change | Requirements & Plan Conflict Check | Actions Taken |
| ---------- | --------------- | ---------------------------------- | ------------- |
| 2026-12-11 | `feature/sdlc-workflow-and-verification-docs` | `Pass (0 conflicts)` — Checked against `STK-001`–`STK-008`, `FR-*`, `NFR-*`, `ARC-*`, `TEC-*`, and [docs/plans/README.md](../plans/README.md); expanding `TEC-008` to require the cumulative SDLC + verification-log workflow aligns with `STK-008` without altering any existing acceptance criteria. | Updated `TEC-008` in [architectural-technical-requirements.md](./architectural-technical-requirements.md) and [implementation-status.md](./implementation-status.md); re-verified all `55` IDs and `8/8` `STK-*` counts (`0` broken links). |
| 2026-12-11 | `feature/real-auth-and-account-switcher` | `Pass (0 conflicts at v0.3.0)` — Replaced passwordless switcher & `DEMO_MODE=true` expectations in `STK-001`, `FR-AUTH-002`, `FR-HOUSE-001`, `FR-HOUSE-004`, `NFR-SEC-002`, `ARC-006`, and `TEC-002` with real email/password authentication (`DEMO_MODE=false`), Sign Out / Switch User (`/login?switch=1`), and device-remembered account suggestions with inline Forget buttons (`remembered-accounts.ts`). Owner-only admin bootstrap (`FR-AUTH-003`/`004`, `NFR-SEC-004`) and User Management (`/admin`) remain 100% consistent. | Updated requirements & verified all `47/47` IDs (`6` `v0.3.0`, `32` `v0.2.0`, `9` `v0.1.0`) synced in [implementation-status.md](./implementation-status.md) (`0` duplicate IDs, all `8/8` `STK-*` counts intact). |
| 2026-12-11 | `feature/pr-only-workflow-rules` | `Pass (0 conflicts)` — Checked against `STK-008`, `ARC-001`, `TEC-001`, `TEC-008`, and updated Plan Constraint #6; restricting AI agents from direct merges to `dev`/`main` (requiring Pull Requests opened for the owner to merge) reinforces `TEC-001` ("Zero unverified commits directly to `main`") and `TEC-008` without altering any functional/NFR acceptance criteria. | Verified all `55` requirement IDs remain 100% consistent (`0` conflicts). |
| 2026-12-11 | `feature/github-rulesets-and-dev-from-main` | `Pass (0 conflicts)` — Enabling server-side GitHub Rulesets (`pull_request`, `non_fast_forward`, `deletion`, `bypass_actors: []`) on `dev` and `main` across all 3 public repos and branching `dev` from `main` directly enforces `TEC-001` ("Zero unverified commits directly to `main`") and `STK-008`. | Verified all `55` requirement IDs remain 100% consistent (`0` conflicts). |
| 2026-12-11 | `feature/community-matching-spark` (`v0.4.0`) | `Pass (0 conflicts)` — Added `STK-009`–`STK-010`, `FR-COMM-001`–`FR-COMM-004`, `FR-ADMIN-004`, `NFR-ACC-002`, and `ARC-008` for **Cohabs Spark** community matching. Verified zero contradiction against `FR-AUTH-001`–`004` (credentialed auth, remembered accounts, owner-only admin), `FR-HOUSE-001`–`004` (multi-house & `/join/[code]`), `ARC-001`–`007` (Next.js 16 `cacheComponents`/`proxy.ts`, `public`-schema migrations, submodule separation), and `cohab-hackathon-scriper` (`products`/`scrape_runs` preserved via additive `0003` migration). | Updated [stakeholder-requirements.md](./stakeholder-requirements.md), [functional-requirements.md](./functional-requirements.md), [non-functional-requirements.md](./non-functional-requirements.md), and [architectural-technical-requirements.md](./architectural-technical-requirements.md). |
| 2026-12-11 | `feature/cohabs-mock-data-integration` (`v0.5.0`) | `Pass (0 conflicts)` — Added `FR-COMM-005` for full `cohabs-mock-data` multi-city ingestion (`6` cities, `24` houses, `532` active residents, `29` upcoming events + `12` proactive Sparks). Verified same-city matching guardrails strengthen `NFR-ACC-002` and `FR-COMM-002` with zero contradiction to existing auth, RBAC, or DigitalOcean invariants. | Updated [functional-requirements.md](./functional-requirements.md). |
| 2026-12-11 | `feature/jury-survey-requirements` (`v0.6.0`) | `Pass (0 conflicts)` — Derived `STK-011` and `FR-COMM-006`–`FR-COMM-010` from the 6-judge survey (`jury-survey-feedback.md`). Verified zero contradiction with existing auth, multi-city matching (`FR-COMM-005`), cent-exact split math (`NFR-ACC-001`), or Next.js 16 / DigitalOcean DB invariants. | Added [jury-survey-feedback.md](./jury-survey-feedback.md) and updated [stakeholder-requirements.md](./stakeholder-requirements.md) & [functional-requirements.md](./functional-requirements.md). |
| 2026-12-12 | `feature/cohabs-app-native-shell` (`v0.7.0`) | `Pass (0 conflicts)` — Added `STK-012`, `FR-APP-001`, and `FR-APP-002` to integrate the authentic 5-tab Cohabs member app (`Feed`, `Home`, `Chat`, `Community`, `You`) and directories (`Clubs`, `Events`, `People`, `Houses`) directly around all `60` existing requirements (`FR-AUTH-*`, `FR-HOUSE-*`, `FR-COMM-001`–`010`, `FR-ADMIN-*`) with zero dropped features or schema breaks. | Updated [stakeholder-requirements.md](./stakeholder-requirements.md) & [functional-requirements.md](./functional-requirements.md). |
| 2026-12-12 | `feature/cohabs-perks-and-perk-events` (`v0.8.0`) | `Pass (0 conflicts)` — Added `STK-013`, `FR-PERK-001`, and `FR-PERK-002` covering all 22 real Cohabs partner perks and personalized Perk-Powered Spark suggestions using existing `createSpark` flows (`0` contradictions with auth, multi-city matching, or mobile layout). | Updated [stakeholder-requirements.md](./stakeholder-requirements.md) & [functional-requirements.md](./functional-requirements.md). |
| 2026-12-12 | `feature/full-requirements-and-hackathon-ui` (`v0.9.0`) | `Pass (0 conflicts)` — Added `STK-014` and `FR-MATCH-001`, `FR-MATCH-002`, `FR-PREF-001`, `FR-OPS-001` covering all Hackathon PDF requirements (Opt-In pop-up, 3-way scope incl. Global Virtual, 3-mode `availabilities`, `partners` + HelloFresh, Gemini 3-stage hybrid pipeline `0.40/0.30/0.20/0.10`, suggestion/notification caps + quiet hours, `leases.csv` stay-length tracking, `/pitch` QR view, and official `@hackathon/ui` integration) with zero contradictions against `v0.1.0`–`v0.8.0`. | Updated [stakeholder-requirements.md](./stakeholder-requirements.md) & [functional-requirements.md](./functional-requirements.md). |
| 2026-12-12 | `bugfix/fix-prod-pg-pool-and-seeding` | `Pass (0 conflicts)` — Fixing production `pg.Pool` singleton reuse, connection caps (`max: 8`), advisory-locked single-flight seeding, and branded `src/app/error.tsx` directly reinforces `NFR-REL-002` (DB resilience) and `NFR-PERF-001` with zero changes or contradictions to existing `68` requirements. | Verified requirements remain 100% consistent (`0` conflicts). |
| 2026-12-12 | `feature/adriaan-tali-ux-onboarding-and-fixes` (`v0.10.0`) | `Pass (0 conflicts)` — Derived `STK-015` and `FR-UX-001`–`FR-UX-004` from Adriaan & Tali review items (`72` cumulative requirements). Supersedes only UI copy/surface choices in `v0.9.0` (removing Hero Points/Join by Code/Flexible Availability Manager UI, renaming user-facing "Sparks"->"Meetups" & "Gemini"->"Alfred", applying push-only caps vs unlimited in-app matching, and locking house assignment to `/admin`) while preserving every auth, RBAC, DB migration, multi-city, HelloFresh food split, and scraper invariant. | Updated [stakeholder-requirements.md](./stakeholder-requirements.md) & [functional-requirements.md](./functional-requirements.md). |
| 2026-12-12 | `feature/pr-dev-to-main-script` | `Pass (0 conflicts)` — Checked against `TEC-001` (`run.sh` + `scripts/*.sh` CLI standards) and `TEC-008` (`PR-only` release promotion workflow); automating `dev -> main` PR creation preserves human-only merge rules cleanly. | Verified `72` requirements remain 100% consistent (`0` conflicts). |
| 2026-12-12 | `feature/meetups-rebrand-demo-push-and-mock-data` (`v0.11.0`) | `Pass (0 conflicts)` — Derived `STK-016` and `FR-UX-005`, `FR-NOTIF-001`, `FR-DATA-001` (`75` cumulative requirements). Completes the Meetups rename (`0007_rename_sparks_to_meetups.sql`), adds interactive Web Notification + Daily/Weekly Summary Demo Center enforcing existing `FR-PREF-001`/`FR-UX-004` budgets, and surfaces `tickets.csv`, `rooms.csv`, `clubs.csv`, `members.csv` birthdates, and MCP jury criteria with zero conflicts against auth, RBAC, or scraper contracts. | Updated [stakeholder-requirements.md](./stakeholder-requirements.md) & [functional-requirements.md](./functional-requirements.md). |
| 2026-12-12 | `feature/admin-remove-users` (`v0.12.0`) | `Pass (0 conflicts)` — Added `FR-ADMIN-005` under `STK-005` (`76` cumulative requirements). Server-enforced owner protection (`INITIAL_ADMIN_EMAIL`), self-removal block, last-admin guard, session revocation cascade, synthetic `house_members` deletion, and seeded resident unlinking reinforce `NFR-SEC-004`, `FR-AUTH-003`, and `FR-ADMIN-001` with zero contradictions. | Updated [functional-requirements.md](./functional-requirements.md) & [implementation-status.md](./implementation-status.md). |
| 2026-12-12 | `feature/remove-scraper-submodule` (`v0.12.1`) | `Pass (0 conflicts)` — Detaching `cohab-hackathon-scriper` from the parent workspace keeps legacy `FR-SCRAPE-001`, `FR-SCRAPE-002`, and `TEC-005` scoped to the standalone `orlinzer/cohab-hackathon-scriper` repository while simplifying parent orchestration (`ARC-001`, `TEC-001`, `TEC-006`) to `cohabs-hackathon` + `cohab-hackathon-ui` cleanly with zero broken links. | Updated [implementation-status.md](./implementation-status.md). |
| 2026-12-12 | `feature/consolidate-single-repo` (`v0.13.0`) | `Pass (0 conflicts)` — Consolidating `cohab-hackathon-ui` directly into root `cohabs-hackathon` simplifies `ARC-001`, `ARC-007`, `TEC-001`, `TEC-004`, `TEC-006`, and `TEC-007` to single-repository layout (`app-scripts/` + root CI/CD) while keeping every `76/76` functional and NFR requirement intact with zero contradictions. | Updated topology artifacts in [implementation-status.md](./implementation-status.md) and added `ADR-005`. |
| 2026-12-12 | `feature/version-endpoint-and-bump-rule` (`v0.14.0`) | `Pass (0 conflicts)` — Added `FR-OPS-002` under `STK-008` (`77` cumulative requirements) for public `GET /api/version` (`Cache-Control: no-store`) and mandatory pre-PR `./run.sh version-update` syncing (`VERSION.txt`, `package.json`, `package-lock.json`), aligning with `NFR-PERF-001` (`await connection()`) and `TEC-001`/`TEC-008` (`0` conflicts). | Updated [functional-requirements.md](./functional-requirements.md) & [implementation-status.md](./implementation-status.md). |
| 2026-12-12 | `feature/wire-gemini-api-deploy` (`v0.15.0`) | `Pass (0 conflicts)` — Refined `FR-MATCH-002` & `FR-OPS-002` (`src/lib/gemini-config.ts`, `gemini-embedding-001` primary embedding default, markdown-fence JSON stripping, safe `ai` status in `GET /api/version`, DigitalOcean `SECRET` `${GEMINI_API_KEY}` wiring in `.do/app.yaml` & `deploy.yml`). Zero secret exposure and zero conflicts with `NFR-SEC-*` or deterministic fallback guarantees (`0` conflicts). | Updated [functional-requirements.md](./functional-requirements.md) & [implementation-status.md](./implementation-status.md). |
| 2026-12-12 | `feature/live-demo-and-test-playbook` (`v0.16.0`) | `Pass (0 conflicts)` — Checked `docs/usage/live-demo-and-test-flow.md` against all `77/77` requirements (`FR-AUTH-*`, `FR-UX-*`, `FR-MATCH-*`, `FR-PERK-*`, `FR-NOTIF-001`, `FR-DATA-001`, `FR-ADMIN-*`, `FR-OPS-002`) under `TEC-008` documentation integrity (`0` conflicts; keeps `version.test.ts` resilient to future version bumps). | Updated `docs/usage/live-demo-and-test-flow.md` & `src/lib/version.test.ts`. |
