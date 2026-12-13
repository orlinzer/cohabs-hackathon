# System Architecture — Cohabs Meetups

## 1. Single-Repository Architecture (`v0.20.0`)

```text
cohabs-hackathon (Unified Single Repository)
├── src/                         # Next.js 16 App Router UI, API routes, Drizzle schema, pure matching & profile catalog logic
├── data/                        # SEED_COMMUNITY.json & VIDEO_STORYBOARD.json
├── drizzle/                     # SQL migrations (0000–0007)
├── app-scripts/                 # Node DB, seed & video scripts (migrate.mjs, build-seed-from-mock.mjs, *video*.mjs)
├── scripts/ + run.sh            # POSIX command runner modeled on linzer-examples-ffapp
├── .do/app.yaml                 # DigitalOcean App Platform spec (repo: orlinzer/cohabs-hackathon)
├── .github/workflows/           # ci.yml (dev/main PR verification) & deploy.yml (main -> DO App Platform)
├── docs/                        # Shared specs, architecture, design docs, and ADRs (ADR-005)
└── docker-compose.yml           # Postgres 17 + Next.js web container (context: .)
```

### Deployment Flow
- **`cohabs-hackathon`** hosts `.do/app.yaml`, `.github/workflows/deploy.yml`, `Dockerfile`, `data/`, and `app-scripts/migrate.mjs` (`npm run db:migrate`), deploying directly to DigitalOcean App Platform whenever `main` is updated (`./run.sh pr-dev-to-main`).
- **Pull Request CI (`.github/workflows/ci.yml`):** Runs `./run.sh validate-sh`, `docker compose config`, Postgres 17 migrations + `npm run test:integration`, `tsc --noEmit`, `eslint`, unit tests, and `next build` on `dev` and `main`.

---

## 2. Critical Engineering Invariants

1. **Next.js 16 `cacheComponents: true` (`next.config.ts`):**
   - Dynamic `GET` handlers that do not read `cookies()` (`GET /api/health`, `GET /api/version`, `GET /api/community`) **must** call `await connection()` from `next/server`.
   - Components reading `cookies()`, `usePathname()`, `useParams()`, or `searchParams` **must** sit inside `<Suspense>` boundaries (`AccountAuthCard`, `BottomNav`, `DashboardContent`, `AdminContent`, `JoinInvitePage`, `CommunityAuthGate`).
2. **Next.js 16 Proxy (`src/proxy.ts`):**
   - Route protection lives in `src/proxy.ts` (never `middleware.ts`), guarding `/feed/:path*`, `/home/:path*`, `/chat/:path*`, `/perks/:path*`, `/matches/:path*`, `/explore/:path*`, `/meetups/:path*`, `/onboarding/:path*`, `/account/:path*`, `/join/:path*`, `/dashboard/:path*`, and `/admin/:path*` optimistically while `src/lib/auth.ts` (`requireAuth()` / `requireRole("admin")`) enforces full DB session & role verification inside `<Suspense>` boundaries (`/pitch` remains intentionally open as the live auditorium QR presentation screen).
   - `GET /login` and `GET /signup` accept `?switch=1` so an already-authenticated user can sign into or create a different account cleanly without triggering an auto-redirect away from `/login` before authenticating.
   - Authentic 5-tab Cohabs mobile app navigation lives in `src/components/app-shell.tsx` (`Feed` `/feed`, `Home` `/home`, `Chat` `/meetups`, `Community` `/matches` + `/explore`, `You` `/account` + `/perks`), paired with official `@hackathon/ui` components (`src/components/ui/*`, `src/components/hackathon/*`), `src/lib/gemini-matcher.ts` (server-only `@google/genai` 3-stage pipeline), `NotificationCenterModal` (Web Notification demo push + Daily/Weekly Summary digest preview), and additive Postgres schemas `0005`–`0007`.
3. **DigitalOcean Dev Database (`app-scripts/migrate.mjs` & `src/db/index.ts`):**
   - `app-scripts/migrate.mjs` applies `drizzle/*.sql` directly in `public` using `pg_advisory_lock(74839201)` and `"__drizzle_migrations"` **without** executing `CREATE SCHEMA` (avoids SQLSTATE `42501: permission denied for database db`).
   - Both `src/db/index.ts` and `app-scripts/migrate.mjs` strip `sslmode` from `DATABASE_URL` when `DATABASE_CA_CERT` is present so `node-postgres` trusts the DigitalOcean CA certificate without `SELF_SIGNED_CERT_IN_CHAIN`.
4. **Build-Time DB Independence:**
   - `getPool()` initializes lazily on first query so `next build` succeeds in CI with no `DATABASE_URL`.
5. **Pure Testable Utilities (`src/lib/matcher.ts`, `cohabs-app-data.ts`, `cohabs-perks.ts`, `cohabs-profile-catalog.ts`, `remembered-accounts.ts`, `admin-user-policy.ts`, `version.ts`, `gemini-config.ts`, `video-storyboard.ts`):**
   - Keep pure business-logic modules free of `server-only`, React, and DB imports so `node --test` runs them directly in Node.
   - **Zero Payment Sharing (`v0.20.0`):** Legacy `split.ts`, `pantry-store.ts`, `/api/pantry/*`, and Dinner Kit cost splitting were removed.
6. **App Platform `NODE_ENV` Scope (`.do/app.yaml`):**
   - `NODE_ENV=production` is scoped to `RUN_TIME` only so `npm install` includes `devDependencies` during build, and `DEMO_MODE` defaults to `"false"` for credentialed authentication.

---

## 3. Client State, Remembered Accounts & Live Sync

- `CommunityProvider` (`cohab-hackathon-ui/src/components/community-provider.tsx`) receives verified `initialUser` from `src/app/(community)/layout.tsx`, hydrates initial state from `data/SEED_COMMUNITY.json`, syncs with `GET /api/community?houseId=...` on mount, on window `focus`, and every 12s while the tab is visible, and redirects to `/login` on HTTP `401`.
- The server resolves `currentMemberId` automatically via `house_members.user_id` (`ensureLinkedCommunityMember`) so signed-in actions always map cleanly to the authenticated user's resident profile (provisioning default interests/availability on first login so new signups see immediate matches).
- `cohabs_remembered_accounts_v1` in `localStorage` (`src/lib/remembered-accounts.ts`) persists **only** `{ email, name, initials, lastSignedInAt }` (never passwords or session tokens) on the current device even after Sign Out, rendering one-tap email prefill + inline **Forget** / **Forget all** buttons directly on `/login`.
- Per-device `cohabs_active_house_id` lives in `localStorage` while offline snapshot fallback uses `cohabs_community_state_v1`.
- **Clean `/account` (`You` Tab), Native Ask Alfred Bar / Chat, Notifications & Inbox Threads (`v0.21.0` -> `v0.22.0`):** `src/app/(community)/account/page.tsx` renders `<Suspense><ProfilePreferencesClient /></Suspense>` without trailing auth clutter below `Log out`. Profile editing (`?view=edit-profile`), milestones (`?view=milestones`), native `Feedback` (`?view=feedback`), `My stay` (`?view=my-stay`), read-only `Payments` (`?view=payments` — zero payment sharing), and Settings (`?view=settings`, grouping `Account settings`, `Preferences`, **`Meetups & Alfred`**, and `Legal`) are URL-backed via `useSearchParams()` inside `<Suspense>`. `AskAlfredBar` (`src/components/cohabs-ui.tsx`) renders the Cohabs two-piece white split capsule (`10.19.53`), floats as a centered compact `Ask Alfred` capsule on scroll (`10.19.45`), and opens a full-screen `Alfred` conversation screen (`10.19.27`) featuring `"Plan a meetup"` in `#BDD1FF` blue as the top option opening `WeekendOptInModal`. The header bell opens `NotificationCenterModal` (`src/components/notification-center-modal.tsx`) displaying the native Cohabs `Notifications` view (`10.18.59`), while `AlfredPushDigestModal` lives inside `Settings -> Meetups & Alfred -> Alfred notifications & quiet hours` (`?view=settings-alfred`). On `/meetups` (`Chat`), pure `buildCohabsChatThreads()` (`src/lib/cohabs-profile-catalog.ts`) + `src/components/cohabs-chat-views.tsx` (`CohabsThreadOverlay`, `AlfredButlerIllustration`, `WavingSmileyHandIllustration`, `StartConversationModal`) render authentic `All`, `Tickets`, `Members`, `Clubs`, and `Events` tabs and full-screen Cohabs conversation bubbles (`10.57.52`), while keeping the `Meetups` tab and all live Postgres-synced Meetup rooms/lock-ins/messages unchanged.

---

## 7. Automated Pitch Video Pipeline (`TEC-009`, `v0.17.0` → `v0.18.0`)

- **Trigger & CLI Wrapper:** POSIX `scripts/generate-video.sh` (`./run.sh generate-video [--local]`) delegates to `app-scripts/generate-demo-video.mjs` without affecting `src/` runtime bundles or Docker/DigitalOcean builds. `--local` runs Docker Postgres + local `next start` (`127.0.0.1:3105`) with a disposable local admin for end-to-end 9-scene capture without mutating production.
- **Data-Driven Storyboard:** `data/VIDEO_STORYBOARD.json` + pure Node-testable `src/lib/video-storyboard.ts` define all `9` scenes (`kind: "mobile" | "diagram" | "desktop"`, excluding `/pitch` and branding product copy strictly as **Alfred**), `targetTotalDurationSec: 150`, and duration calibration helpers.
- **Pipeline Stages:**
  1. `app-scripts/fetch-phone-frame.mjs`: Fetches/calibrates high-DPI titanium phone bezel, desktop browser frame, and rounded aperture mask into `app-scripts/assets/`.
  2. `app-scripts/render-matchmaking-diagram.mjs`: Renders the single Matchmaking Algorithm diagram to `docs/usage/alfred-matchmaking-diagram.png` and `out/video-work/diagrams/scene-05.png`.
  3. `app-scripts/generate-video-narration.mjs`: Synthesizes SHA-256 cached scene audio via Gemini TTS (`gemini-2.5-flash-preview-tts`, `AUDIO` modality, `L16` PCM -> 48kHz stereo `.wav`) and auto-calibrates tail silence (`calibrateSceneDurations`) to hit `targetTotalDurationSec` (`~150s`).
  4. `app-scripts/record-demo-video.mjs`: Drives headless Chromium (`playwright-core` + local `/usr/bin/google-chrome`) with animated finger touch/scroll & desktop cursor ripples across mobile (`414×896` Scenes 1–4, 6–8) and desktop (`1120×700` Scene 9 `/admin`).
  5. `app-scripts/compose-demo-video.mjs`: Renders 1920×1080 Cohabs editorial caption overlays ("Alfred · Cohabs Meetups"), composites `mobile` (titanium phone bezel), `diagram` (Matchmaking Algorithm), and `desktop` (browser window frame), muxes audio, and concatenates `out/cohabs-meetups-pitch-demo.mp4` (`h264`/`yuv420p` + `aac`, gitignored under `out/`).
