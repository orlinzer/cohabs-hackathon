# Usage & Getting Started — Cohabs Pantry

## 1. Quickstart (Docker Compose)

Clone with submodules and start PostgreSQL + the Next.js app:

```sh
git clone --recurse-submodules https://github.com/orlinzer/cohabs-hackathon.git
cd cohabs-hackathon
./run.sh start
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/pantry`).

To stop cleanly:

```sh
./run.sh stop
```

---

## 2. Running the On-Demand Supermarket Scraper

The `cohab-hackathon-scriper` submodule runs locally on demand to fetch live Belgian supermarket prices (`Delhaize`, `Colruyt`, `Carrefour Market`) from Open Prices Belgium (`prices.openfoodfacts.org`) and upsert them into PostgreSQL `products`:

```sh
# Preview without writing to Postgres (uses live API or --offline fixture)
./run.sh scrape -- --dry-run --store delhaize --limit 6

# Write live Delhaize items into local Docker Postgres
./run.sh scrape -- --store delhaize --limit 8

# Force offline Belgian fixture
./run.sh scrape -- --offline --limit 6
```

To target DigitalOcean Postgres from your local machine:

```sh
DATABASE_URL="<digitalocean-postgres-url>" DATABASE_CA_CERT="$(cat ca.crt)" ./run.sh scrape -- --store delhaize --limit 8
```

---

## 3. Admin Console Access (`orlinzer@gmail.com`)

The Admin Console (`/admin`) is strictly protected by server-side RBAC (`requireRole("admin")`):

1. Sign up on `/signup` with `orlinzer@gmail.com` (set via `INITIAL_ADMIN_EMAIL`, automatically granted `admin` role and protected from demotion).
2. All other signups automatically receive the `member` role.
3. As an admin, visit `/admin` to:
   - Grant or revoke `admin` access for other users and link users to housemate profiles.
   - Create additional Cohabs houses and copy `/join/<inviteCode>` links.
   - Review scraped/custom products, edit EUR prices, delete non-seed products, and inspect `scrape_runs` logs.
   - Audit confirmed `batch_orders` and reset demo data.

---

## 4. `./run.sh` Command Reference

Run `./run.sh help` at any time:

```sh
./run.sh help          # List all commands
./run.sh start         # Start Docker Compose stack (db + web)
./run.sh stop          # Stop Docker Compose stack
./run.sh restart       # Stop and start Docker Compose stack
./run.sh build         # Build Docker Compose images
./run.sh migrate       # Run Drizzle migrations against DATABASE_URL
./run.sh scrape        # Run on-demand supermarket scraper
./run.sh test          # Verify typecheck, lint, tests, and build in all submodules
./run.sh validate-sh   # Validate POSIX shell syntax across run.sh and scripts/*.sh
./run.sh version       # Print VERSION.txt
```
