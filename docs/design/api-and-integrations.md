# API & Integrations

## 1. Public & Pantry Endpoints (`cohab-hackathon-ui`)

When `DEMO_MODE=true` (default for demo), Pantry write endpoints allow 1-click demo interaction; when `DEMO_MODE=false`, writes require an authenticated session (`401` otherwise).

| Method & Path | Description |
| --- | --- |
| `GET /api/health` | Runs `SELECT 1` against Postgres (`200` connected / `503` disconnected) |
| `GET /api/pantry?houseId=...` | Auto-seeds if empty and returns `{ house, houses, catalog, members, batch, latestOrder, recentOrders, demoMode }` |
| `PATCH /api/pantry/members/[id]` | Toggles `isAwayThisWeek` or updates `dietary` |
| `POST /api/pantry/batch` | Adds or increments a batch item |
| `PATCH /api/pantry/batch/[id]` | Updates `quantity`, `status`, `splitMode`, `optedInMemberIds`, or `isRecurring` |
| `DELETE /api/pantry/batch/[id]` | Removes a batch item |
| `POST /api/pantry/products` | Creates a custom house catalog item (`source: "custom"`) |
| `POST /api/pantry/houses` | Creates a new Cohabs house with unique `inviteCode` |
| `POST /api/pantry/join` | Joins an existing house by `inviteCode` |
| `POST /api/pantry/orders` | Creates a `batch_orders` snapshot with reference code & summary text |
| `POST /api/pantry/reset` | Resets houses, members, batch, orders, and custom products back to `SEED_CATALOG.json` |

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
