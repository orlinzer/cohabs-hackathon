# Data & Storage Design

## 1. PostgreSQL Tables (`src/db/schema.ts`)

| Table | Purpose | Key Columns |
| --- | --- | --- |
| `users` | Auth accounts & RBAC | `id` (uuid), `email` (unique), `password_hash` (scrypt), `role` (`member` \| `admin`) |
| `sessions` | HTTP-only sessions | `id` (uuid), `token_hash` (SHA-256 unique), `user_id` (FK cascade), `expires_at` |
| `houses` | Multi-house support | `id` (text PK), `name`, `neighborhood`, `city`, `atmosphere`, `energy_class`, `invite_code` (unique) |
| `house_members` | Housemates, interests & availability | `id`, `house_id`, `user_id` (nullable FK), `name`, `room`, `avatar_initials`, `dietary`, `is_away_this_week`, `interests` (jsonb), `want_to_try` (jsonb), `availability` (jsonb), `group_size_pref`, `job`, `nationality`, `bio`, `is_house_ambassador`, `open_to_cross_house`, `opted_in_this_weekend`, `weekend_note`, `social_scope` |
| `meetups` | Proactive & member micro-events | `id` (text PK), `city`, `house_id`, `title`, `activity_tag`, `cohabs_category` (`Move`\|`Create`\|`Connect`), `description`, `time_slot`, `scheduled_label`, `location`, `min_participants`, `max_participants`, `status` (`suggested`\|`confirmed`\|`completed`\|`cancelled`), `origin` (`auto_match`\|`member_meetup`\|`ambassador`\|`coffee_roulette`), `created_by_member_id`, `finalized_plan`, `scope`, `video_link`, `partner_perk_id`, `ai_why_matched` |
| `meetup_participants` | Meetup RSVPs & quorum tracking | `id` (uuid), `meetup_id` (FK cascade), `member_id` (FK cascade), `status` (`invited`\|`joined`\|`declined`), `commitment_status` (`tentative`\|`locked_in`), `joined_at`, unique `(meetup_id, member_id)` |
| `meetup_messages` | Group icebreaker chat | `id` (uuid), `meetup_id` (FK cascade), `member_id`, `member_name`, `body`, `created_at` |
| `partners` | 22 real Cohabs partner perks | `id`, `name`, `category`, `city`, `offer_headline`, `description`, `offer_terms` (jsonb), `promo_code`, `website_url` |

*(Note: Legacy Postgres tables `products`, `scrape_runs`, `batch_items`, and `batch_orders` and `meetups.dinner_kit` / `meetups.estimated_cost` columns created by migrations `0001`–`0005` remain in SQL migrations for non-destructive backward database compatibility, but are unused and excluded from `src/db/schema.ts` in `v0.20.0`.)*

### Migrations
- `0000_friendly_warbound.sql` — `users`, `sessions`, `user_role` enum
- `0001_rapid_bloodaxe.sql` — `house_members`, `batch_items`, `batch_orders`
- `0002_remarkable_meggan.sql` — `houses`, `products`, `scrape_runs`, and `house_id` / `is_recurring` / `user_id` columns
- `0003_community_matching.sql` — Additive columns on `houses` & `house_members`, plus `sparks`, `spark_participants`, and `spark_messages` tables
- `0004_jury_feedback_enhancements.sql` — Additive columns for weekend opt-in (`opted_in_this_weekend`, `weekend_note`), house-first scope (`social_scope`), chat plan finalization (`finalized_plan`), Dinner Kit logistics (`dinner_kit`), and attendance lock-in (`commitment_status`)

## 2. Proactive Matching Engine (`matcher.ts`) & Multi-City Seed (`build-seed-from-mock.mjs`)

- `app-scripts/build-seed-from-mock.mjs` transforms `/home/or/Downloads/cohabs-mock-data/csv/` into `data/SEED_COMMUNITY.json` (`6` cities, `24` houses, `532` active residents joined from `leases` + `members` + `rooms`, `29` upcoming non-cancelled events + active attendees, and `12` proactive small-group Meetups).
- `ensureCommunitySeeded()` in `src/lib/community-store.ts` performs batched multi-row inserts (`100` rows/chunk, `onConflictDoNothing()`) and automatically upgrades older seeds when `houseCount < 20 || memberCount < 100`.
- `getCommunitySnapshot(houseId, user)` returns all `24` houses for the house switcher while scoping resident members, sparks, participants, and messages to the selected house's city (plus `coffee_roulette` sparks); `getAdminCommunityOverview()` returns the full global `6`-city dataset.
- `matcher.ts` (`scoreMemberToMeetup`, `generateProactiveMeetups`, `computeBuddyMatches`, `computeCommunityHealth`, `buildMeetupIcs`, `buildMeetupWhatsAppText`) runs deterministically in pure TypeScript with same-city clustering (`${city}::${tag}::${slot}`), `0–100` match scoring, quorum transition rules (`joined >= minParticipants -> confirmed`), and Ops isolation/retention calculations. Zero payment-sharing or cost-splitting code remains (`v0.20.0`).
- **Connection Pooling, `connection()`, & Single-Flight Seeding (`src/db/index.ts`, `src/lib/session.ts`, `community-store.ts`):**
  - `getPool()` and `getDb()` reuse module-global singleton instances (`globalForDb.__cohabsPgPool`, `globalForDb.__cohabsDrizzleDb`) across **all** environments including `NODE_ENV=production`, bounded to `max: 8` connections (`DATABASE_POOL_MAX` override), `idleTimeoutMillis: 20_000`, `connectionTimeoutMillis: 10_000`, and an idle-client `error` listener to prevent DigitalOcean Managed Dev DB connection exhaustion.
  - `getSessionUser()` calls `await connection()` before reading cookies/Postgres and evaluates session expiry with `sql\`NOW()\`` so Next.js 16 `cacheComponents` + `partialPrefetching` runtime prefetches stall cleanly at `<Suspense>` boundaries instead of triggering unstable `new Date()` prerender errors.
  - `ensureCommunitySeeded()` and `ensureSeeded()` deduplicate concurrent startup checks with an in-process promise + verified flag (`resetCommunitySeedData()` clears the flag) and guard seed transactions with `pg_advisory_xact_lock(74839202)` plus single-query `jsonb_to_recordset` batch backfills.
- **`0006_v0100_onboarding_and_prefs.sql` (`v0.10.0`):**
  - Adds `social_scopes` (`jsonb DEFAULT '["city"]'::jsonb NOT NULL`) and `preferred_time_window` (`text DEFAULT '18:00-22:00' NOT NULL`) on `house_members`, and backfills non-empty default availability (`["fri_eve","sat_morn","sun_aft"]`) onto any resident row missing availability slots.
- **`0007_rename_sparks_to_meetups.sql` (`v0.11.0`):**
  - Idempotently renames `sparks` -> `meetups`, `spark_participants` -> `meetup_participants` (`spark_id` -> `meetup_id`), `spark_messages` -> `meetup_messages` (`spark_id` -> `meetup_id`), migrates `origin = 'member_spark'` -> `'member_meetup'`, and drops deprecated `hero_points` and `availabilities` schema artifacts.
  - `build-seed-from-mock.mjs` enriches `SEED_COMMUNITY.json` with `rooms.csv` (`occupancyPct`, `totalRooms`, `avgRentEur`), `tickets.csv` (`houseTickets`, `openTicketCount`, `avgSolveHours`), `clubs.csv` + `club_members.csv` (`clubs`), and `members.csv` `birthDate` (`YYYY-MM-DD`).
- **`0008_v0230_budget_and_prefs.sql` (`v0.23.0`):**
  - Adds `budget_pref` (`text DEFAULT 'any' NOT NULL`) and `group_size_prefs` (`jsonb DEFAULT '["small"]'::jsonb NOT NULL`) on `house_members`, plus `estimated_cost_eur` (`integer DEFAULT 0 NOT NULL`) on `meetups` inside the `public` schema without `CREATE SCHEMA`. Enforces lowest-group-budget matching in `matcher.ts` and `gemini-matcher.ts`.
