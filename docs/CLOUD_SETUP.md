# Cloud deployment runbook — RESTI only

Status: V0.2 application source and local tests complete; no live Supabase or Cloudflare deployment yet. Never commit editorial files or secrets.

## 1. Supabase setup
Use the authorized RESTI account to create or select a dedicated test project in https://supabase.com/dashboard. Do not reuse an unrelated application database.
Apply supabase/migrations/001_initial.sql then 002_transactional_sync.sql once in the SQL editor of the empty test project. Inspect errors before retrying.
Disable public user signup in Auth settings. Create/invite only authorized editorial test users via the dashboard. Add their actual Auth user UUIDs in public.editor_members with manager/editor/viewer roles through the SQL editor. Never publish passwords or service_role credentials. Test a nonmember and a viewer as well as an editor and manager. Verify email and password policies.
Copy the project URL and publishable (or legacy anon) key into a local ignored .env file, using .env.example. These are public client credentials; RLS is mandatory. Do not use service_role. Set VITE_REQUIRE_CLOUD=true for all hosted builds.

## 2. Verify before importing real data
Run npm install, npm test, npm run test:db, npm run build, npm run test:browser in a local checkout. The browser test assumes a local-mode build; use a separate cloud-mode build to verify the real service. Test login, logout, expired sessions, outsider denial, direct writes denied, roster manager-only, snapshot rollback, simultaneous assignment logging and repeat imports. Use synthetic data first. Check auth logs and network traffic; inspect response sizes and timeouts with representative data volumes. Confirm no titles, email addresses or review comments are transferred by the importer. Review dependency audit and model asset security. Obtain explicit editorial authorization for cloud storage before importing real data.

## 3. Cloudflare Pages
In the authorized Cloudflare account, connect the existing private GitHub repository agusperdanawindarto/SmartReview. Use main, npm run build, output dist, Node 22, and the three VITE_ variables above. Do not publish a local-mode build. Verify HTTPS, access gating, and all cloud tests on a non-production URL before allowing RESTI editors. A private GitHub repository does not imply a private website. The deployed frontend must enforce membership at the database layer. Restrict preview access as appropriate.

## 4. Operating policy
Import current OJS Review Report snapshots at least twice on busy days and before major batches; enter actual export date/time in WIB. A snapshot older than 12 hours blocks recommendations. Manually verify OJS status, current review workload, identities, expertise and conflicts before assignment. Record confirmed OJS assignments in the shared workspace. No automatic writes to OJS. Historical unresolved records are not proof of live workload. Exact name mapping is preliminary; verify accounts manually. Semantic scores are not calibrated probabilities.

## 5. Release status
HOLD production until actual Supabase access, browser AI smoke test, expert-labeled recommendation evaluation, real authentication/security tests, dependency audit and hosting verification succeed. Do not upload original exports or manuscript data to GitHub.
