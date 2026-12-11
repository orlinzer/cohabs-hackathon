# Workspace Rules — Cohabs Batch Grocery Demo

## Project Context
This is a 24-hour hackathon MVP built on top of an existing Next.js (App Router) + TypeScript app with basic account management. The goal is a polished, mobile-first demo for a Cohabs coliving house in Ixelles, Brussels.

## Architecture & Coding Constraints
- **Preserve existing auth/account management:** Do not break, delete, or rewrite existing login/account routes. Add a non-destructive "Demo Persona Switcher" banner/modal so judges can switch between pre-seeded housemates in one click during the live pitch.
- **Mobile-first UI:** Design for a 390px viewport first (judges will scan a QR code on their phones), scaling cleanly to desktop.
- **Visual Language:** Warm, clean, modern coliving aesthetic (off-white background `#FAF8F5`, deep charcoal text `#1C1917`, warm terracotta/olive accents `#C85A32` / `#3D5A45`, generous whitespace, rounded cards).
- **No external supermarket APIs:** Use `docs/SEED_CATALOG.json` as the source of truth for products, EUR prices, and initial house state.
- **Persistence:** Reuse the existing project's database/ORM if already configured; otherwise use a clean server-side JSON/SQLite store or React Context + `localStorage` with a "Reset Demo Data" button.
- **Type Safety:** Strict TypeScript. No `any`. Validate API/Server Action payloads with `zod` if installed, or explicit runtime guards.
- **Dependencies:** Prefer existing packages in `package.json`. Do not install heavy UI libraries unless already present (Tailwind CSS + `lucide-react` are preferred).

## Verification
- After every milestone, run `npm run build` (or `pnpm build`) and fix all TypeScript/lint errors before reporting completion.

## Codebase Handoff & Invariants
Read `docs/ARCHITECTURE.md` before modifying database, auth, or deployment files. Key invariants:
- **Next.js 16 `cacheComponents: true`:** Wrap components reading `cookies()` or `searchParams` in `<Suspense>`, and call `await connection()` in dynamic `GET` route handlers (`/api/pantry`, `/api/health`).
- **Next.js 16 Proxy:** Route protection lives in `src/proxy.ts` (do not create `middleware.ts`).
- **DigitalOcean Dev DB:** `scripts/migrate.mjs` applies `drizzle/*.sql` directly in `public` without `CREATE SCHEMA` (avoids SQLSTATE `42501`), and both `src/db/index.ts` and `scripts/migrate.mjs` strip `sslmode` when `DATABASE_CA_CERT` is present.
- **Pure split module:** Keep `src/lib/split.ts` free of `server-only`, React, and DB imports so `npm test` (`node --test src/lib/split.test.ts`) runs directly in Node.