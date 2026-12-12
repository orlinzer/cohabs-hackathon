# Cohabs Meetups — Powered by Alfred

Proactive micro-group social matching inside the native Cohabs resident app.
Instead of waiting for someone to invent, organize, and promote an event, Alfred turns residents' free time, shared interests, house clubs, and real Cohabs partner perks into effortless small social meetups — reducing member loneliness, lifting lease renewal retention, and cutting Community Manager coordination load.

[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-141413?style=flat-square)](./package.json)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-2E4A3E?style=flat-square)](./tsconfig.json)
[![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17_+_Drizzle-3A4E6C?style=flat-square)](./drizzle)
[![Google Gemini](https://img.shields.io/badge/AI-Google_Gemini_2.5_%2B_Embeddings-BDD1FF?style=flat-square&labelColor=141413)](./src/lib/gemini-matcher.ts)
[![Version v0.25.1](https://img.shields.io/badge/Release-v0.25.1-C2E5CE?style=flat-square&labelColor=141413)](./VERSION.txt)

- **Live Production App:** https://cohabs-hackathon-2dp2h.ondigitalocean.app
- **Live Pitch QR View:** [`/pitch`](https://cohabs-hackathon-2dp2h.ondigitalocean.app/pitch)
- **Live Release & AI Readiness Check:** [`/api/version`](https://cohabs-hackathon-2dp2h.ondigitalocean.app/api/version) · [`/api/health`](https://cohabs-hackathon-2dp2h.ondigitalocean.app/api/health)

---

## Pitch Demo Video & Live Sign-Up QR

### 2:40 Narrated Walkthrough Video

[![Watch the Cohabs Meetups Pitch Video](./docs/usage/cohabs-meetups-pitch-demo-poster.png)](./docs/usage/cohabs-meetups-pitch-demo.mp4)

▶ **[Watch / Download the Pitch Demo Video (`cohabs-meetups-pitch-demo.mp4`)](./docs/usage/cohabs-meetups-pitch-demo.mp4)** · [Shot-by-Shot Storyboard](./docs/usage/video-demo-user-flow.md)

### Scan to Try Live — Single Sign-Up QR Code

<img src="./docs/usage/cohabs-signup-qr.png" alt="Scan to sign up for Cohabs Meetups" width="220" />

Scan the QR code (or open [`/signup`](https://cohabs-hackathon-2dp2h.ondigitalocean.app/signup)) to create your own account — new residents are randomly assigned to **Cohabs Flagey 10** or **Cohabs Jourdan 20** upon signup.

---

## Why Cohabs Meetups

| Criterion | How Cohabs Meetups Delivers |
| --- | --- |
| **Business & Member Impact** | **Business value:** Self-sustaining resident-led social loops cut Community Manager event workload, track **lease stay-length lift** & **renewal risk (`<= 60d`)** from `leases.csv` in [`/admin`](./src/app/admin/page.tsx), rescue isolated residents in 1 click, and drive organic redemption across **22 local partner perks** at zero added subsidy.<br>**Member experience:** Eliminates the blank-page organizer problem with 1-tap **"Plan a meetup"** matching, flexible 3-way scope (`My House Only`, `All {City}`, `Global Virtual`), anti-no-show **Confirm Showing Up** (`locked_in`) + `.ics` / WhatsApp tools, and respectful **Pause/Snooze**, **Weekly Push Cap (`1–5/wk`)**, & **Quiet Hours** (`22:00–09:00`). |
| **Innovation & Creativity** | Proactive **3-stage hybrid AI matcher** (`gemini-embedding-001` + `0.40/0.30/0.20/0.10` scoring + `gemini-2.5-flash` structured JSON proposals) turns residents' free hours and passive **Cohabs Perks** into pre-planned 3–8 person groups with Starter Plans right inside chat — enhancing rather than replacing existing Cohabs Clubs. |
| **Execution & Demonstration** | Live cloud deployment on DigitalOcean App Platform (`Next.js 16` + `PostgreSQL 17` + `Drizzle ORM`), pixel-faithful 5-tab native Cohabs app shell (`@hackathon/ui`, split top/scrolled Ask Alfred bar, native Alfred chat, Cohabs Notifications, authentic Chat tabs + Meetups tab), credentialed auth + owner-only `/admin` RBAC, `51/51` unit tests + `4/4` Postgres tests, & automated CI/CD. |
| **Feasibility & Scalability** | Drop-in architecture seeded across Cohabs' full footprint (`6` cities · `24` houses · `532` residents), ultra-low AI cost (`<= 2` Gemini calls per match run, `0` tokens for browsing/ranking, deterministic fallback when unconfigured), strict TypeScript + Zod validation, & zero payment/fintech compliance overhead. |
| **Pitch & Storytelling** | Instant live audience trial via [`/pitch`](./src/app/pitch/page.tsx) scannable QR code ([`cohabs-signup-qr.png`](./docs/usage/cohabs-signup-qr.png)), guided 4-step `/onboarding` for first-time testers, published `2:40` narrated pitch video ([`cohabs-meetups-pitch-demo.mp4`](./docs/usage/cohabs-meetups-pitch-demo.mp4)), & visual architecture diagram ([`alfred-matchmaking-diagram.png`](./docs/usage/alfred-matchmaking-diagram.png)). |

> **Scope Guardrail:** Payment sharing and bill splitting are explicitly out of scope; **Payments** under `You` (`/account?view=payments`) is a clean read-only Cohabs rent-status screen.

---

## How Alfred's 3-Stage Hybrid Matchmaking & AI Work

Every matchmaking request (`POST /api/community/match`) executes a transparent **3-stage hybrid pipeline** in [`src/lib/gemini-matcher.ts`](./src/lib/gemini-matcher.ts) backed by deterministic scoring in [`src/lib/matcher.ts`](./src/lib/matcher.ts) and config resilience in [`src/lib/gemini-config.ts`](./src/lib/gemini-config.ts):

![Alfred 3-Stage Hybrid Matchmaking Architecture](./docs/usage/alfred-matchmaking-diagram.png)

1. **Stage 1 — Guardrails, Scope & Conflict Filtering**
   - Enforces **Pause/Snooze**, **Weekly Push Cap**, **Delivery Mode**, and **Quiet Hours** (`checkMemberSuggestionBudget()`).
   - Excludes residents marked **Away this week**, enforces 3-way scope (`My House Only`, `All {City}`, and/or `Global Virtual` with automatic Jitsi room links), removes conflicting same-slot RSVPs, and excludes previously passed activity tags.
2. **Stage 2 — Semantic Embeddings + `40 / 30 / 20 / 10` Hybrid Scoring**
   - Calls **`gemini-embedding-001`** (with `text-embedding-004` + deterministic 6-axis concept vector fallback) in a **single batched 64-dim `embedContent` request** over up to 18 scoped candidates.
   - Ranks every candidate and forms a **6–8 person neighbor cluster** using:
     $$\text{Score} = 0.40 \cdot S_{\text{interest\_embedding}} + 0.30 \cdot S_{\text{availability}} + 0.20 \cdot S_{\text{perk\_fit}} + 0.10 \cdot S_{\text{novelty}}$$
3. **Stage 3 — Structured Proposal Synthesis & Automatic Starter Plan**
   - Uses **`gemini-2.5-flash`** (with `gemini-2.5-flash-lite` + deterministic perk-aware fallback) in **1 JSON `generateContent` call**, Zod-validated via `geminiProposalSchema`, returning transparent **`Why You Matched`** reasoning, matching **Cohabs Partner Perks**, and an initial Starter Plan message in chat.
   - **Token-Efficient by Design:** At most **2 Gemini calls per live matchmaking run**; browsing `/matches`, `Ask Alfred` quick answers, and live ranking run with **0 LLM tokens**.

---

## Native 5-Tab App + Owner Admin Console

| Surface | Route(s) | Key Capabilities |
| --- | --- | --- |
| **Feed** | `/feed` | Split `Ask Alfred` header bar (transitions into a compact centered `Ask Alfred` pill on scroll), full-screen `Alfred` chat with blue **`Plan a meetup`** top CTA, native Cohabs **`Notifications`** bell view (`New Community Post`, `Event announcement` + `View event`), House announcements, **`Unlock door`**, Perk event pick, & Feedback cards. |
| **Home** | `/home` | Native Cohabs house hub: room occupancy %, average age & nationalities, **House Members** horizontal strip, **Open Maintenance Tickets**, and upcoming **Housemate Birthdays** enriched from real CSV mock data. |
| **Chat** | `/meetups`, `/chat` | Authentic Cohabs tabs (**`All`**, **`Tickets`** with butler + `Need something fixed?`, **`Members`** with waving hand + `Say hi!`, **`Clubs`**, **`Events`** incl. `+2` Raclette collage) and native conversation overlay (`CohabsThreadOverlay`) — while preserving the **`Meetups`** tab with **Confirm Showing Up** Lock-In, **Lock Final Plan**, `.ics` export, WhatsApp share, & live 12s-synced Group Icebreaker Chat. |
| **Community** | `/matches`, `/explore`, `/perks` | Proactive AI Meetup cards with `0–100%` fit score, **"I'm In" / "Pass"** actions (remembered & persisted), **Move / Create / Connect** category strip, **22 Cohabs Perks** catalog with promo copy & instant meetup launch, Clubs/Events/People/Houses directories across 6 cities. |
| **You & Onboarding** | `/account`, `/onboarding`, `/join/[code]` | 4-step post-signup onboarding wizard (`/onboarding`), 13-segment green profile arc, `Edit profile`, `Badges` (`Milestones`), `Feedback`, `My stay`, read-only `Payments`, and clean **`Settings -> Meetups & Alfred`** (`Quiet Hours`, caps, delivery modes & interactive **`AlfredPushDigestModal`**). |
| **Admin Console** | `/admin` | Protected by owner-only bootstrap (`INITIAL_ADMIN_EMAIL`) & server-side `requireRole("admin")`: **Ops Health & Retention Radar** (stay-length lift, renewal churn `<= 60d`, isolated resident auto-match), Houses manager, and Users role/house/removal controls. |

---

## 2-Minute Walkthrough (On the Live App)

1. **Open Live App (`390×844` mobile view recommended):** Visit [`https://cohabs-hackathon-2dp2h.ondigitalocean.app`](https://cohabs-hackathon-2dp2h.ondigitalocean.app) or scan [`/pitch`](https://cohabs-hackathon-2dp2h.ondigitalocean.app/pitch).
2. **Sign Up & Onboard (`4 steps`):** Create a resident account → pick interests, `"Want to try"`, availability & time window → click through directly to matched Meetups (`Flagey 10` or `Jourdan 20` demo house assignment).
3. **Ask Alfred & Plan a Meetup:** On `/feed`, scroll to see the floating `Ask Alfred` pill, tap it to open Alfred chat, and tap the blue **`Plan a meetup`** option to run the 3-stage hybrid matcher.
4. **Lock In Attendance (`Chat -> Meetups`):** Tap **`I'm In`** on a Meetup, open **Chat → Meetups**, tap **`Confirm Showing Up`**, lock a final plan, and post in the group chat; also check **`All` / `Tickets` / `Members` / `Clubs` / `Events`** tabs and the **Notifications** bell on `/feed`.
5. **Explore Guardrails & Perks:** Visit **`You -> Settings -> Meetups & Alfred -> Alfred notifications & quiet hours`** (`Preview Summary / Test Push`) and **`Community -> Perks`** to see all 22 real partner offers.

---

## Repository Structure

Single unified Next.js 16 + PostgreSQL 17 repository ([`ADR-005`](./docs/adr/ADR-005-single-repository-consolidation.md)):

| Path | Responsibility |
| --- | --- |
| [`src/`](./src) | App Router routes, protected proxy (`src/proxy.ts`), `@hackathon/ui` + bespoke components, pure matching & catalog logic (`src/lib/`), Drizzle ORM schema (`src/db/`). |
| [`data/`](./data) | Enriched multi-city dataset (`SEED_COMMUNITY.json`: 6 cities, 24 houses, 532 residents, clubs, tickets, rooms, leases) & storyboard config (`VIDEO_STORYBOARD.json`). |
| [`drizzle/`](./drizzle) | Advisory-locked SQL migrations (`0000`–`0008`) safe for both local Postgres 17 and DigitalOcean Managed Dev DB (`public` schema). |
| [`app-scripts/`](./app-scripts) | Node scripts: DB migrator (`migrate.mjs`), dataset builder (`build-seed-from-mock.mjs`), and automated 16:9 pitch video generator (`*video*.mjs`). |
| [`scripts/`](./scripts) + [`run.sh`](./run.sh) | Unified POSIX CLI runner (`start`, `stop`, `build`, `migrate`, `test`, `validate-sh`, `generate-video`, `version-update`, `pr-dev-to-main`). |
| [`.do/app.yaml`](./.do/app.yaml) + [`.github/workflows/`](./.github/workflows) | Automated PR validation (`ci.yml`) and DigitalOcean App Platform deployment on `main` (`deploy.yml`). |
| [`docs/`](./docs/README.md) | Complete SDLC docs, requirements (`STK`/`FR`/`NFR`/`ARC`/`TEC`), ADRs, architecture & verification logs. |

---

## Local Development, Testing & Gemini Setup

### Quickstart (Docker Compose or Local Node)

```sh
git clone https://github.com/orlinzer/cohabs-hackathon.git
cd cohabs-hackathon
./run.sh start          # Starts Postgres 17 + Next.js web container on http://localhost:3000
```

Or run locally against Postgres with Node `>= 22`:

```sh
cp .env.example .env    # Set DATABASE_URL, AUTH_SECRET, and optional GEMINI_API_KEY
npm ci
npm run db:migrate
npm run dev
```

### Verification & Utility CLI (`./run.sh help`)

- `./run.sh test` — Runs `next typegen`, `tsc --noEmit`, `eslint`, `51` Node unit tests (`src/lib/*.test.ts`), and production `next build` (`33` routes).
- `npm run test:integration` — Runs `4` PostgreSQL 17 integration tests against Drizzle migrations (`src/lib/integration.test.ts`).
- `./run.sh validate-sh` — Validates strict POSIX `sh -n` syntax across `run.sh` and `scripts/*.sh`.
- `./run.sh generate-video` — Reusable Playwright + Gemini TTS + `ffmpeg` pipeline producing a 2:30 16:9 narrated pitch `.mp4` (`--local` runs against disposable local Docker Postgres + `next start`).
- `./run.sh version-update <X.Y.Z>` — Syncs `VERSION.txt`, `package.json`, and `package-lock.json` cleanly before any PR targeting `dev`.
- `./run.sh pr-dev-to-main` — Opens the release Pull Request from `dev` to `main` (human-merged to trigger `.github/workflows/deploy.yml`).

### Enabling Live Gemini AI

- **Local:** Set `GEMINI_API_KEY` inside `.env`. Without a key (or on quota limits), the pipeline degrades seamlessly to deterministic vector similarity and perk-aware proposals.
- **DigitalOcean Production:** Add `GEMINI_API_KEY` under **GitHub Settings → Secrets and variables → Actions**; `.github/workflows/deploy.yml` injects it cleanly into `.do/app.yaml`. Verify live readiness anytime at `GET /api/version` (`"ai": { "configured": true, "proposalModel": "gemini-2.5-flash", "embeddingModel": "gemini-embedding-001" }`).

---

## Documentation Hub

Start at [`docs/README.md`](./docs/README.md) for:
- [Usage & Getting Started](./docs/usage/README.md) · [Live Demo & QA Playbook](./docs/usage/live-demo-and-test-flow.md) · [Short Pitch Video User Flow](./docs/usage/video-demo-user-flow.md)
- [11-Step SDLC & Verification Workflow](./docs/workflow/sdlc.md) · [Git Branching Workflow](./docs/workflow/git-branching.md) · [Scripts Convention](./docs/workflow/scripts-convention.md)
- [Planning & Plan Verification](./docs/plans/README.md) · [Requirements (`STK`/`FR`/`NFR`/`ARC`/`TEC`)](./docs/requirements/README.md)
- [System Architecture](./docs/design/system-architecture.md) · [Data & Storage](./docs/design/data-and-storage.md) · [API & Integrations](./docs/design/api-and-integrations.md) · [ADRs](./docs/adr/README.md)
- [Design Verification](./docs/design/design-verification.md) · [Implementation Verification Log](./docs/design/implementation-verification.md)
