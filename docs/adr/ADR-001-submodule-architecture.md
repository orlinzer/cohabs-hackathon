# ADR-001: Multi-Submodule Repository Topology

- **Status:** Accepted
- **Context:** The project now consists of a Next.js cloud-deployed application, an on-demand local supermarket scraper, and shared orchestration/docs modeled after `linzer-examples-ffapp`.
- **Decision:** Split into two private submodules inside `cohabs-hackathon`:
  - `cohab-hackathon-ui` (`orlinzer/cohab-hackathon-ui`): Self-contained Next.js app, Drizzle migrations, `.do/app.yaml`, and `.github/workflows/deploy.yml` listening directly to UI commits.
  - `cohab-hackathon-scriper` (`orlinzer/cohab-hackathon-scriper`): Standalone TypeScript/Node CLI scraper updating PostgreSQL on demand.
  - `cohabs-hackathon` (parent): Shared `./run.sh`, `scripts/*.sh`, `docker-compose.yml`, and `docs/`.
- **Consequences:** DigitalOcean App Platform deploys cleanly on `cohab-hackathon-ui` pushes without needing monorepo build filters, while local developers orchestrate everything via `./run.sh`.
