# RESTI SmartReview — GitHub Pages only

No Supabase, no OJS API, no login, no new passphrase. Same public hosting pattern as FaHuSa-Games. The editor portal automatically fetches `public/data/weekly.public.json`; the local full-detail SmartReview remains separate.

## IMPORTANT: public means public
Names, affiliation, expertise and coarse workload status per reviewer are personal/editorial information. A public JSON file and all its revisions can be downloaded by anyone. Removing email, manuscript title, reviewer username, submission ID, dates of individual assignments, comments and exact counts does not make named workload anonymous. Obtain documented approval of RESTI's data owner for these specific fields before creating or publishing a real snapshot. The public branch is initially empty; only synthetic demonstration is available. No private source file has been uploaded.

If approval is not granted, use the local app for full editorial data or a private access-controlled GitHub data distribution mechanism; no-login public Pages cannot meet confidentiality requirements.

## Saturday procedure (after approval)
1. Export the Review Report CSV from OJS to the private folder. Keep the roster fixed locally; update only if reviewer membership changes.
2. Run the local export script with actual WIB export time, output outside the repository, and explicit approval switch:
```powershell
node scripts/prepare-public.mjs 'D:\EDITOR RESTI 2026\RESTI_SmartReview_Roster_Import.csv' 'D:\EDITOR RESTI 2026\reviews-YYYYMMDD.csv' 'YYYY-MM-DDTHH:mm:ss+07:00' 'D:\EDITOR RESTI 2026\weekly.public.json' --approved-public-release
```
3. For manual CLI export only: inspect the approved JSON locally and replace only `public/data/weekly.public.json` on main. The Windows Updater automates this step (see below). GitHub Actions validates the schema and deploys Pages. Never upload raw CSV or private records. Browser polls every 30 seconds when not searching, subject to deployment/cache.
4. Editor checks snapshot date. Recommendation is held after 7 days. Workload is a coarse band at capacity 3, not exact; no submission-level duplicate check or detailed workload history in public mode. Verify OJS before assigning.

## Tests
npm test; npm run test:weekly; node tests/public-snapshot.test.mjs; node scripts/check-public.mjs; npm run build.
Semantic AI validation and production multi-device test are outstanding. Historical encrypted snapshot files remain in Git history but are no longer assembled or deployed by this build.

## Workload balancing
The approved public snapshot retains the same four reviewer fields. State bands: longgar (0), masih tersedia (1–2), penuh (≥3), perlu verifikasi (old accepted review below capacity), and unverified. Legacy hold remains supported. Exact named counts and individual assignments remain local. Dashboard cards filter the directory; default sort is lowest load. Recommendations first enforce relevance and capacity; priority score is 0.65 × relevance + 0.35 × availability (1 for light, 0.5 for limited), a design heuristic, not a validated optimization. Weekly snapshot cannot track new OJS assignments; verify before assigning.

## Windows Database Updater (automatic publication)
Double-click RESTI Database Updater.cmd, select one OJS Review Report CSV, and confirm public release and actual export time. The updater retains a local JSON backup, checks the current GitHub snapshot in an isolated temporary clone, rejects older or conflicting snapshots, commits only the four approved fields to main, verifies the remote file, and checks the live GitHub Pages JSON. No manual JSON upload is required. It uses the administrator's existing Git Credential Manager and configured Git identity; editors never need credentials. If the website is not yet updated, the updater opens GitHub Actions and reports deployment pending, not success. An unchanged snapshot does not generate a duplicate commit. The CSV remains local.
## Reminder monitoring
The same CSV update produces a public aggregate (no individual reminder information) and an administrator-only HTML report in D:/EDITOR RESTI 2026/Reminder-Internal, opened automatically by the updater. Only accepted, unfinished, non-declined/non-cancelled assignments with deadlines before the snapshot count as overdue. Date Reminded is a recorded timestamp, not a count or delivery receipt; reminders before acceptance or ambiguous same-day times are separated. Public reviewer recommendations retain the existing workload heuristic. Never upload the private HTML or raw CSV. Older snapshots without reminderSummary remain supported.
