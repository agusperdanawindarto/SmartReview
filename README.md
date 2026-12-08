# RESTI SmartReview — V0.2

Internal editorial decision support for **Jurnal RESTI only**. OJS 3 remains the system of record. No OJS API key, server modification, or automatic assignment.

## Implemented
- OJS Review Report CSV and reviewer expertise roster import; strict status and composite assignment key validation.
- Workload dashboard, historical backlog flags, lexical baseline, bilingual topic evidence, and optional multilingual E5-small local browser inference.
- Capacity constraints, availability, manual conflict exclusions, and provisional assignment tracking until reconciliation.
- Snapshot timestamp in WIB and a 12-hour freshness gate. No live OJS connection.
- Optional shared workspace: Supabase Auth, manager/editor/viewer roles, RLS, transactional roster/import/assignment RPCs and audit events.
- Cloud mode is fail-closed if required configuration is missing or invalid. Local mode is session-only. Confidential fields such as manuscript title, email and review comments are not retained in the review-report importer.

## Verification — 2026-12-08
- Actual export audit: 12,462 assignment rows, 302 accounts, 259 roster profiles; no duplicate composite assignment keys.
- Windows: Vite production build, 13 synthetic core assertions, local PostgreSQL/PGlite migration/RLS and transaction tests passed.
- Chrome: CSV import, capacity exclusion, ranking, local assignment tracking and removal, and multilingual E5-small inference passed synthetic smoke checks.
- These results do not establish expert-labeled recommendation accuracy or live cloud security. Supabase provisioning and Cloudflare deployment are pending.

## Local use
```sh
npm install
npm test
npm run test:db
npm run build
npm run test:browser
npm run dev
```
Optional browser AI smoke test: set RUN_SEMANTIC=1 before npm run test:browser. Use authorized private CSVs on a trusted device. Never commit original OJS exports, reviewer roster, manuscript metadata, comments, secrets or production data.

## Cloud setup
See [cloud runbook](docs/CLOUD_SETUP.md). Live database and auth checks, dependency audit and editorial approval must precede deployment and real data import. No cloud credentials or editorial records are included in this repository.

## Release status
GO for local pilot and expert evaluation. HOLD for production until release gates pass.
