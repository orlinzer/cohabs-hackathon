# Data & Storage Design

## 1. PostgreSQL Tables (`cohab-hackathon-ui/src/db/schema.ts`)

| Table | Purpose | Key Columns |
| --- | --- | --- |
| `users` | Auth accounts & RBAC | `id` (uuid), `email` (unique), `password_hash` (scrypt), `role` (`member` \| `admin`) |
| `sessions` | HTTP-only sessions | `id` (uuid), `token_hash` (SHA-256 unique), `user_id` (FK cascade), `expires_at` |
| `houses` | Multi-house support | `id` (text PK), `name`, `neighborhood`, `city`, `atmosphere`, `energy_class`, `next_batch_cutoff`, `delivery_fee_eur`, `invite_code` (unique) |
| `products` | Legacy shared catalog | `id`, `name`, `brand`, `store`, `category`, `unit`, `price_eur`, `image_url`, `dietary_tags` (jsonb), `is_staple`, `source`, `external_code` (unique), `last_scraped_at` |
| `scrape_runs` | Scraper audit log | `id` (uuid), `store`, `source`, `status`, `items_fetched`, `items_upserted`, `notes`, `started_at`, `finished_at` |
| `house_members` | Housemates, interests & availability | `id`, `house_id`, `user_id` (nullable FK), `name`, `room`, `avatar_initials`, `dietary`, `is_away_this_week`, `interests` (jsonb), `want_to_try` (jsonb), `availability` (jsonb), `group_size_pref`, `job`, `nationality`, `bio`, `is_house_ambassador`, `open_to_cross_house`, `hero_points`, `opted_in_this_weekend`, `weekend_note`, `social_scope` |
| `sparks` | Proactive & member micro-events | `id` (text PK), `city`, `house_id`, `title`, `activity_tag`, `cohabs_category` (`Move`\|`Create`\|`Connect`), `description`, `time_slot`, `scheduled_label`, `location`, `min_participants`, `max_participants`, `status` (`suggested`\|`confirmed`\|`completed`\|`cancelled`), `origin` (`auto_match`\|`member_spark`\|`ambassador`\|`coffee_roulette`), `created_by_member_id`, `finalized_plan`, `dinner_kit` (jsonb) |
| `spark_participants` | Spark RSVPs & quorum tracking | `id` (uuid), `spark_id` (FK cascade), `member_id` (FK cascade), `status` (`invited`\|`joined`\|`declined`), `commitment_status` (`tentative`\|`locked_in`), `joined_at`, unique `(spark_id, member_id)` |
| `spark_messages` | Group icebreaker chat | `id` (uuid), `spark_id` (FK cascade), `member_id`, `member_name`, `body`, `created_at` |
| `batch_items` | Legacy queued items (preserved) | `id`, `house_id`, `product_id`, `quantity`, `status`, `split_mode`, `opted_in_member_ids` (jsonb), `added_by_member_id`, `is_recurring` |
| `batch_orders` | Legacy manifests (preserved) | `id` (uuid), `house_id`, `reference_code`, `total_eur`, `active_member_count`, `summary_text`, `confirmed_by_member_id`, `created_at` |

### Migrations
- `0000_friendly_warbound.sql` — `users`, `sessions`, `user_role` enum
- `0001_rapid_bloodaxe.sql` — `house_members`, `batch_items`, `batch_orders`
- `0002_remarkable_meggan.sql` — `houses`, `products`, `scrape_runs`, and `house_id` / `is_recurring` / `user_id` columns
- `0003_community_matching.sql` — Additive columns on `houses` & `house_members`, plus `sparks`, `spark_participants`, and `spark_messages` tables
- `0004_jury_feedback_enhancements.sql` — Additive columns for weekend opt-in (`opted_in_this_weekend`, `weekend_note`), house-first scope (`social_scope`), chat plan finalization (`finalized_plan`), Dinner Kit logistics (`dinner_kit`), and attendance lock-in (`commitment_status`)

## 2. Proactive Matching Engine (`matcher.ts`) & Multi-City Seed (`build-seed-from-mock.mjs`)

- `cohab-hackathon-ui/scripts/build-seed-from-mock.mjs` transforms `/home/or/Downloads/cohabs-mock-data/csv/` into `data/SEED_COMMUNITY.json` (`6` cities, `24` houses, `532` active residents joined from `leases` + `members` + `rooms`, `29` upcoming non-cancelled events + active attendees, and `12` proactive small-group Sparks).
- `ensureCommunitySeeded()` in `src/lib/community-store.ts` performs batched multi-row inserts (`100` rows/chunk, `onConflictDoNothing()`) and automatically upgrades older seeds when `houseCount < 20 || memberCount < 100`.
- `getCommunitySnapshot(houseId, user)` returns all `24` houses for the house switcher while scoping resident members, sparks, participants, and messages to the selected house's city (plus `coffee_roulette` sparks); `getAdminCommunityOverview()` returns the full global `6`-city dataset.
- `matcher.ts` (`scoreMemberToSpark`, `generateProactiveSparks`, `computeBuddyMatches`, `computeCommunityHealth`, `buildSparkIcs`, `buildSparkWhatsAppText`) runs deterministically in pure TypeScript with same-city clustering (`${city}::${tag}::${slot}`), `0–100` match scoring, quorum transition rules (`joined >= minParticipants -> confirmed`), and Ops isolation/retention calculations.
- `calculateBatchSplit()` (`split.ts`) remains preserved and verified (`distributeCents`).
