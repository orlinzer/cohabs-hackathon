# Data & Storage Design

## 1. PostgreSQL Tables (`cohab-hackathon-ui/src/db/schema.ts`)

| Table | Purpose | Key Columns |
| --- | --- | --- |
| `users` | Auth accounts & RBAC | `id` (uuid), `email` (unique), `password_hash` (scrypt), `role` (`member` \| `admin`) |
| `sessions` | HTTP-only sessions | `id` (uuid), `token_hash` (SHA-256 unique), `user_id` (FK cascade), `expires_at` |
| `houses` | Multi-house support | `id` (text PK), `name`, `neighborhood`, `next_batch_cutoff`, `delivery_fee_eur`, `invite_code` (unique) |
| `products` | Shared catalog (seed + scraped + custom) | `id`, `name`, `brand`, `store`, `category`, `unit`, `price_eur`, `image_url`, `dietary_tags` (jsonb), `is_staple`, `source` (`seed`\|`scraped`\|`custom`), `external_code` (unique), `last_scraped_at` |
| `scrape_runs` | Scraper audit log | `id` (uuid), `store`, `source`, `status`, `items_fetched`, `items_upserted`, `notes`, `started_at`, `finished_at` |
| `house_members` | Housemates & presence | `id`, `house_id`, `user_id` (nullable FK), `name`, `room`, `avatar_initials`, `dietary`, `is_away_this_week` |
| `batch_items` | Queued weekly items | `id`, `house_id`, `product_id`, `quantity`, `status`, `split_mode`, `opted_in_member_ids` (jsonb), `added_by_member_id`, `is_recurring` |
| `batch_orders` | Confirmed weekly manifests | `id` (uuid), `house_id`, `reference_code`, `total_eur`, `active_member_count`, `summary_text`, `confirmed_by_member_id`, `created_at` |

### Migrations
- `0000_friendly_warbound.sql` — `users`, `sessions`, `user_role` enum
- `0001_rapid_bloodaxe.sql` — `house_members`, `batch_items`, `batch_orders`
- `0002_remarkable_meggan.sql` — `houses`, `products`, `scrape_runs`, and `house_id` / `is_recurring` / `user_id` columns

## 2. Cent-Exact Split Calculation (`split.ts`)

`calculateBatchSplit()` converts EUR amounts to integer cents and applies `distributeCents(totalCents, count)` (largest-remainder cent allocation) to both per-item shares and the flat `€5.95` delivery fee. This guarantees:

$$\sum_{m \in \text{members}} \text{total}_m = \text{grandTotal}$$

with zero `±€0.01` rounding drift.
