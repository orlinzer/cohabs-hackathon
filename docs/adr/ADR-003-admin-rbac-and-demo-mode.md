# ADR-003: Owner-Only Admin Bootstrap & `DEMO_MODE` Separation

- **Status:** Accepted
- **Context:** Earlier signup logic promoted the first registered user to `admin`. If a judge or guest registered first on a freshly reset database, they could obtain admin privileges unintendedly.
- **Decision:** Only the configured owner email (`INITIAL_ADMIN_EMAIL`, defaulting to `orlinzer@gmail.com`) receives `admin` automatically on signup, and the owner account cannot be demoted. All other users start as `member` and only access `/admin` or `/api/admin/*` when explicitly promoted by an existing admin. Meanwhile, `DEMO_MODE=true` keeps the `/pantry` persona switcher frictionless for stage demos.
- **Consequences:** Strict access control on `/admin` and `/api/admin/*` while preserving 1-tap QR-code demos on `/pantry`, `/catalog`, and `/batch`.
