# PRD: Cohabs Meetups — Proactive Coliving Community Matching

## 1. Problem Statement
In a 15–59 person Cohabs house, residents want deeper friendships with neighbors across their house and city, yet 5 out of 7 members never initiate plans because organizing from scratch feels awkward or time-consuming. Static event lists and noisy group chats lead to no-shows and isolation.

## 2. Target Experience
1. **4-Step Onboarding & Profile Signals (`/onboarding`):** New residents share interests, "want to try" goals, weekly availability slots/time windows, preferred group size, and social scope (`My House`, `All City`, or `Global Virtual`), and receive immediate small-group suggestions from **Alfred**.
2. **Native 5-Tab Cohabs Shell:**
   - **Feed (`/feed`):** Editorial announcements, Ask Alfred search bar, quick-unlock Door CTA, and personalized Perk Meetup picks.
   - **Home (`/home`):** Real house occupancy, demographic metrics, member list, open tickets, upcoming birthdays, and house operations.
   - **Community (`/matches` & `/explore`):** Alfred Availability Check-In planner, transparent `40% / 30% / 20% / 10%` fit breakdowns, city clubs, events, residents directory, and 6-city houses.
   - **Chat (`/meetups`):** Quorum confirmation, anti-no-show **"Confirm Showing Up"** lock-in, finalized plan banner, live housemate chat, `.ics` calendar export, and WhatsApp share.
   - **You (`/account` & `/perks`):** Clean profile hub with 24 Milestones badges (`?view=milestones`), 22 Partner Perks (`/perks`), incident `Feedback` (`?view=feedback`), `My stay` (`?view=my-stay`), native `Payments` mockup (`?view=payments`), and structured `Settings -> Meetups & Alfred` guardrails (`?view=settings*`).
3. **Owner Community Ops Console (`/admin`):** Multi-city House Engagement Radar, lease stay-length lift metrics, isolated-resident 1-click Auto-Match, Meetup moderation, user role/house management, and invite-link generation.

## 3. Non-Goals (Explicitly Out of Scope)
- **Payment sharing, cost splitting, grocery batch carts, or peer-to-peer payment settlement** (removed completely in `v0.20.0`).
- Live external payment processing or invoice collection (`Payments` is a native Cohabs rent-status screen mockup only).
- Real out-of-band mobile push infrastructure (demonstrated live via Web Notification API + `NotificationCenterModal`).
