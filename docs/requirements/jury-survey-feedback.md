# Jury Survey Analysis & Requirements Derivation (`v0.6.0`)

This document records the **6 hackathon jury survey submissions** collected on **2026-12-11 (21:53–21:57 CET)** comparing the **Groceries Idea** vs. the **Community Matching Idea**, and translates every quantitative and qualitative finding into verified product requirements (`STK-011`, `FR-COMM-006`–`FR-COMM-010`).

---

## 1. Quantitative Summary (`n = 6` Judges)

- **Head-to-Head Choice (*"If we could build only one, which should it be?"*):**
  - **Community Matching Idea:** **5 / 6 (83.3%)** — Eloi, Valentina, Artur, Inigo, Pierre
  - **Groceries Idea:** **1 / 6 (16.7%)** — Theo

| Dimension (1–5 scale) | Groceries Avg | Community Matching Avg | Takeaway |
| --- | ---: | ---: | --- |
| **Fits and scales existing Cohabs features** | `3.33` | **`4.33`** | Community Matching fits Ben naturally (`+1.00`) |
| **Impact on community feeling** | `3.50` | **`4.50`** | Strongest emotional differentiator (`+1.00`) |
| **Solves a real, frequent pain point** | `3.00` | **`3.33`** | Needs explicit opt-in & logistics to feel daily/weekly |
| **Value for Cohabs (retention, cost savings)** | `3.50` | **`4.00`** | Combine Ops retention metrics + dinner logistics |
| **Wow factor for the jury** | `3.50` | **`3.83`** | Needs concrete "aha!" logistics & anti-no-show proof |

---

## 2. Verbatim Judge Feedback -> Actionable Requirements

| Judge | Choice | Key Critique / Suggestion | Derived Requirement |
| --- | --- | --- | --- |
| **Eloi** | Community Matching | *"Love the community matching idea"* / *"Maybe the Groceries idea is a bit complicated to understand for everyone"* | Keep primary UX focused on 1-tap Community Matching; keep grocery logistics super simple inside Cooking Sparks. |
| **Valentina** | Community Matching | *"Needs to develop more the logistics side of it"* | **`FR-COMM-007` & `FR-COMM-010`:** Add structured plan locking, attendance lock-in, and concrete dinner/ingredient logistics. |
| **Artur** | Community Matching | *"Not all members want to necessarily engage with the broader community and prefer things in their own house"* + *"Trying to make logistics more efficient is something we'll value a lot"* | **`FR-COMM-008`:** Add a 1-tap **House-First Social Scope Toggle (`My House Only` vs `All {City}`)** right on `/matches` + `"In-House Cozy"` badges, plus **`FR-COMM-010`** logistics. |
| **Theo** | Groceries | *"Community thing is nice but already a bit part of the app, since we already added the interest section for members..."* | **`FR-COMM-009`:** Prove how Spark differs from static Ben interests/clubs via **Opt-In Commitment & House-First Lift** metrics in `/admin`, plus **`FR-COMM-010`** grocery/dinner logistics. |
| **Inigo** | Community Matching | *"Ask people via the app if they are free this weekend and would like to do something, give them the option to opt in... put them in the chat with a suggested plan... groups of 6-8 people. My concern with making it automatic is high no show rate, whereas if you make it opt in people kind of commit. And you make the actual closing / committing to the event organised by themselves in the chat."* | **`FR-COMM-006`** (*"Free This Weekend?"* opt-in + `6–8` group size) and **`FR-COMM-007`** (chat-driven plan finalization + explicit **"Confirm I'm Showing Up"** attendance lock-in). |
| **Pierre** | Community Matching | *"Groceries idea can be extend to a « cohabs hellofresh » like service"* + *"Member matching would be really interesting to see your take on it, especially since you're Cohabs members yourselves"* | **`FR-COMM-010`:** **"Cohabs HelloFresh" Shared Dinner Kit & Logistics** inside Cooking/Dinner Sparks (curated recipes, cent-exact EUR split, automatic dietary adaptation, 1-tap `"Who brings what?"` item claiming, WhatsApp shopping list export). |
