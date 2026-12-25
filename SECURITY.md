# Security Policy

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Report vulnerabilities privately using either:

- **GitHub Security Advisories** (preferred: *Security -> Report a vulnerability*), or
- **Email:** `orlinzer@gmail.com` with `[SECURITY]` in the subject line.

Include reproduction steps, affected route/module, and app version (`VERSION.txt`).

## Security Baseline

- Never commit `.env`, API keys, database credentials, or real resident PII.
- Keep `DEMO_MODE=false` by default and preserve owner-only admin RBAC (`INITIAL_ADMIN_EMAIL`).
- CI enforces Gitleaks and Trivy scans alongside type-checking, linting, unit tests, and production build.
