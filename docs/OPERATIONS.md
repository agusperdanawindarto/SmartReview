# Editorial operations — V0.2

## Local pilot
1. Clone this private repository to a trusted device. Run npm install, npm run dev and open the local URL printed by Vite.
2. Import a roster CSV with header name,affiliation,country,expertise,usernames,mapping_status. Confirm identity and account mappings; Exact indicates a preliminary matching rule.
3. In OJS, Statistics > Reports > Review Report. Import the original CSV and enter its actual export date and time in WIB. Use a complete report, not an Excel-converted file.
4. Enter the manuscript title, optionally abstract/keywords, and search using the lexical baseline or optional E5-small semantic model. The model runs locally after downloading assets. Scores are not probabilities or a substitute for editor review.
5. Verify expertise, conflicts, reviewer availability, OJS account identity and live workload before assigning in OJS. Record confirmed assignments. In local mode the record is in memory only; closing/reloading the tab loses it.
6. A newer full snapshot reconciles confirmed assignment records; missing historical keys trigger a rejection and manual investigation. A snapshot older than 12 hours blocks recommendations.

## Status rules
Cancelled/declined take precedence, then completed, accepted, pending, and unsent. Historical open assignments may be administrative artifacts; old accepted assignments (>90 days) trigger manual verification. Old pending invitations are shown separately. Effective load = accepted + local confirmed + ceil(recent pending/2). Unknown identity or load is not zero. Capacity and thresholds are provisional. Specific topic evidence is a limited bilingual ruleset, not an exhaustive taxonomy; editors must check every required specialty.

## Shared mode
See CLOUD_SETUP.md. Manager imports the roster; editors and managers import reports and record confirmed OJS assignments; viewers read only. Membership is enforced by RLS and RPC permissions. Live Supabase authentication, production access controls and deployment are not verified. Do not send credentials, source exports or review comments to GitHub.

## Evaluation
Run npm test, npm run test:db, npm run build, npm run test:browser. RUN_SEMANTIC=1 enables the optional synthetic AI smoke test. For an authorized real-data audit run node tests/actual.test.js <report.csv> <roster.csv> <YYYY-MM-DD> on a trusted computer. Output is aggregate-only. Use independent editor relevance labels before claiming recommendation accuracy.
