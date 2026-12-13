# API & Integrations

## 1. Community Matching Endpoints

With `DEMO_MODE=false` (default), all `/api/community/*` read/write endpoints require an authenticated session (`401 Unauthorized` when missing), and `POST /api/community/reset` + `/api/admin/*` require an `admin` role (`403 Forbidden` for members).

| Method & Path | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Runs `SELECT 1` against Postgres (`200` connected / `503` disconnected) |
| `GET /api/version` | Public (`Cache-Control: no-store`) | Returns deployed version payload `{ name, version, tag, source, commitSha, environment, ai }` (`src/lib/version.ts` + `src/lib/gemini-config.ts`) |
| `GET /api/community?houseId=...` | Authenticated (`401` if anon) | Auto-seeds community houses/members/meetups if empty, auto-links `house_members.user_id`, and returns `{ house, houses, members, meetups, participants, messages, demoMode, currentUser, currentMemberId, health }` |
| `POST /api/community/match` | Authenticated | Runs 3-stage matching (`gemini-matcher.ts` / `matcher.ts`) for the active city/house or resident and persists new non-duplicate Meetups |
| `POST /api/community/meetups` | Authenticated | Creates a custom or 2-person buddy Meetup and automatically joins the creator |
| `POST /api/community/meetups/[id]/respond` | Authenticated | Records `join`, `pass`, `leave`, `lock_in`, or `tentative` and updates Meetup status to `confirmed` when `joined >= minParticipants` |
| `POST /api/community/meetups/[id]/finalize` | Authenticated | Locks a group-finalized `finalizedPlan` in chat and posts a confirmation message |
| `POST /api/community/meetups/[id]/messages` | Authenticated | Posts a group icebreaker chat message to `meetup_messages` |
| `PATCH /api/community/members/[id]` | Authenticated | Updates `interests`, `wantToTry`, `availability`, `groupSizePref`, `socialScope`, `socialScopes`, `preferredTimeWindow`, `optedInThisWeekend`, `weekendNote`, notification caps, quiet hours, or pause toggle |
| `POST /api/community/join` | Authenticated | Joins a Cohabs house via `inviteCode` with optional initial interests & availability |
| `POST /api/community/reset` | Admin (`403` for members) | Resets houses, members, meetups, participants, and messages back to `SEED_COMMUNITY.json` |
| `GET/POST/DELETE /api/admin/community` | Admin only | Inspects Ops Health & Retention Radar metrics, triggers city-wide or isolated-resident Auto-Match, and cancels/moderates Meetups |

## 2. Auth & Strict Admin RBAC Endpoints

| Method & Path | Access | Description |
| --- | --- | --- |
| `POST /api/auth/signup` | Public | Registers user (`orlinzer@gmail.com` gets `admin`; all others get `member`) |
| `POST /api/auth/login` | Public | Verifies scrypt hash and sets HTTP-only `cohabs_session` cookie |
| `POST /api/auth/logout` | Public | Revokes session in DB and clears cookie |
| `GET /api/me` | Authenticated | Returns current user (`401` if unauthenticated) |
| `GET/PATCH/DELETE /api/admin/users` | Admin only (`403` for members) | List users, grant/revoke `admin` (owner protected), assign user house, link `house_members.user_id`, or remove non-owner users (`DELETE ?userId=<uuid>`) |
| `GET/POST /api/admin/houses` | Admin only | List or create Cohabs houses |

*(Note: Legacy `/api/pantry/*`, `/api/admin/orders`, `/api/admin/products`, and `/api/community/meetups/[id]/dinner-kit` endpoints were removed in `v0.20.0`.)*
- **`v0.9.0` Community APIs & Gemini Server Integration (`cohab-hackathon-ui`):**
  - `GET / POST / DELETE /api/community/availabilities` manages 3-mode flexible resident availability records (`specific_date`, `recurring_weekday`, `calendar_sync`).
  - `POST /api/community/match` runs `src/lib/gemini-matcher.ts` (`import "server-only"`; reads `GEMINI_API_KEY` server-side via `@google/genai`): Stage 1 filter (incl. same-slot RSVP conflict check & budget enforcement) -> Stage 2 `gemini-embedding-2` cosine similarity (`0.40 * interest + 0.30 * availability + 0.20 * perk_fit + 0.10 * novelty`) -> Stage 3 `gemini-4-hydrogen` / `gemini-3.5-flash-lite` structured JSON proposal synthesis with automatic deterministic fallback when offline or rate-limited.
- **`v0.10.0` Admin House Assignment, Onboarding & Persistence Fixes (`cohab-hackathon-ui`):**
  - `signupAction` redirects newly registered users to `/onboarding` (unless an explicit `/join/[code]` target is set); `ensureLinkedCommunityMember` assigns new demo accounts randomly to `flagey-10` or `jourdan-20`, and `getCommunitySnapshot` locks non-admin users to their assigned house.
  - `PATCH /api/admin/users` adds `{ assignHouseUserId, houseId }` via `assignUserHouse(...)` so Admins can reassign any member's Cohabs house directly from `/admin -> Users`.
  - `POST /api/community/sparks/[id]/respond` returns `{ spark, participant, snapshot }` so `CommunityProvider` reconciles state atomically with a `mutationEpochRef` race guard against 12s background polls.
- **`v0.11.0` Meetups API Canonicalization & Demo Push Notification Center (`cohab-hackathon-ui`):**
  - Replaced all `/api/community/sparks/*` endpoints cleanly with `/api/community/meetups`, `/api/community/meetups/[id]/respond`, `/api/community/meetups/[id]/messages`, `/api/community/meetups/[id]/finalize`, and `/api/community/meetups/[id]/dinner-kit`; removed unused `/api/community/kudos` & `/api/community/availabilities`; updated `/api/admin/community` (`?meetupId=` and `meetups` overview payload).
  - Updated `gemini-matcher.ts` default models (`text-embedding-004` / `gemini-2.5-flash` configurable via `GEMINI_EMBEDDING_MODEL` & `GEMINI_PROPOSAL_MODEL`) when `GEMINI_API_KEY` is provided (Cohabs MCP only exposes hackathon event metadata and provides no AI inference tools).
  - `NotificationCenterModal` exercises `checkMemberSuggestionBudget()` + browser `Notification` API + WhatsApp/clipboard Daily/Weekly Summary export cleanly via `PATCH /api/community/members/[id]`.
- **`v0.12.0` Admin User Removal (`cohab-hackathon-ui`):**
  - `DELETE /api/admin/users?userId=<uuid>` (also accepting `{ userId }` JSON body fallback) invokes `deleteUserAccount(...)` inside a Postgres transaction: returns `401`/`403` when unauthorized, `400` on invalid UUID or policy violation (owner email `INITIAL_ADMIN_EMAIL`, self-removal, or last admin), `404` when missing, and `200 { ok: true, deletedUser, removedMemberIds }` after deleting synthetic `cm-<uuid8>-*` / `m-<uuid8>` `house_members` rows, unlinking seeded `house_members` rows (`user_id = NULL`), and deleting the `users` row (cascading `sessions`).
- **`v0.14.0` Deployed Version Check Endpoint:**
  - `GET /api/version` (public, `await connection()`, `Cache-Control: no-store`) returns `{ name: "cohabs-hackathon", version, tag: "v" + version, source: "VERSION.txt" | "package.json" | "unknown", commitSha, environment, ai }` so operators can verify the active deployed release cleanly.
- **`v0.15.0` Live Gemini API Integration (`v0.26.0` retired cloud key):**
  - `.do/app.yaml` sets `GEMINI_PROPOSAL_MODEL=gemini-2.5-flash` and `GEMINI_EMBEDDING_MODEL=gemini-embedding-001` (cloud `GEMINI_API_KEY` secret wiring and the hackathon DigitalOcean deployment were retired in `v0.26.0`, so runtime falls back cleanly to deterministic matching unless an optional local `GEMINI_API_KEY` is provided in `.env`).
  - `POST /api/community/match` uses `resolveGeminiConfig()` and `extractJsonObjectText()` (`src/lib/gemini-config.ts`), returns `usedLiveEmbedding` & `usedModel` metadata alongside `engineMode`, and logs sanitized server warnings on fallback without ever exposing `GEMINI_API_KEY`.
  - `GET /api/version` includes non-secret `ai: { provider: "gemini", configured, proposalModel, embeddingModel }`.
