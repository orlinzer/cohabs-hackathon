# Cohabs Hackathon

Frontend application for the Cohabs Hackathon project, built with Next.js, TypeScript, and Tailwind CSS.

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint

## Deployment

Pushes to the `main` branch trigger the GitHub Actions workflow in `.github/workflows/deploy.yml`, which runs typecheck (`npx tsc --noEmit`), lint (`npm run lint`), and production build (`npm run build`), and then deploys `.do/app.yaml` to DigitalOcean App Platform (Frankfurt `fra`) under the **Cohabs Hackathon** project using the `DIGITALOCEAN_ACCESS_TOKEN` GitHub Actions secret.
