# RESTI SmartReview — V0.3 (GitHub Pages)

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

## V0.3 verification — 2026-12-08
- Windows production build, 18 core assertions, and Chromium end-to-end synthetic test passed, including E5-small inference and same-submission/round exclusion.
- AES-GCM vault create, lock, reload, wrong-password rejection, restore and deletion passed. No synthetic reviewer/title/passphrase appeared in recorded outbound requests and no outbound data-write requests were observed. This is not an exhaustive security audit.
- Initial production dependency audit found three high-severity package entries (Transformers.js, sharp, tar). An isolated upgrade to Transformers.js 4.3.2 and tar 8.0.2 resolved the reported findings (0 vulnerabilities in npm audit --omit=dev); 18 core assertions, Vite build and browser AI/vault/privacy smoke tests passed again. The validated package resolution is committed. GitHub Pages workflow enforces npm ci and the high-severity audit gate. This is not a comprehensive security certification.
- Pages is not enabled; the target website returned HTTP 404. The workflow is present; no Pages run has been recorded.

## GitHub Pages — primary deployment
Use Settings > Pages > Source: GitHub Actions, then Actions > Deploy SmartReview to GitHub Pages > Run workflow. The workflow publishes only the compiled dist folder. Expected URL: https://agusperdanawindarto.github.io/SmartReview/ (not live until verified). Private repositories require an eligible GitHub plan; the site can be public even when source is private. Never include real editorial data in deployed assets. Supabase and Cloudflare are not required; the earlier cloud implementation is retained only as an optional future architecture.

The default session keeps data in memory. V0.3 also offers an explicit opt-in AES-GCM encrypted IndexedDB vault (PBKDF2, 600,000 iterations), using a user passphrase, with lock and deletion controls. No central accounts, shared database, or cross-device synchronization. A forgotten passphrase cannot be recovered. Use only a trusted device. GitHub project pages on the same hostname share browser origin; encryption at rest does not protect an unlocked workspace from compromised scripts. Do not import real editorial data until institutional approval and security review.

## Release status
GO for local pilot using synthetic data and expert evaluation. GO for GitHub Pages synthetic-data deployment once Pages is enabled and the Actions security gate passes. HOLD real editorial data until institutional approval, deployment verification and security review. No central synchronization or authentication in the Pages configuration.
