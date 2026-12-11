# ADR-004: Pivot to Cohabs Spark Proactive Community Activity Matching

- **Status:** Accepted (`v0.4.0`)
- **Date:** 2026-12-11
- **Traces:** `STK-009`, `STK-010`, `FR-COMM-001`–`FR-COMM-004`, `FR-ADMIN-004`, `NFR-ACC-002`, `ARC-008`

## Context
During the Cohabs Brussels Hackathon (with `13.5h` remaining before code freeze and `70%` Jury + `30%` Crowd/Juror Votes), rubric evaluation and `cohabs-mock-data` inspection showed that proactive community activity matching scores higher across **Innovation (25%)**, **Tech Panel Execution & Scalability (35%)**, **Member Experience (15%)**, and **Crowd Votes (30%)** — while pairing with an Ops Health & Retention Radar directly satisfies **Business Value (15%)**.

We must pivot the application's primary experience from weekly grocery batch splitting to **Cohabs Spark** while preserving:
- Multi-submodule CI/CD & DigitalOcean App Platform deployment (`cohab-hackathon-ui` `main`),
- Credentialed authentication (`DEMO_MODE=false`), remembered device accounts, Switch User / Sign Out, and owner-only Admin RBAC (`orlinzer@gmail.com`),
- Multi-house support & `/join/[code]` onboarding, and
- Zero-downtime PostgreSQL migrations (`scripts/migrate.mjs`, `public` schema, no `CREATE SCHEMA`).

## Decision
1. **Additive Zero-Drop Postgres Schema (`drizzle/0003_community_matching.sql`):**
   - Extend `houses` (`city`, `atmosphere`, `energy_class`) and `house_members` (`interests`, `want_to_try`, `availability`, `group_size_pref`, `job`, `nationality`, `bio`, `is_house_ambassador`, `open_to_cross_house`, `hero_points`) with safe `ADD COLUMN IF NOT EXISTS ... DEFAULT ...`.
   - Add `sparks`, `spark_participants` (unique `(spark_id, member_id)`), and `spark_messages`.
   - Keep `products`, `scrape_runs`, `batch_items`, and `batch_orders` intact so existing DigitalOcean Dev DB rows, integration tests, and `cohab-hackathon-scriper` contracts never break.
2. **Pure Framework-Free Matching Engine (`src/lib/matcher.ts`):**
   - Keep compatibility scoring (`scoreMemberToSpark`), proactive micro-group clustering (`generateProactiveSparks`), buddy matching (`computeBuddyMatches`), Ops retention/isolation radar (`computeCommunityHealth`), and `.ics` / WhatsApp exports free of React, `server-only`, Next.js, or DB imports (`import type` only) so `node --test src/lib/matcher.test.ts` runs directly.
3. **New Primary Routes with Legacy Redirects:**
   - Serve `/matches` (Sparks For You), `/explore` (City-Wide Discovery & Live Pitch QR Join), `/my-sparks` (Confirmed Plans, Icebreaker Chat & House Hero Kudos), `/account` (Interests/Availability/House Preferences), `/join/[code]`, and `/admin` (Ops Health & Retention Radar + Spark Moderation + User & House Management).
   - Redirect `/`, `/pantry`, `/catalog`, `/batch` cleanly to `/matches`, `/explore`, `/my-sparks` so old links never 404.

## Consequences
- **Positive:** Rapid full-stack pivot with zero auth/infra regressions, immediate DigitalOcean compatibility, and rich Cohabs Brussels seed data (`Flagey 10`, `Chatelain 50`, `Ambiorix 37`, `Parvis 16`).
- **Trade-off:** Legacy grocery `/api/pantry/*` and `/api/admin/{products,orders}` endpoints remain in the codebase temporarily behind auth rather than being deleted mid-hackathon to avoid breaking existing DB invariants.
