# Live User Demo & End-to-End Test Playbook — Cohabs Meetups

This playbook provides a repeatable **6-minute Hackathon live stage script** AND a **full end-to-end QA checklist** covering every feature shipped through `v0.16.0` inside the native Cohabs resident app shell. *(Looking to record a standalone short pitch video without `/pitch`? Use the shot-by-shot [Short Pitch Video User Flow](./video-demo-user-flow.md).)*

- **Production URL:** https://cohabs-hackathon-2dp2h.ondigitalocean.app
- **Local URL:** http://localhost:3000 (via `./run.sh start` or `npm run dev`)
- **Primary Demo Viewport:** `390×844` mobile (browser DevTools responsive mode or real phone), plus optional **Desktop / Second Phone** for live 12-second multi-device sync & `/admin` Ops Radar.

---

## Pre-Demo Preparation Checklist (Do 5 Minutes Before Presenting)

1. **Check Live Deployment & Gemini Status (Open URL in browser or terminal):**
   - Visit `https://cohabs-hackathon-2dp2h.ondigitalocean.app/api/version`
   - **Pass Criteria:** HTTP `200`, `"version"` matches current release tag (`0.16.0`+ after merge), and `"ai": { "provider": "gemini", "configured": true, "proposalModel": "gemini-2.5-flash", "embeddingModel": "gemini-embedding-001" }`.
   - Visit `https://cohabs-hackathon-2dp2h.ondigitalocean.app/api/health`
   - **Pass Criteria:** `{"status":"ok","database":"connected"}`.
2. **Prepare 2 Browser Sessions:**
   - **Phone / Mobile Window (`390×844`):** Incognito / clean browser session for signing up a fresh judge/demo resident (e.g., `demo-judge@cohabs-test.com`) and demonstrating first-time onboarding.
   - **Owner Laptop Window:** Signed in as Owner Admin (`orlinzer@gmail.com`) with tabs ready on `/admin`, `/pitch`, and Google AI Studio usage (`https://aistudio.google.com/usage`) if needed.
3. **Allow Browser Notifications (Optional for Stage 7):** If you want a real OS notification popup during the Demo Push test, have notification permission ready on the demo browser.

---

## Stage-by-Stage Live Flow & QA Checklist

### Stage 0 — Pre-Flight Security & Public Entry Verification (`30s`)
- **Actions:**
  1. In the fresh Incognito mobile window, try opening `/matches` and `/admin` while signed out.
  2. Open `/api/version` and `/api/health`.
- **Expected QA Result:**
  - Protected routes (`/matches`, `/feed`, `/home`, `/meetups`, `/explore`, `/perks`, `/account`, `/onboarding`, `/admin`) redirect cleanly to `/login` (`HTTP 307`).
  - Public endpoints `/api/version` (`Cache-Control: no-store`, zero secrets exposed) and `/api/health` return `HTTP 200` without login.

---

### Stage 1 — Auditorium QR Pitch & Resident Signup (`45s`)
- **Route:** `/pitch` → `/signup`
- **Presenter Script:** *"Before moving in, 5 out of 7 Cohabs residents told us they want to meet neighbors without the pressure of organizing events. Here is our live pitch screen — scan this QR code right now to join."*
- **Actions:**
  1. Open `/pitch` (on projector / desktop) showing official `@hackathon/ui` `Logo`, `Wordmark`, `QrCode`, the `5/7` survey highlights, and the official Cohabs Jury Rubric (`30%` Business & member impact, `25%` Innovation & creativity, `20%` Execution & demonstration, `15%` Feasibility & scalability, `10%` Pitch & storytelling).
  2. Click **Join & Test Live** (or open `/signup` on the `390×844` phone).
  3. Register a test resident (e.g., Name `Alex Judge`, Email `alex.demo@example.com`, Password `TestPassword123!`).
- **Expected QA Result:**
  - Signup creates a `member` role user in PostgreSQL, assigns a random demo Brussels house (`Flagey 10` or `Jourdan 20`), and automatically redirects to `/onboarding`.
  - Confirm `GET /admin` as this user redirects cleanly (`?error=forbidden`) rather than crashing.

---

### Stage 2 — 4-Step Guided Onboarding & First Live Gemini Match (`60s`)
- **Route:** `/onboarding`
- **Presenter Script:** *"New residents take 20 seconds in a calm 4-step wizard — no endless forms — and Alfred uses live Google Gemini embeddings + structured proposals to surface their first micro-group."*
- **Actions:**
  1. **Step 1 (Interests):** Toggle 3+ emoji interests (e.g. `Cooking`, `Running`, `Coffee`).
  2. **Step 2 (Want to Try or Learn):** Toggle 2+ emoji tags (e.g. `Padel`, `Sourdough Baking`).
  3. **Step 3 (Weekly Availability):** Toggle slots with full labels (e.g. `Friday Evening`, `Saturday Morning`, `Sunday Afternoon`) and set an exact time window (e.g. `18:00` to `22:00`), then click **Generate Meetups**.
  4. **Step 4 (First Meetup Picks):** Wait ~1–2s for `POST /api/community/match` (live `gemini-2.5-flash` + `gemini-embedding-001`), inspect Alfred's tailored cards, tap `"I'm In"` on one suggestion, then continue into `/matches` or `/feed`.
- **Expected QA Result:**
  - Progress bar advances `25% -> 50% -> 75% -> 100%`.
  - `/api/community/match` returns `201` with `engineMode: "gemini_live"`, `usedModel: "gemini-2.5-flash"` (or `"gemini-2.5-flash-lite"`), `usedLiveEmbedding: true`, non-empty `proposals`, and saves `Meetups` + starter chat message in PostgreSQL.

---

### Stage 3 — Native 5-Tab Cohabs App Shell & Real Mock House Data (`45s`)
- **Routes:** `/feed` → `/home`
- **Presenter Script:** *"Judges told us Meetups should feel native inside the Cohabs app — here is the authentic 5-tab shell: Feed, Home, Chat, Community, You — powered by real house, room, ticket, club, and birthday data."*
- **Actions:**
  1. Tap the **Feed** bottom tab (`/feed`): inspect the editorial `Newsreader` greeting, mint house banner, **Ask Alfred** bar, and **Perk-Powered Meetup** cards.
  2. Tap the **Home** bottom tab (`/home`): tap **Unlock door** pill (instant feedback toggle), inspect the house photo hero, weekly calendar, real **Room Occupancy & Avg Rent** (`rooms.csv`), open **Maintenance Tickets & Avg Solve Hours** (`tickets.csv`), and real **Upcoming Housemate Birthdays** (`members.csv`).
- **Expected QA Result:**
  - Zero horizontal overflow on `390px` viewport across `/feed` and `/home`.
  - No legacy `"Spark"` labels anywhere in headings, pills, or copy.
  - Non-admin user cannot switch to arbitrary other houses on `/account` (house assignment is locked to `/admin`).

---

### Stage 4 — Alfred Meetup Planner, Multi-Scope & Score Breakdown (`60s`)
- **Route:** `/matches` (Bottom tab: **Community**)
- **Presenter Script:** *"If a resident is suddenly free tonight, one tap opens the Alfred Meetup Planner with any day of the week, exact hours, multi-scope — My House Only, All Brussels, or Global Virtual — and transparent 40/30/20/10 match scoring."*
- **Actions:**
  1. Tap **Alfred Availability Check-In** / **Ask Alfred** to open the **Meetup Planner** (`WeekendOptInModal`).
  2. Confirm profile interests & city clubs are pre-populated; select **Mon–Sun** days + `18:30`–`22:00` time window + multi-select scopes (`House`, `City`, `Global Virtual`) + group size (`6–8 Social` or `Any size`) + an ad-hoc vibe (e.g., `"Board games or tacos"`), then submit **Save & Ask Alfred**.
  3. On a returned Meetup card, expand **"How Alfred calculated X% fit"** to inspect the `40% Interests · 30% Availability · 20% Perk Fit · 10% Novelty` breakdown + **Alfred notes** (`aiWhyMatched`).
  4. Tap **Pass** on one card (note it disappears and its `(activityTag, timeSlot)` won't be re-suggested on subsequent generations).
  5. Tap **`I'm In`** on a desired card and switch to another tab (`Feed`), wait a few seconds (or refresh) to verify `"I'm In"` stays persisted (`Going · Chat & Lock Plan`).
  6. Toggle to `Global Virtual` or open a `global_virtual` card and confirm the auto-generated Jitsi video link appears.
- **Expected QA Result:**
  - In-app Meetup generation works cleanly without artificial weekly cap blocks (unless Paused in settings).
  - `"I'm In"` and `"Pass"` persist reliably across 12-second background polls and page reloads.

---

### Stage 5 — City Clubs, People Directory & 22 Cohabs Perks (`45s`)
- **Routes:** `/explore` → `/perks`
- **Presenter Script:** *"Rather than replacing Cohabs Clubs and Perks, Meetups turns them into action — connecting real club members and partner discounts into small bookable outings."*
- **Actions:**
  1. Open `/explore`: browse **Clubs** (`clubs.csv` + `club_members.csv` real counts, 1-tap Join Club), **Events**, **People** (1-tap Buddy Meetup), and **Houses** (view all 24 houses across 6 cities).
  2. Open `/perks` (via `Feed` perk card or `You -> Perks`): filter categories (e.g. `Sport`, `Food & Drinks`), tap **Tero Padel** or **HelloFresh**, inspect **Offer terms**, tap to copy promo code, and optionally launch a Perk-Powered Meetup in one tap.
- **Expected QA Result:**
  - All 22 partner perks display complete copy and promo actions.

---

### Stage 6 — Anti-No-Show Lock-In, Group Chat & Food-Only HelloFresh Kits (`60s`)
- **Route:** `/meetups` (Bottom tab: **Chat**; `/chat` also redirects here cleanly)
- **Presenter Script:** *"To kill group-chat flakes, confirmed meetups have one-tap attendance Lock-In, finalized plan pinning, and — for cooking meetups only — an interactive Cohabs HelloFresh Dinner Box Split."*
- **Actions:**
  1. Open **Chat** (`/meetups`).
  2. Tap **Confirm Showing Up** (verifies status flips to **Locked In ✓** and raises the Show-Up Confidence meter).
  3. Post an icebreaker message in chat; on a second phone/browser (optional), observe it sync within `<= 12s`.
  4. Pin a **Group Finalized Plan** (time & spot).
  5. Test `.ics` calendar download / WhatsApp share button.
  6. Open a **food/cooking meetup** (e.g. `Flagey 10 Friday Ramen & Dinner Kit`): toggle between **Bring Items** (1-tap claim ingredient) and **Cohabs HelloFresh Box** (verify cent-exact per-person EUR breakdown + joined resident dietary alerts). Verify non-food meetups (runs/padel/virtual) do **not** show HelloFresh Dinner Kits.
- **Expected QA Result:**
  - No client crash or revert during chat, lock-in, or Dinner Kit toggling.

---

### Stage 7 — Calm Account Settings & Interactive Demo Push / Digest Center (`45s`)
- **Routes:** `/account` (Bottom tab: **You**) + **Bell Modal**
- **Presenter Script:** *"Residents never get spammed — Quiet Hours, Weekly Notification Caps, and Daily/Weekly Digests live under Account and are testable live via the Bell icon."*
- **Actions:**
  1. Open **You** (`/account`): note the clean decluttered layout (no Hero Points, Badges, Join by Code, or Flexible Availability Manager).
  2. Expand **Payments & Dinner Box Splits** to inspect live food split totals.
  3. Scroll to **Settings & Matching Preferences**: change **Weekly Notification Cap**, toggle **Delivery Mode** (`Daily / Weekly Summary`, `Instant Push`, `In-App Only`), adjust **Quiet Hours**, or toggle **Pause / Snooze Alfred Meetups**.
  4. Tap the **Bell** icon in the top Ask Alfred bar (or **Preview Summary / Test Push** in Settings) to open **Alfred Notifications & Digest**:
     - Under **Live Push Demo**: click **Allow Browser Push** (optional) and **Send Test Alfred Push** to see a live browser/in-app push notification (and notice Quiet Hours / Weekly Cap / In-App Only / Pause guardrails block or allow it live!).
     - Switch to the **Daily / Weekly Summary** tab and click **Copy Digest** or **Send to WhatsApp**.
- **Expected QA Result:**
  - Pushing respects `checkMemberSuggestionBudget()` (`canNotify`) live and increments the weekly notification counter when allowed.

---

### Stage 8 — Credentialed Account Switching & Remembered Accounts (`30s`)
- **Routes:** `/account` → `/login?switch=1`
- **Actions:**
  1. On `/account`, tap **Switch user** (or **Sign out**).
  2. On `/login?switch=1`, confirm `alex.demo@example.com` appears in the **Remembered on this device** card (showing name + email only, plus an inline **Forget** button, never passwordless login).
  3. Sign in with Owner Admin credentials (`orlinzer@gmail.com`).
- **Expected QA Result:**
  - Password is required to switch accounts (`DEMO_MODE=false`), and Admin Console button becomes visible for `orlinzer@gmail.com`.

---

### Stage 9 — Owner Admin Console: Ops Health Radar & User Management (`60s`)
- **Route:** `/admin`
- **Presenter Script:** *"For Cohabs Community Managers, the Owner Admin Radar turns social engagement into measurable retention lift, saves CM hours, and provides full RBAC user and house governance."*
- **Actions:**
  1. **Ops Health Radar tab:** Filter across **All Cities / 6 cities**, highlight real `leases.csv` **Stay-Length Lift** & **Lease <= 60d** renewal churn targets, **Occupancy %**, **Open Tickets**, and click **Auto-Match Meetup** on an isolated resident.
  2. **Meetups tab:** Audit active meetups and verify **Remove** moderates a meetup cleanly.
  3. **Users tab:**
     - Find `alex.demo@example.com` → change their **Cohabs House** dropdown (`Flagey 10` ↔ `Jourdan 20`).
     - Test **Grant admin** → **Revoke admin** on a non-owner user (confirm `orlinzer@gmail.com` displays **Protected** and cannot be demoted or removed).
     - Click **Remove** → **Confirm remove** next to `alex.demo@example.com` to cleanly delete the demo test user.
  4. **Houses tab:** Inspect house cards and test copying a `/join/<inviteCode>` invite link (or creating a test house).
- **Expected QA Result:**
  - Reassigning `alex.demo@example.com` updates their assigned house immediately; deleting `alex.demo@example.com` revokes sessions, deletes their synthetic `house_members` profile (`cm-*`), preserves seeded residents, and forgets them from local device accounts.

---

## Stage 10 — Post-Demo Cleanup & Troubleshooting
- **Clean up Demo Data Before Next Session:**
  - Remove any temporary demo accounts in `/admin -> Users`.
  - Optionally click **Reset Seed Data** in `/admin -> Meetups` (resetting Meetups/participants/messages back to `data/SEED_COMMUNITY.json` without wiping registered `users`).
- **Check Gemini Token Usage After Demo:**
  - Open https://aistudio.google.com/usage and https://console.cloud.google.com/billing to monitor RPM, token consumption, and remaining credits.
- **Verify Live Release State Anytime:**
  - Check `https://cohabs-hackathon-2dp2h.ondigitalocean.app/api/version` and `/api/health`.

---

## Jury Scoring Alignment Cheat Sheet

| Jury Criterion | Weight | Where Shown Live in This Flow |
| --- | :---: | --- |
| **Business & Member Impact** | `30%` | Stage 1 (`/pitch` 5/7 problem), Stage 5 (`/perks` 22 partner redemptions), Stage 9 (`/admin` `leases.csv` stay-length lift, renewal risk & CM hours saved) |
| **Innovation & Creativity** | `25%` | Stage 2 & Stage 4 (zero-organizer Gemini 3-stage matching, transparent `40/30/20/10` fit + Alfred Planner), Stage 6 (food-only HelloFresh Dinner Box splits), Stage 7 (Quiet Hours / Budget push guardrails) |
| **Execution & Demonstration** | `20%` | Stage 3 (`Feed` & `Home` native 5-tab Cohabs aesthetic + real `rooms.csv` / `tickets.csv` / `members.csv` data), Stage 6 (live lock-in & 2-phone chat sync), Stage 7 (live Bell push test) |
| **Feasibility & Scalability** | `15%` | Stage 0 (`/api/version` + `/api/health` on DigitalOcean + Postgres 17), Stage 5 (24 houses / 6 cities / 532 residents + clubs), Stage 8–9 (real auth + Owner RBAC) |
| **Pitch & Storytelling** | `10%` | Stage 1 (`/pitch` QR auditorium hook) -> Stage 2 (`20s` onboarding) -> Stage 9 (`/admin` retention ROI) |
