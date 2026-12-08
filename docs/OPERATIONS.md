# MVP operations and release gates

## Local pilot (not shared production)
1. Download/clone this private repository. From its root run `python -m http.server 8000 --bind 127.0.0.1`.
2. Open http://127.0.0.1:8000. Use a trusted device.
3. Import a roster CSV with header `name,affiliation,country,expertise,usernames,mapping_status`.
4. In OJS, Statistics > Reports > Review Report. Import the original CSV and enter its actual export date. Do not use an Excel-converted report.
5. Enter the manuscript title, optionally abstract and keywords. The default engine uses lexical similarity. Optional multilingual E5-small semantic matching requires `npm install` followed by `npm run dev`; the model is downloaded at first use and inference is local. This experimental path is not yet runtime-tested, calibrated, or approved for confidential submissions.
6. Verify candidate expertise, conflicts, live OJS workload and submission status before assigning in OJS. Record confirmed assignments locally. Refreshing or closing the tab loses local records; do not rely on this version across editors.
7. A subsequent full CSV snapshot reconciles local records. If a key disappears, import stops for manual inspection. Multiple snapshots from the same date cannot be reliably ordered with the current date-only UI; always upload the newest export.

## Status rules
Cancelled/declined are closed, then completed, then accepted (confirmed and incomplete), then pending (notified), then unsent. Accepted open includes historical records whose actual submission status is unknown. Old accepted assignments (>90 days) trigger manual verification; old pending invites are shown separately. Capacity = accepted + local confirmed + ceil(recent pending/2). Missing identities or loads are unknown, not zero. Exact is a preliminary roster match, not identity proof. Threshold and capacity are provisional editorial settings.

## Production gates
- Validate identities, assignment grain and export schema on RESTI. Obtain live submission statuses for stale records through authorized editorial checks.
- Test in browser with actual CSV on a trusted device. Validate the optional multilingual embedding model, evaluate against editor-labeled pairs and compare with lexical baseline. Do not treat similarity as calibrated probability.
- Provision Supabase; apply migration only after review. Implement transactional import RPC, authenticated roster maintenance, membership enforcement, atomic reservation/reconciliation, source timestamps with time-of-day, retention, backup and RLS tests.
- Enable private editorial authentication, then deploy frontend through Cloudflare Pages. A private GitHub repository does not make its hosted website private.
- No raw editorial files, real reviewer data, manuscript metadata, or credentials in repository. No automatic OJS writing. No cloud upload without editorial approval.
