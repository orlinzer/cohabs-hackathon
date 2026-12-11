# API & Integrations

## 1. Public & Pantry Endpoints (`cohab-hackathon-ui`)

With `DEMO_MODE=false` (default), all Pantry read/write endpoints require an authenticated session (`401 Unauthorized` when missing), and `POST /api/pantry/reset` requires an `admin` role (`403 Forbidden` for members). Setting `DEMO_MODE=true` explicitly re-enables open demo access only for isolated local staging if needed.

| Method & Path | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Runs `SELECT 1` against Postgres (`200` connected / `503` disconnected) |
| `GET /api/pantry?houseId=...` | Authenticated (`401` if anon) | Auto-seeds if empty, auto-links/creates `house_members.user_id` for the signed-in user, and returns `{ house, houses, catalog, members, batch, latestOrder, recentOrders, demoMode, currentUser, currentMemberId }` |
| `PATCH /api/pantry/members/[id]` | Authenticated | Toggles `isAwayThisWeek` or updates `dietary` |
| `POST /api/pantry/batch` | Authenticated | Adds or increments a batch item |
| `PATCH /api/pantry/batch/[id]` | Authenticated | Updates `quantity`, `status`, `splitMode`, `optedInMemberIds`, or `isRecurring` |
| `DELETE /api/pantry/batch/[id]` | Authenticated | Removes a batch item |
| `POST /api/pantry/products` | Authenticated | Creates a custom house catalog item (`source: "custom"`) |
| `POST /api/pantry/houses` | Authenticated | Creates a new Cohabs house with unique `inviteCode` |
| `POST /api/pantry/join` | Authenticated | Joins an existing house by `inviteCode` |
| `POST /api/pantry/orders` | Authenticated | Creates a `batch_orders` snapshot with reference code & summary text |
| `POST /api/pantry/reset` | Admin (`403` for members) | Resets houses, members, batch, orders, and custom products back to `SEED_CATALOG.json` |

## 2. Auth & Strict Admin RBAC Endpoints

| Method & Path | Access | Description |
| --- | --- | --- |
| `POST /api/auth/signup` | Public | Registers user (`orlinzer@gmail.com` gets `admin`; all others get `member`) |
| `POST /api/auth/login` | Public | Verifies scrypt hash and sets HTTP-only `cohabs_session` cookie |
| `POST /api/auth/logout` | Public | Revokes session in DB and clears cookie |
| `GET /api/me` | Authenticated | Returns current user (`401` if unauthenticated) |
| `GET/PATCH /api/admin/users` | Admin only (`403` for members) | List users, grant/revoke `admin` (owner protected), link `house_members.user_id` |
| `GET/POST /api/admin/houses` | Admin only | List or create Cohabs houses |
| `GET/PATCH/DELETE /api/admin/products` | Admin only | Inspect catalog + `scrape_runs`, edit prices, delete non-seed items |
| `GET /api/admin/orders` | Admin only | Audit all confirmed `batch_orders` |

## 3. Scraper Integration (`cohab-hackathon-scriper`)

- Queries `https://prices.openfoodfacts.org/api/v1/prices` filtered to Belgian supermarket locations (`Delhaize` `1408`/`1411`, `Carrefour Market` `2334`, `Colruyt` `3822`/`5881`/`1545`) in `EUR`, falling back to `src/offline-fixture.ts` if offline.
- Upserts normalized products into `products` on `external_code` and logs each execution in `scrape_runs`.
