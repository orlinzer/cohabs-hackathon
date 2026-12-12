# Short Pitch Video User Flow — Cohabs Meetups (New Resident Journey)

A camera-ready **98–110 second product walkthrough** showing how a brand-new Cohabs resident experiences every feature inside the native Cohabs app shell — **without using `/pitch`**. Designed both as a manual recording guide and an **automated 1-command 16:9 narrated MP4 generator (`./run.sh generate-video`)**.

- **Recording URL:** https://cohabs-hackathon-2dp2h.ondigitalocean.app/signup *(or `http://localhost:3000/signup`)*
- **Recommended Aspect / Viewport:** `390×844` mobile frame (or automated 1920×1080 16:9 framed MP4 via `./run.sh generate-video`)
- **Demo Resident Credentials:** Fresh account created live during Scene 1 (e.g., `Maya Vermeulen` / `maya.video@example.com` / `CohabsDemo2026!`)

---

## Automated One-Command Video Generator (`./run.sh generate-video`)

You can regenerate the complete **16:9 narrated MP4 pitch video** (mobile screen capture inside a calibrated titanium phone bezel on Cohabs `#F8F1E7` cream, bold editorial captions, and **Gemini TTS** voiceover) anytime with one command:

```sh
./run.sh generate-video
```

### Prerequisites
- Local `ffmpeg` + `ffprobe` (`ffmpeg` built with standard H.264/AAC filters), Google Chrome (`/usr/bin/google-chrome` or `CHROME_EXECUTABLE_PATH`), and Node >= 22 (`npm ci`).
- `GEMINI_API_KEY` set in `.env` or environment (for `gemini-2.5-flash-preview-tts`).

### Useful Flags & Re-running Fast
- `./run.sh generate-video --url http://127.0.0.1:3000` — record against a local Next.js server instead of production.
- `./run.sh generate-video --voice Aoede` — switch Gemini TTS prebuilt voice (`Kore` by default).
- `./run.sh generate-video --skip-tts` — reuse cached WAV narration in `out/video-work/audio/` (zero extra Gemini TTS API calls).
- `./run.sh generate-video --skip-record` — reuse cached raw Playwright screen captures and only re-composite captions/bezel/audio.
- `./run.sh generate-video --force-tts` / `--clean` — force fresh Gemini TTS synthesis or wipe cached intermediate files.

### Editing Narration or Bold Captions
All scene copy, voiceover lines, feature pills, and caption headlines live in [`data/VIDEO_STORYBOARD.json`](../../data/VIDEO_STORYBOARD.json) (validated by [`src/lib/video-storyboard.test.ts`](../../src/lib/video-storyboard.test.ts), which also enforces that `/pitch` never enters the video flow). Edit `data/VIDEO_STORYBOARD.json` and run `./run.sh generate-video` — SHA-256 caching automatically re-synthesizes only the scenes whose text changed and outputs the final gitignored video at `out/cohabs-meetups-pitch-demo.mp4`.

**Optional Automated Cleanup:** Export `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD` before running `./run.sh generate-video` to delete the temporary resident account automatically when recording finishes (otherwise remove the email printed in `out/video-work/last-demo-user.json` under `/admin` → Users).

---

## Before You Hit Record (60-Second Prep)

1. Open an **Incognito / Private mobile window (`390×844`)** directly on `/signup` so there is no cached session and the UI fills a clean phone frame.
2. *(Optional for Scene 7)* Allow browser notifications on the domain ahead of time if you want the live OS push banner to appear when tapping **Send Test Alfred Push**.
3. If recording the **optional 12-second Ops Radar closer (Scene 8)**, open a second desktop browser window already signed in as `orlinzer@gmail.com` on `/admin`.
4. Hide browser bookmarks, extensions bar, and cursor jitter; pause cleanly for ~1 second after each tap so viewers can read animations and copy.

---

## Visual New-User Journey

```mermaid
flowchart LR
    S1["1. Move-In Signup\n(/signup)"] --> S2["2. 4-Step Wizard\n+ Live Gemini Match\n(/onboarding)"]
    S2 --> S3["3. Native 5-Tab App\nFeed & Home\n(/feed -> /home)"]
    S3 --> S4["4. Alfred Planner\n+ 40/30/20/10 Fit\n(/matches)"]
    S4 --> S5["5. City Clubs\n+ 22 Partner Perks\n(/explore -> /perks)"]
    S5 --> S6["6. Lock-In, Chat\n+ HelloFresh Box\n(/meetups)"]
    S6 --> S7["7. Quiet Hours,\nSettings & Bell Push\n(/account + Bell)"]
    S7 -.->|"Optional 12s Closer"| S8["8. Retention Lift Radar\n(/admin)"]
```

---

## Shot-by-Shot Storyboard (98s Core Resident Flow · +12s Optional Ops Closer)

| Time | Screen / Route | Exact Clicks & Screen Actions | Voiceover Line (Draft Script) | New Features Demonstrated |
| :--- | :--- | :--- | :--- | :--- |
| **0:00–0:12** | **`/signup`** | Enter `Maya`, `maya.video@example.com`, password -> tap **Create account**. | *"When Maya moves into Cohabs, she wants to meet neighbors without organizing events from scratch."* | Real auth signup, automatic random Brussels house assignment (`Flagey 10` or `Jourdan 20`), zero-friction redirect to `/onboarding`. |
| **0:12–0:28** | **`/onboarding`** *(Steps 1–4)* | Tap 3 emoji **Interests** (`Cooking`, `Coffee`, `Running`) -> **Next** -> tap 2 **Want to Try** (`Padel`, `Sourdough Baking`) -> **Next** -> toggle weekend slots + `18:00`–`22:00` window -> tap **Generate Meetups** -> wait 1–2s for Gemini -> tap **`I'm In`** on card #1. | *"In 20 seconds she picks her interests, things she wants to learn, and free hours — and Alfred uses Google Gemini to form her first small-group meetup."* | 4-step guided onboarding wizard, emoji preference chips, exact time windows, live `gemini-2.5-flash` + `gemini-embedding-001` matching. |
| **0:28–0:40** | **`/feed` -> `/home`** *(Bottom tabs)* | Show **Feed** (`Ask Alfred` bar + Perk-Powered Meetup card) -> tap **Home** tab -> tap **Unlock door** pill -> scroll briefly past **Room Occupancy**, **Open Maintenance Tickets**, and **Upcoming Birthdays**. | *"Meetups lives natively inside the 5-tab Cohabs app alongside Feed, Home door unlock, real house occupancy, tickets, and housemate birthdays."* | Authentic Cohabs editorial design (`#F8F1E7`, `#BDD1FF`, `#C2E5CE`, `Newsreader`), `Unlock door`, real `rooms.csv`, `tickets.csv`, `members.csv` data. |
| **0:40–0:56** | **`/matches`** *(Community tab)* | Tap **Alfred Availability Check-In** -> inside **Ask Alfred · Meetup Planner** select `Sat`/`Sun` + `18:30`–`22:00`, toggle `City` + `Global Virtual`, pick `6–8 Social`, type vibe `"Tacos & board games"` -> submit -> expand **`How Alfred calculated X% fit`** -> tap **`Pass`** on one card and **`I'm In`** on another. | *"Free unexpectedly? One tap opens the Alfred Planner across any day, exact hours, and house, city, or Global Virtual video hangouts — with a transparent 40/30/20/10 match score."* | Pre-filled Meetup Planner (`Mon–Sun`, multi-scope incl. Jitsi virtual, flexible sizes), score breakdown tooltip, `"Pass"` memory, persistent `"I'm In"`. |
| **0:56–1:08** | **`/explore` -> `/perks`** | Tap **Explore** (`Clubs` tab with real member counts, switch quickly to `Houses` 6-city preview) -> tap **Perks** (`You -> Perks` or Feed link) -> tap **Tero Padel** to open offer sheet & copy promo code. | *"Instead of replacing Cohabs Clubs and Perks, Alfred turns 22 real partner discounts into ready-to-book social outings."* | Real `clubs.csv` memberships, 24 houses across 6 cities, full 22-partner Perks catalog with promo copy & Perk Meetups. |
| **1:08–1:24** | **`/meetups`** *(Chat tab)* | Tap **Chat** tab (`/meetups`) -> tap **`Confirm Showing Up`** (`Locked In ✓`) -> type `"I'm bringing chili oil!"` in chat & pin **Group Finalized Plan** -> open food meetup's **Cohabs HelloFresh Kit** and toggle **Bring Items** vs **Cohabs Box** cent-exact split. | *"No flaky group chats: residents lock in attendance, finalize the plan right inside chat, and for dinner meetups split a HelloFresh box down to the exact cent with dietary alerts."* | Anti-no-show Lock-In confidence meter, live 12s group chat, Finalized Plan, `.ics`/WhatsApp export, food-only HelloFresh Dinner Box Split. |
| **1:24–1:38** | **`/account` + Bell Modal** *(You tab)* | Tap **You** tab (`/account`) -> glance at **Payments & Dinner Box Splits** and **Settings & Matching Preferences** (`Daily / Weekly Summary`, Quiet Hours, Weekly Cap, Pause toggle) -> tap top **Bell** icon -> tap **`Send Test Alfred Push`** -> switch briefly to **Daily / Weekly Summary** tab. | *"And nobody ever gets spammed — Quiet Hours, weekly push caps, and Daily or Weekly Summaries keep every nudge respectful and controllable."* | Decluttered `/account`, interactive dinner splits, Quiet Hours & cap guardrails, live Web Notification Demo Push & Summary Center. |
| **1:38–1:50** | **`/admin`** *(Optional desktop closer)* | *(Optional cut)* Switch to `/admin` -> show **All Cities (532 residents)**, **Stay-Length Retention Lift**, **Lease <= 60d** watchlist -> click **`Auto-Match Meetup`** on one isolated resident. | *"For Cohabs Community Managers, every meetup directly lifts stay length and rescues isolated residents before lease renewal."* | Live retention ROI, `leases.csv` stay-length lift, churn intervention, isolated-resident 1-click Auto-Match. |

---

## Post-Recording Cleanup

After you finish recording, remove the test account so your live database stays spotless:
1. Sign in as `orlinzer@gmail.com` -> `/admin` -> **Users**.
2. Click **Remove** -> **Confirm remove** next to `maya.video@example.com` (deletes the test user, sessions, and synthetic `cm-*` profile without touching seeded residents).
3. Optionally click **Reset Seed Data** under `/admin` -> **Meetups** before the live pitch.
