# Cloudflare Pages Production Deployment Checklist

**Production Build ID:** `2026.12.25.27`

Follow these steps whenever deploying **Cellblock 201** live to `*.pages.dev`.

---

## 1. First-Time Cloudflare Setup
1. **Create D1 Database:**
   ```powershell
   npx wrangler d1 create cellblock201-db
   ```
   Paste the returned `database_id` into `wrangler.toml`.
2. **Initialize Full D1 Schema (10 tables + indexes):**
   ```powershell
   npm run db:init:remote
   ```
3. **Create R2 Media Bucket:**
   ```powershell
   npx wrangler r2 bucket create cellblock201-media
   ```
4. **Set Production Secrets** in Cloudflare Dashboard (`Workers & Pages → cellblock201 → Settings → Variables & Secrets`):
   - `OWNER_USERNAME` = `<your Owner username>`
   - `OWNER_PASSWORD` = `<your strong secret password (8–80 chars)>`

---

## 2. Safe Re-Runnable D1 Migration Commands (Existing Live D1)
Every statement in `schema.sql` uses `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`:

```powershell
# 1) Apply schema.sql safely
npx wrangler d1 execute cellblock201-db --remote --file=./schema.sql

# 2) Ensure is_suspended exists on admins table
$cols = npx wrangler d1 execute cellblock201-db --remote --json --command "PRAGMA table_info(admins);" | Out-String
if ($cols -notmatch '"name"\s*:\s*"is_suspended"') {
  npx wrangler d1 execute cellblock201-db --remote --command "ALTER TABLE admins ADD COLUMN is_suspended INTEGER DEFAULT 0;"
} else {
  Write-Host "Column is_suspended already exists — skipped."
}

# 3) Clear any legacy plaintext pass_recovery values
npx wrangler d1 execute cellblock201-db --remote --command "UPDATE admins SET pass_recovery = '' WHERE pass_recovery != '';"
```

---

## 3. Pre-Deploy Production Verification
1. **Build ID Parity (`2026.12.25.27`):** Verify matching version across:
   - `config/api-config.js` (`APP_BUILD_ID`)
   - `public/js/core/config.js` (`APP_CONFIG.BUILD_ID`)
   - `public/sw.js` (`SW_VER`)
   - `public/js/features/desktop-3d.js` (`preloader-bgm.mp3?v=...`)
   - All 26 `?v=` CSS/JS tags in `public/index.html`
2. **Launch Lock State:**
   - Currently **ON** (`LAUNCH_LOCK.ENABLED: true` in `public/js/core/config.js` and `LOCK_ENABLED = true` in `public/index.html`), sealing the site until `25 Dec 2026 · 00:00:00 ST` (`2026-12-25T02:00:00Z`), verified against Cloudflare `serverNow` with fail-closed offline protection and automatic Owner/Admin bypass.
3. **Christmas Day Schedule:** `public/js/features/christmas.js` activates strictly on Dec 25 in Server Time (`UTC-02:00`, anchored to Cloudflare `serverNow`) and auto-cleans on Dec 26, with all dev/preview query overrides removed.
4. **Run All 3 Automated QA Suites (all must exit `0`):**
   ```powershell
   npm run check
   npm run check:mobile
   npm run check:e2e
   ```

---

## 4. Deploy to Cloudflare Pages & Verify Health
```powershell
npm run deploy
```

After deployment, verify `/api/health` on your deployed `*.pages.dev` URL:
```powershell
curl.exe -s https://<your-pages-subdomain>.pages.dev/api/health
```
Confirm the JSON response includes `"ok":true`, `"hasDB":true`, `"hasR2":true`, `"buildId":"2026.12.25.27"`, and a live `"serverNow"` timestamp.
