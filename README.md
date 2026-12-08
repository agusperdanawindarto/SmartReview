# RESTI SmartReview

Internal editorial decision support for Jurnal RESTI only. OJS 3 remains the system of record. No OJS API key, server modification, or automatic assignment is required.

## Planned MVP
- Import authorized OJS Review Report CSV snapshots and a verified reviewer expertise roster.
- Validate imports, map reviewer identities, reconcile assignments without duplicates, and expose freshness and unresolved status.
- Recommend reviewers based on title, optional abstract/keywords, expertise relevance, availability and capacity; screen potential conflicts and explain exclusions.
- Track editor-confirmed assignments locally until reconciliation with OJS. Final assignment remains in OJS.
- Dashboard, role-based access, and audit logs.

## Proposed stack
React/TypeScript, Cloudflare Pages, Supabase PostgreSQL/Auth with RLS, multilingual browser embeddings using Transformers.js. Model quality and hosting limits must be tested. CSV import is the primary integration; browser connectors are out of scope for the MVP.

## Data security
Never commit original OJS exports, reviewer roster files, manuscript metadata, review comments, credentials, or production data. Use synthetic test fixtures only. Authorize cloud processing through RESTI editorial management before any operational data upload.

## Status
MVP source committed: CSV ingestion, roster import, workload monitoring, lexical ranking, optional experimental semantic engine, and session-local assignment tracking. Initial Supabase migration is a draft with RLS and no client writes. No cloud database or deployment has been provisioned. Browser and AI model validation are pending. See [operations and release gates](docs/OPERATIONS.md).
