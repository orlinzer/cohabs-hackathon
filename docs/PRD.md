# PRD: Cohabs Pantry — Shared House Staples & Weekly Batch Replenishment

## 1. Problem Statement
In a 15–25 person Cohabs house, shared essentials (olive oil, coffee, oat milk, dish soap, toilet paper, spices) constantly run out. Tracking them in WhatsApp is noisy, one person ends up fronting the bill, and splitting costs fairly across people with different diets or travel schedules creates friction.

## 2. Target Demo Experience (The "Winning" Flow)
Judges scan a QR code on the pitch slide, open the app on their phone, and experience:
1. **Instant House View:** See the Ixelles house ("Maison Louise — 14 Members") and the countdown to this week's Sunday 18:00 batch order.
2. **One-Tap Low-Stock Flagging:** Mark a staple as "Running Low" or add an item from the Brussels supermarket catalog (Delhaize / Colruyt items in EUR).
3. **Fair Opt-In / Away Toggle:** Toggle "I'm away this week" (excludes user from perishables) or opt in/out of optional shared items (e.g., specialty coffee, oat milk).
4. **Live Batch Cart & Cost Split:** View the consolidated weekly batch order, estimated bulk savings vs. individual delivery fees, and the exact per-member EUR breakdown.
5. **Submit Batch Order:** Trigger a simulated "Confirm Weekly Batch Order" action that generates a structured order manifest (grouped by aisle/category) and a copyable payment/Tricount split summary.

## 3. Core Screens (Mobile-First Bottom Navigation)
1. **House Pantry (`/pantry` — Default Home)**
   - Header: House name, active member count, "Next Batch Order: Sun 18:00" badge, and a subtle "Demo Persona" switcher.
   - Quick toggle: **"Home this week / Away"** for the current user.
   - Categorized list of house staples (`Kitchen Basics`, `Coffee & Drinks`, `Cleaning & Home`, `Fresh Shared`).
   - Each item card shows: Name, stock status (`In Stock`, `Running Low`, `Out`), EUR price, split type (`All Home Members` vs. `Opt-In Only`), and a 1-tap **"Add to Batch"** or **"Flag Low"** button.
2. **Catalog & Add (`/catalog`)**
   - Searchable list of pre-seeded Brussels supermarket products (`docs/SEED_CATALOG.json`) with category filters, dietary tags (`Vegan`, `Vegetarian`, `Pescetarian`), and EUR prices.
   - "Add to This Week's Batch" with choice of: `Shared (Everyone Home)` or `Opt-In Group`.
3. **Batch Cart & Split (`/batch`)**
   - Consolidated list of all items queued for this week's order with quantity controls.
   - **Savings Banner:** Shows estimated delivery fee saved (e.g., `€5.95 split 12 ways = €0.50/person`) + bulk discount estimate.
   - **Your Share Card:** Highlights the logged-in user's exact total in EUR, itemized.
   - **House Split Breakdown:** Expandable table showing what each housemate owes.
   - **Primary CTA:** `Confirm & Export Batch Order` → opens a clean Order Manifest modal with:
     - Items grouped by supermarket aisle.
     - Copyable WhatsApp/Tricount summary text.
     - Simulated "Order Sent to Cohabs Supplier" confirmation state.
4. **Account & Preferences (`/account`)**
   - Preserves existing account management.
   - Adds dietary tags (`Vegetarian`, `Pescetarian`, `Vegan`, `None`), default opt-ins, and "Reset Demo Data" button.

## 4. Non-Goals (Explicitly Out of Scope for 24h)
- Real payment processing (Stripe/Payconiq live checkout).
- Live supermarket web scraping or real delivery API integration.
- Multi-house admin dashboards or complex role-based permissions.