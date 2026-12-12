# Pitch Video User Flow & Storyboard — Cohabs Meetups (2:30 Walkthrough)

A camera-ready **2:30 (`150 second`) product walkthrough** following a new Cohabs resident and her Community Manager through every Cohabs Meetups feature — **without using `/pitch`**. Includes a standalone explanation + diagram of **Alfred's Matchmaking Algorithm** and an automated one-command `.mp4` generator (`./run.sh generate-video --local`).

- **Recording URL:** https://cohabs-hackathon-2dp2h.ondigitalocean.app/signup *(or local `http://127.0.0.1:3105/signup` via `--local`)*
- **Target Video Format:** `1920×1080` (`16:9`, 30fps `H.264` + `AAC`), `~150s` (`2:30`), framed phone (`414×896` with animated finger touch & scroll indicators) + full-screen algorithm slide + desktop `/admin` browser frame
- **Demo Resident Credentials:** Fresh account created live during Scene 1 (`Maya Vermeulen` / `CohabsDemo2026!`)

---

## Automated One-Command Video Generator (`./run.sh generate-video`)

Regenerate the complete **2:30 narrated MP4 pitch video** (mobile touch & scroll finger indicators, Matchmaking Algorithm slide, live `/admin` scene, calibrated `#F8F1E7` bezel framing, bold editorial captions, and synced voiceover) in one command:

```sh
./run.sh generate-video --local
```

### Modes & Useful Flags
- `./run.sh generate-video --local` — **recommended:** boots local Docker PostgreSQL + Next.js server (`127.0.0.1:3105`), creates a temporary local admin, records all 9 scenes (including live `/admin`), auto-cleans the server, and writes `out/cohabs-meetups-pitch-demo.mp4` without touching production data.
- `./run.sh generate-video --url https://cohabs-hackathon-2dp2h.ondigitalocean.app` — record against production (requires `DEMO_ADMIN_EMAIL` + `DEMO_ADMIN_PASSWORD` exported for Scene 9 `/admin`).
- `./run.sh generate-video --voice Aoede` — switch Gemini TTS prebuilt voice (`Kore` by default).
- `./run.sh generate-video --skip-tts` — reuse cached WAV narration in `out/video-work/audio/` ($0 extra TTS calls).
- `./run.sh generate-video --skip-record` — reuse cached screen captures and re-render diagram/overlays/composition only.
- `./run.sh generate-video --force-tts` / `--clean` — regenerate all TTS clips or clear intermediate cache.

### How to Customize Copy & Runtime for Future Videos
- Edit [`data/VIDEO_STORYBOARD.json`](../../data/VIDEO_STORYBOARD.json) to adjust headlines, sublines, feature pills, voiceovers, `targetTotalDurationSec` (`150` by default), or voice (`defaultVoice`). House/city counts use `{{HOUSE_COUNT}}` and `{{CITY_COUNT}}` tokens extracted dynamically from [`data/SEED_COMMUNITY.json`](../../data/SEED_COMMUNITY.json) via `extractMockDataCounts()`.
- [`src/lib/video-storyboard.test.ts`](../../src/lib/video-storyboard.test.ts) guarantees `/pitch` never enters the video flow, ensures viewer-facing copy refers strictly to **Alfred** (never naming model providers), validates mock-data count resolution + progressive Slide 05 cue scheduling (`computeDiagramCueSchedule`), and tests automatic duration calibration (`calibrateSceneDurations`).
- Standalone Matchmaking Algorithm diagram asset is saved to [`docs/usage/alfred-matchmaking-diagram.png`](./alfred-matchmaking-diagram.png) via `app-scripts/render-matchmaking-diagram.mjs`, which also renders the 7 progressive highlighted Slide 05 cue frames synced to `scene-05` speech.
- `app-scripts/record-demo-video.mjs` uses `durations.json` (`speechDurationSec`) so every phone tap and scroll happens in sync with the corresponding voiceover cue, while `generate-video-narration.mjs` rejects `--skip-tts` whenever any scene's voiceover differs from its cached TTS hash.

---

## Visual 2:30 Journey (9 Scenes)

```mermaid
flowchart LR
    S1["1. Move-In Signup\n(/signup)"] --> S2["2. 4-Step Wizard\n+ Alfred Matching\n(/onboarding)"]
    S2 --> S3["3. Native Cohabs App\nFeed & Home\n(/feed -> /home)"]
    S3 --> S4["4. Alfred Planner\n& Scopes\n(/matches)"]
    S4 --> S5["5. Matchmaking\nAlgorithm Diagram"]
    S5 --> S6["6. Free Time to Plans\nClubs & 22 Perks\n(/explore -> /perks)"]
    S6 --> S7["7. Lock-In, Final Plan\n& Live Chat\n(/meetups)"]
    S7 --> S8["8. Guardrails &\nSummary Digest\n(/account)"]
    S8 --> S9["9. Community Manager\nOps Health Console\n(/admin)"]
```

---

## How Alfred's Matchmaking Algorithm Works

![Alfred Matchmaking Algorithm](./alfred-matchmaking-diagram.png)

```mermaid
flowchart LR
    IN["1. Resident & House Signals\nInterests · Want to Try · Free Hours\nScope · 22 Partner Perks & Clubs"] --> GUARD["2. Respectful Filters\nQuiet Hours · Weekly Push Cap\nPass Memory · Busy Slots"]
    GUARD --> SCORE["3. Transparent Fit Score\n40% Interests · 30% Time Overlap\n20% Perks Fit · 10% Variety"]
    SCORE --> OUT["4. Ready-to-Join Group\n3–8 Resident Quorum · Venue/Perk\nLock-In & Live Group Chat"]
```

- **Stage 1 — Resident & House Signals:** Collects what a resident loves (`Interests`), wants to learn (`Want to Try`), exact free hours (`Weekday/Weekend slots + time windows`), social scope (`My House`, `All City`, or `Global Virtual`), plus live Cohabs clubs and 22 partner perks.
- **Stage 2 — Respectful Filters:** Respects `Quiet Hours`, enforces `Weekly Push Cap`, remembers dismissed `(tag, slot)` suggestions (`Pass Memory`), and skips overlapping busy times so notifications never feel pushy.
- **Stage 3 — Transparent Weighted Fit Score:** Ranks every candidate activity and group with an explainable formula (`40%` Shared Interests & Vibe + `30%` Open Time Overlap + `20%` Nearby Perks Fit + `10%` Cross-House Mix).
- **Stage 4 — Ready-to-Join Group Output:** Forms a 3–8 person small group with a concrete venue, partner perk, or video call link, adds anti-no-show attendance lock-in inside live chat, and enables one-tap calendar/WhatsApp coordination (with zero payment sharing).

---

## Shot-by-Shot Storyboard (2:30 / 150s · All 9 Scenes)

| Time | Scene & Route | Touch Actions & Visuals | Exact Voiceover Script | Key Capabilities Highlighted |
| :--- | :--- | :--- | :--- | :--- |
| **0:00–0:13** | **1 · `/signup`** *(Mobile)* | Finger glides to inputs, types `Maya Vermeulen`, taps **Create account**, enters `/onboarding`. | *"When Maya moves into Cohabs, she wants to meet neighbors without the awkward work of organizing events from scratch. She creates her account in seconds and is automatically connected to her Brussels house."* | Real credentialed auth, **Auto House Registration**, smooth move-in transition. |
| **0:13–0:29** | **2 · `/onboarding`** *(Mobile)* | Finger taps emoji **Interests** & **Want to Try**, selects **free time slots**, taps **Find My Meetups**, views **Alfred's** picks. | *"In four quick steps, Maya picks what she enjoys, things she wants to learn like padel or sourdough baking, and when she is free — and Alfred, our community assistant, forms her first small-group meetup."* | 4-step wizard, beginner-friendly pairing, free time slots, Alfred community assistant. |
| **0:29–0:49** | **3 · `/feed` → `/home` → `/meetups` → `/matches`** *(Mobile)* | Scrolls **Feed**, taps **Home** tab (`Home` metrics & interests), taps **Chat** tab, and taps **Community** tab in sync with voiceover. | *"Meetups lives natively inside the Cohabs app, seamlessly using your availability, interests, Cohabs perks, events, and community resources to create effortless event ideas for you alongside the current Cohabs Feed, Home information, Chat, and Community pages."* | Native 5-tab Cohabs aesthetic (`Feed`, `Home`, `Chat`, `Community`) with perks & events built in. |
| **0:49–1:09** | **4 · `/matches`** *(Mobile)* | Taps **Plan a Meetup**, enters mood, cycles **My House** -> **All Brussels** -> **Virtual**, picks day, **6–8** size & budget, taps **Find Matching Meetups**, expands fit explanation. | *"Free unexpectedly this weekend? One tap opens the Alfred Planner where you can add your current mood, choose if you want to meet your housemates, other Cohabs members within your city, or meet virtually with Cohabs members from around the world, select the time that fits you, the group size, and more. Always explaining why each small group fits you."* | Mood input, House/City/Virtual scopes, day/time & group size planner, transparent `40/30/20/10` explanation. |
| **1:09–1:32** | **5 · Matchmaking Diagram** *(Full Slide)* | Progressive 7-cue animation revealing and enlarging Stage 1 -> Stage 2 -> Stage 3 (highlighting `40%`, `30%`, `20%`, `10%` bars individually) -> Stage 4 right as narrated. | *"Under the hood, Alfred combines resident interests, open schedules, perks, and clubs, applies quiet hours and push limits, scores fit across forty percent interests, thirty percent time overlap, twenty percent perks, and ten percent cross-house variety, and confirms ready-to-join groups."* | Progressive, cue-synced visual walkthrough of the matchmaking engine. |
| **1:32–1:48** | **6 · `/explore` → `/perks`** *(Mobile)* | Scrolls **Clubs**, taps **Houses** (showing dynamically extracted `24 houses across 6 cities`), navigates to **Perks**, opens **Tero Padel** and copies promo code. | *"Instead of waiting for someone else to come up with an idea, create and organize it, Alfred does it for you, turning your free time into ready-to-join social events across clubs, houses, and real partner perks like Tero Padel."* | Proactive free-time activation across clubs, 24 houses across 6 cities (from `SEED_COMMUNITY.json`), and 22 partner perks. |
| **1:48–2:06** | **7 · `/meetups`** *(Mobile)* | Taps **Meetups** -> **Confirm Showing Up**, sends chat message `"Count me in — bringing dessert!"`, scrolls to **Add to Calendar** & **Share WhatsApp**. | *"No flaky group chats: residents lock in attendance, finalize the plan right inside the chat, and turn Cohabs perks into effortless group outings with one-tap calendar and WhatsApp coordination."* | Attendance lock-in, finalized plan, live group chat, `.ics` calendar & WhatsApp share (exact voiceover-to-caption parity). |
| **2:06–2:22** | **8 · `/account` + Modal** *(Mobile)* | Scrolls **Settings** -> **Alfred notifications & quiet hours**, opens **Preview Summary / Test Push**, taps **Send Test Alfred Push** & **Daily / Weekly Summary**. | *"And nobody ever gets spammed — residents stay completely in control with Quiet Hours, weekly push limits, one-tap Snooze, and calm Daily or Weekly Summary previews instead of noisy constant alerts."* | Quiet Hours, weekly push cap, Snooze switch, interactive push & summary digest center. |
| **2:22–2:39** | **9 · `/admin`** *(Desktop Browser)* | Desktop cursor clicks `Explain Average stay` (`ⓘ`), filters **Brussels**, scrolls Health Radar, clicks **Auto-Match Meetup**. | *"For Cohabs Community Managers, it builds a stronger, self-sustaining community—making events effortless to manage, lighter on budgets, and more valuable for local partners, with live multi-city health tracking and one-click resident auto-matching."* | Multi-city Ops Health Radar, retention/stay-length ROI, partner value, 1-click Auto-Match. |

---

## Post-Recording Cleanup

When using `--local`, temporary resident and admin data stays isolated inside your local Docker Postgres container. If recording against live production (`--url https://...`), either pass `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` or sign in as `orlinzer@gmail.com` → `/admin` → **Users** to remove `maya.video.*@example.com`.
