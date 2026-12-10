# Cohabs Hackathon

Frontend and full-stack application for the Cohabs Hackathon project, built with Next.js, TypeScript, Tailwind CSS, PostgreSQL, and Drizzle ORM.

## Features

- **Authentication**: Email/password sign-up, sign-in, and sign-out backed by `crypto.scrypt` password hashing and HTTP-only PostgreSQL session cookies (`cohabs_session`).
- **Role-Based Authorization (RBAC)**: `member` and `admin` roles. The first registered user (or a matching `INITIAL_ADMIN_EMAIL`) receives the `admin` role automatically; subsequent users join as `member`.
- **Protected Routes & API**:
  - `/login`, `/signup` — Auth forms
  - `/dashboard` — Authenticated user profile and session overview
  - `/admin` — Admin-only user list and role management (`member` / `admin`)
  - `/api/health` — Database connectivity check
  - `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/me`, `/api/admin/users`

## Local Development with Docker Compose

Run both PostgreSQL and the Next.js app (with automatic Drizzle migrations):

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

Or run only PostgreSQL in Docker and run Next.js locally:

```bash
cp .env.example .env
docker compose up -d db
npm install
npm run db:migrate
npm run dev
```

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npm run db:generate` — Generate SQL migrations from `src/db/schema.ts`
- `npm run db:migrate` — Apply pending Drizzle SQL migrations
- `npm run db:studio` — Open Drizzle Studio

## Deployment

Pushes to the `main` branch trigger the GitHub Actions workflow in `.github/workflows/deploy.yml`, which runs typecheck (`npx next typegen && npx tsc --noEmit`), lint (`npm run lint`), and production build (`npm run build`), and then deploys `.do/app.yaml` to DigitalOcean App Platform (Frankfurt `fra`) under the **Cohabs Hackathon** project using the `DIGITALOCEAN_ACCESS_TOKEN` GitHub Actions secret.

DigitalOcean App Platform provisions a managed PostgreSQL Dev Database (`db`), injects `DATABASE_URL` and `DATABASE_CA_CERT` at runtime, and runs `npm run db:migrate` as a `PRE_DEPLOY` job before starting `web`.
