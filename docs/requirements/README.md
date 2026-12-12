# Requirements — Cohabs Meetups

This directory contains the **Requirements** for **Cohabs Meetups (`cohabs-hackathon`)**, authored following ISO/IEC/IEEE 29148 requirements engineering practices and aligned with the documentation suite convention of `linzer-examples-ffapp`. Legacy Pantry & payment-sharing requirements were retired and removed from scope in `v0.20.0`.

---

## Document Suite

| Document                                                                             | Scope                                                                                                                                             | ID Prefix(es)    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| [stakeholder-requirements.md](./stakeholder-requirements.md)                         | User personas, stakeholder catalog, business/user needs, and core end-to-end user journeys.                                                       | `STK-*`          |
| [functional-requirements.md](./functional-requirements.md)                           | What the software must do — testable functional behaviors across Auth, Houses, Community Matching, Perks, Native Cohabs App Shell, Admin Console, and deprecated legacy history. | `FR-*`           |
| [non-functional-requirements.md](./non-functional-requirements.md)                   | Quantifiable quality attributes — security, scoring precision, mobile-first UX, reliability, Next.js 16 / DB compatibility, and performance.    | `NFR-*`          |
| [architectural-technical-requirements.md](./architectural-technical-requirements.md) | Structural boundaries, DB contracts, Next.js 16 invariants, POSIX `./run.sh` tooling, Docker Compose, migrations, and CI/CD pipelines.  | `ARC-*`, `TEC-*` |
| [requirements-verification.md](./requirements-verification.md)                       | Verification results covering conflicts, duplications, taxonomy, ISO/IEC/IEEE 29148 quality criteria, and end-to-end traceability.                | Audit Report     |
| [implementation-status.md](./implementation-status.md)                               | Live per-requirement implementation tracker across active Meetups requirements and `Removed (v0.20.0)` legacy items linked to code, tests, CI runs, and live URL. | Status Tracker   |

---

## Requirement Taxonomy & Conventions

### ID Structure & Layer Ownership

- **`STK-NNN`** — Stakeholder / User Need (_why_ a capability exists and who benefits).
- **`FR-<DOMAIN>-NNN`** — Functional Requirement (_what_ observable user/API/CLI behavior the system delivers, stated as _"The system shall..."_ across `AUTH`, `HOUSE`, `PANTRY`, `BATCH`, `ADMIN`, and `SCRAPE`).
- **`NFR-<ATTR>-NNN`** — Non-Functional Requirement (_how well / constraints_ — measurable quality standards across 5 attributes: `SEC`, `ACC`, `UX`, `REL`, `PERF`).
- **`ARC-NNN`** — Architectural Requirement (_structure_ — submodule boundaries, DB/proxy/framework isolation, and data-flow topologies).
- **`TEC-NNN`** — Technical & Operational Requirement (_concrete tooling & artifacts_ — `./run.sh` scripts, Compose services, Drizzle migrations, seed/image assets, and CI/CD pipelines).

### Implementation Status Legend

Every requirement row in the tables across this directory carries a live `Status` column synchronized with [implementation-status.md](./implementation-status.md):

- **`Implemented (v0.1.0)`** — Delivered and verified in the initial Hackathon MVP (`9 / 47` IDs).
- **`Implemented (v0.2.0)`** — Delivered and verified in the Multi-Submodule, Admin Console, Product Images & Scraper Cloud release (`32 / 47` IDs; `41 / 47` cumulative).
- **`Implemented (v0.3.0)`** — Delivered and verified in the Real-World Credentialed Auth, Switch User & Remembered Accounts release (`6 / 47` IDs; `47 / 47` cumulative).
- **`Partial (v0.1.0 -> v0.X.0)`** — Working foundation verified; remaining acceptance criteria tracked for a follow-up milestone (`0` open).
- **`Planned (v0.X.0)`** — Specified in design docs and scheduled for upcoming implementation (`0` open).

### Priority Classification (MoSCoW)

| Priority     | Meaning in Cohabs Meetups                                                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------------------- |
| **`Must`**   | Core coliving community matching, owner-protected admin governance, cloud deployment, and workspace hygiene behaviors.  |
| **`Should`** | High-value demo, operational, and native mock-screen capabilities (automated pitch video, RBAC audits, mock stay/payments). |
| **`Could`**  | Future post-hackathon enhancements. |

### Scope Tags

When multiple scope tags apply, list them in canonical order: `Workspace`, `UI`, `Scraper`, `All`. Never combine `All` with `UI` or `Scraper`.

- **`All`** — Applies across both runtime application submodules (`cohab-hackathon-ui` and `cohab-hackathon-scriper`).
- **`UI`** — Web application, API routes, Drizzle schema/migrations, product images, and DigitalOcean App Platform pipeline (`cohab-hackathon-ui`).
- **`Scraper`** — On-demand local Belgian supermarket CLI and Postgres product upserter (`cohab-hackathon-scriper`).
- **`Workspace`** — Parent orchestration repository (`cohabs-hackathon`: `docker-compose.yml`, `./run.sh`, `scripts/*.sh`, `docs/`, and root CI). When paired as `Workspace`, `All`, governance spans the parent workspace and both submodules.

### Delivery Modes

Every functional, non-functional, and technical requirement specifies how it operates across cloud demo and local execution:

- **`Live`** — Runs continuously in both local Docker Compose and the live DigitalOcean App Platform deployment backed by PostgreSQL 17.
- **`Local On-Demand`** — Executed manually when needed via `./run.sh scrape` or `docker compose --profile scraper run --rm scraper`, keeping the web UI free of external supermarket API calls.
- **`Demo/Fallback`** — Resilience and optional staging mode (explicit `DEMO_MODE=true` staging opt-in, `localStorage` offline fallback, or offline scraper fixture fallback).
