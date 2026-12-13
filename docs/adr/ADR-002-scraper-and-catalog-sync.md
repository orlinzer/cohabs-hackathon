# ADR-002: On-Demand Supermarket Scraper via Open Prices Belgium + Postgres

- **Status:** Accepted
- **Context:** Live retail websites (Delhaize/Colruyt) frequently block automated scrapers with anti-bot challenges, while the demo needs real Belgian supermarket data on demand without running background cron jobs in production.
- **Decision:** Build `cohab-hackathon-scriper` as an on-demand CLI (`./run.sh scrape`) that queries the public Open Prices Belgium API (`prices.openfoodfacts.org`) for Belgian `Delhaize`, `Colruyt`, and `Carrefour Market` EUR entries, validates with Zod, falls back cleanly to a curated Belgian fixture if offline, upserts into `products` (`external_code` unique key), and records audit rows in `scrape_runs`.
- **Consequences:** Zero risk of cloud anti-bot bans during pitch demos, fast local execution, and instant visibility of freshly scraped items in `/catalog` and `/admin`.
