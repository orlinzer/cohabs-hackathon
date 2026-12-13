# Usage & Getting Started — Cohabs Meetups

> **Live Demo, Video & QA Guides:**
> - [Live User Demo & End-to-End Test Playbook](./live-demo-and-test-flow.md) — 6-minute stage walkthrough, full QA checklist, and jury rubric mapping
> - [Short Pitch Video User Flow](./video-demo-user-flow.md) — Shot-by-shot **2:30** walkthrough (with [Matchmaking Algorithm Diagram](./alfred-matchmaking-diagram.png), live `/admin`, & `./run.sh generate-video --local`, excludes `/pitch`)

## 1. Quickstart (Docker Compose)

Clone the repository and start PostgreSQL + the Next.js app:

```sh
git clone https://github.com/orlinzer/cohabs-hackathon.git
cd cohabs-hackathon
./run.sh start
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/feed` once signed in).

To stop cleanly:

```sh
./run.sh stop
```

---

## 2. Admin Console Access (`orlinzer@gmail.com`)

The Admin Console (`/admin`) is strictly protected by server-side RBAC (`requireRole("admin")`):

1. Sign up on `/signup` with `orlinzer@gmail.com` (set via `INITIAL_ADMIN_EMAIL`, automatically granted `admin` role and protected from demotion).
2. All other signups automatically receive the `member` role.
3. As an admin, visit `/admin` to:
   - Grant or revoke `admin` access for other users and assign/link users to housemate profiles.
   - Create additional Cohabs houses and copy `/join/<inviteCode>` links.
   - Monitor Multi-City House Health Radar, isolated-resident Auto-Match triggers, Meetup moderation, and Seed Reset controls.

---

## 3. `./run.sh` Command Reference

Run `./run.sh help` at any time:

```sh
./run.sh help          # List all commands
./run.sh start         # Start Docker Compose stack (db + web)
./run.sh stop          # Stop Docker Compose stack
./run.sh restart       # Stop and start Docker Compose stack
./run.sh build         # Build Docker Compose images
./run.sh migrate       # Run Drizzle migrations (app-scripts/migrate.mjs) against DATABASE_URL
./run.sh test          # Verify typegen, tsc, eslint, unit tests, and build in cohabs-hackathon
./run.sh validate-sh   # Validate POSIX shell syntax across run.sh and scripts/*.sh
./run.sh generate-video # Build 2:30 16:9 narrated MP4 pitch video (--local runs self-contained DB + server)
./run.sh version       # Print VERSION.txt
./run.sh version-update <X.Y.Z>  # Bump & sync VERSION.txt, package.json, package-lock.json (required pre-PR to dev)
```

Verify the active release version and optional Gemini AI readiness at runtime via public [`GET /api/version`](../../src/app/api/version/route.ts) (`{ name, version, tag, source, commitSha, environment, ai }`).

### Offline Deterministic Mode & Optional Local Gemini API
- **Default (`GEMINI_API_KEY=` unset):** Works out of the box with zero external API keys using deterministic vector similarity and perk-aware proposals.
- **Optional Local Gemini Key:** Set `GEMINI_API_KEY=<your-key>` in `.env` (gitignored) before `./run.sh start` / `npm run dev`, and verify `"ai.configured": true` on `GET /api/version`.
