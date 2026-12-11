# Documentation — Cohabs Pantry

Welcome to the documentation hub for **Cohabs Pantry** (`orlinzer/cohabs-hackathon`) — a mobile-first shared house staples, weekly batch replenishment, and cent-exact EUR cost-splitting platform for Cohabs coliving houses in Brussels.

---

## Documentation Suites

| Suite | Entry Point | Contents |
| --- | --- | --- |
| **Usage & Getting Started** | [usage/README.md](./usage/README.md) | Quickstart, `./run.sh` CLI, Docker Compose, On-Demand Scraper, Owner/Admin Console (`orlinzer@gmail.com`) |
| **Workflow & Scripts** | [workflow/README.md](./workflow/README.md) | [11-Step SDLC Workflow](./workflow/sdlc.md), [Git Branching & PR-Only AI Workflow](./workflow/git-branching.md), and [Scripts Convention](./workflow/scripts-convention.md) |
| **Product & Domain Specs** | [PRD.md](./PRD.md) | [PRD](./PRD.md), [Data Model & Split Logic](./DATA_MODEL.md), [Seed Catalog](./SEED_CATALOG.json) |
| **1. Planning** | [plans/README.md](./plans/README.md) | [Project Plan & Milestones](./plans/README.md) and [Plan Verification Log](./plans/plan-verification.md) |
| **2. Requirements Analysis** | [requirements/README.md](./requirements/README.md) | [Stakeholder (`STK-*`)](./requirements/stakeholder-requirements.md), [Functional (`FR-*`)](./requirements/functional-requirements.md), [Non-Functional (`NFR-*`)](./requirements/non-functional-requirements.md), [Architectural & Technical (`ARC-*`, `TEC-*`)](./requirements/architectural-technical-requirements.md), [Verification](./requirements/requirements-verification.md), and [Implementation Status (`v0.3.0`)](./requirements/implementation-status.md) (`47` Implemented, `0` Partial, `0` Planned) |
| **3. System Design & ADRs** | [design/README.md](./design/README.md) | [System Architecture](./design/system-architecture.md), [Data & Storage](./design/data-and-storage.md), [API & Integrations](./design/api-and-integrations.md), [Design Verification](./design/design-verification.md), [Implementation Verification Log](./design/implementation-verification.md), and [ADRs (ADR-001–003)](./adr/README.md) |

---

## Submodules

| Directory | GitHub Repo | Responsibility |
| --- | --- | --- |
| [`cohab-hackathon-ui`](../cohab-hackathon-ui) | `orlinzer/cohab-hackathon-ui` | Next.js 16 App Router UI, API routes, Postgres/Drizzle migrations, product images, DigitalOcean App Platform CI/CD |
| [`cohab-hackathon-scriper`](../cohab-hackathon-scriper) | `orlinzer/cohab-hackathon-scriper` | On-demand Belgian supermarket scraper (Open Prices Belgium live Delhaize/Colruyt/Carrefour data + offline fixture) |
