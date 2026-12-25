# Changelog

All notable changes to `cohabs-hackathon` are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [0.26.8] - 2026-12-25

### Added
- Added `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/{bug_report,feature_request}.yml`, `SECURITY.md`, `CONTRIBUTING.md`, `LICENSE.md`, and `CHANGELOG.md`.

### Changed
- Upgraded `scripts/version-update.sh` to automatically sync the `README.md` release badge alongside `VERSION.txt`, `package.json`, and `package-lock.json`.
- Replaced hardcoded version strings in `docs/README.md` with `[VERSION.txt](../VERSION.txt)` references.
- Upgraded `scripts/validate-md.sh` with anchor validation, local-path checks, and optional `--check-orphans`.

## [0.26.7] - 2026-12-25

### Changed
- Adopted Two-Track Rigor in `docs/workflow/sdlc.md` (`Track A` 11-step SDLC + `Track B` Fast-Track).
- Upgraded `AGENTS.md` to the 4-section single source of truth and trimmed `CLAUDE.md`, `.github/copilot-instructions.md`, and `.agents/rules/*` to thin pointers.

## [0.26.6] - 2026-12-25

### Added
- Added `scripts/validate-md.sh` and synced docs/ADR index links.

## [0.26.1] - 2026-12-13

### Changed
- Offloaded the 13 MB pitch demo video to GitHub Release `v0.26.1-media` and modularized large source files.
