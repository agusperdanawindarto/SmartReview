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
3. Inspect the approved JSON locally. Replace only `public/data/weekly.public.json` in the public repository and commit to main. GitHub Actions validates the schema and deploys Pages. Never upload raw CSV or private records. Browser polls every 30 seconds when not searching, subject to deployment/cache.
4. Editor checks snapshot date. Recommendation is held after 7 days. Workload is a coarse band at capacity 3, not exact; no submission-level duplicate check or detailed workload history in public mode. Verify OJS before assigning.

## Tests
npm test; npm run test:weekly; node tests/public-snapshot.test.mjs; node scripts/check-public.mjs; npm run build.
Semantic AI validation and production multi-device test are outstanding. Historical encrypted snapshot files remain in Git history but are no longer assembled or deployed by this build.

## Workload balancing
The approved public snapshot retains the same four reviewer fields. State bands: longgar (0), masih tersedia (1–2), penuh (≥3), perlu verifikasi (old accepted review below capacity), and unverified. Legacy hold remains supported. Exact named counts and individual assignments remain local. Dashboard cards filter the directory; default sort is lowest load. Recommendations first enforce relevance and capacity; priority score is 0.65 × relevance + 0.35 × availability (1 for light, 0.5 for limited), a design heuristic, not a validated optimization. Weekly snapshot cannot track new OJS assignments; verify before assigning.
