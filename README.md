# Cellblock 201 — Server 201 Community Hub & Chronicles

Original community hub and newsroom for **Lands of Jail · Server 201** (**HAV**, **SoA**, **ROF**, **NBD**), built for **Cloudflare Pages + D1 + R2** with **30-language automatic translation** (including RTL for Arabic, Urdu & Persian), a **native-app mobile UI (`<= 768px`)**, an **Obsidian Gold Citadel 3D desktop stage (`>= 1024px`)**, a unified **16-section Owner/Admin Hub** with clean **2-tier RBAC**, Chronicles Newsroom, 6-Game Arcade, and automatic live-sync updates.

**Production Build ID:** `2026.12.25.16`

## Key Features & Architecture
- **Obsidian Gold Citadel 3D Stage & Frosted Glass UI (`public/js/features/desktop-3d.js`, `public/css/desktop-3d.css`, `public/css/app.css`):** Desktop (`>= 1024px`) renders faceted obsidian-and-gold architectural crystals, double orbital astrolabe rings, soft-focus foreground depth-of-field bokeh, rising gold-leaf embers, volumetric sapphire-and-gold aurora ribbons, and frosted obsidian glass cards with subtle per-route ambient lighting (`data-route`). Mobile (`<= 1023px`) uses a lightweight GPU-only breathing aurora mesh with `0px` horizontal overflow.
- **Unified 16-Section Owner/Admin Hub & 2-Tier RBAC (`public/js/features/admin-panel.js`, `public/js/features/admin-core.js`, `server/routes/admin.js`):** Strictly visible only to signed-in staff (last item in desktop topbar & mobile drawer; guests/members redirected cleanly away from `#/admin`).
  - **Owner:** Full control over all 16 sections (`Inbox`, 11 `Content` sections, and 4 `Owner Only` sections: `Alliances`, `Site & Banner`, `Accounts`, `Backup & Reset`), R2 media cleanup on deletes, and News reader-note moderation.
  - **Admin:** Access to `Inbox` + all 11 `Content` sections (Add/Edit, Omar TV YouTube RSS sync, R2 uploads) with server-enforced delete protection.
- **30-Language Engine (`public/js/core/i18n.js` + 29 `public/locales/*.json`):** Inline English fallback + 29 lazy-loaded locale JSON files (299 keys each, 100% parity), browser language auto-detection, RTL support (`ar`, `ur`, `fa`), and dynamic content translation with **"Show Original"** toggle.
- **VIP 3-Step Combat Dossier & Auto-CSV Roster (`public/js/features/roster-community.js`, `public/js/features/pages.js`, `server/routes/public.js`):** Authenticated `POST /api/public/roster-upsert` with FC/T11 troop tracking, 4★+ SSR hero selection, and CSV Import/Export/Template inside Hub → Roster.
- **Desktop Loading Experience & Audio Handoff (`public/js/features/desktop-3d.js`, `public/assets/preloader-bgm.mp3`, `public/assets/server201-anthem.mp3`):** Plays the studio-blended loading mix (`preloader-bgm.mp3`) on desktop and crossfades smoothly into `server201-anthem.mp3` on Enter, persisting mute state in `cb201_audio_pref`.
- **Automatic Dec 25 Christmas Theme (`public/js/features/christmas.js`, `public/js/features/christmas-desktop-fx.js`):** Activates automatically strictly on December 25 (Server Time `UTC-02:00` or local time) and cleans up all DOM/storage artifacts on December 26.
- **Hardened Security (`server/auth.js`, `server/routes/auth.js`, `schema.sql`):** Web Crypto PBKDF2 password hashing, HttpOnly `SameSite=Lax` signed cookie sessions, cross-tab sign-out sync (`cb201_auth_sync`), rate limiting, CSRF/origin checks, and strict server-side RBAC.
- **PWA Speed & Auto-Refresh (`public/sw.js`, `public/js/app.js`):** Versioned 29-asset shell precache (`cb201-shell-v2026.12.25.16`), Cache-First Google Fonts, Stale-While-Revalidate HTML, and automatic lower-version cache purge & reload.

## Commands
| Command | Purpose |
|---|---|
| `npm run dev` | Full Cloudflare Pages + D1/R2 local runtime via Wrangler (`port 8788`). Copy `.dev.vars.example` → `.dev.vars` and run `npm run db:init:local` first. |
| `npm run check` | Validates syntax across all 33 JS/CJS/MJS files and 100% key parity across all 29 locale JSON files (299 keys each). |
| `npm run check:mobile` | Headless Chrome 5-phone mobile UI QA suite (`360×800` to `430×932` — 300 checks, `0px` overflow, touch targets, RTL). |
| `npm run check:e2e` | Headless Chrome interactive E2E click & flow suite across 3 mobile viewports + desktop `1280×800` (53 checks). |
| `npm run db:init:local` | Applies `schema.sql` to local Wrangler D1 database. |
| `npm run db:init:remote` | Applies `schema.sql` to remote production Cloudflare D1 database. |
| `npm run deploy` | Deploys `public/` and `functions/` to Cloudflare Pages (`main` branch). |

## Production Deployment (Cloudflare Pages + D1 + R2)
1. Confirm D1 (`DB`) and R2 (`MEDIA`) bindings in `wrangler.toml` and Cloudflare Pages Dashboard.
2. Apply `schema.sql` to remote D1 (idempotent `IF NOT EXISTS`):
   ```powershell
   npm run db:init:remote
   ```
3. Set `OWNER_USERNAME` and `OWNER_PASSWORD` as encrypted Secrets in Cloudflare Pages Dashboard (`Settings → Variables & Secrets`).
4. Run all QA suites before deploying:
   ```powershell
   npm run check
   npm run check:mobile
   npm run check:e2e
   ```
5. Deploy to Cloudflare Pages and verify `/api/health`:
   ```powershell
   npm run deploy
   ```

> **Build ID Sync:** Keep `APP_BUILD_ID` (`2026.12.25.16`) matched across `config/api-config.js`, `public/js/core/config.js`, `public/sw.js`, `public/js/features/desktop-3d.js`, and all `?v=` query strings in `public/index.html`.

## Documentation Links
- Owner & Admin Hub Guide → [`docs/ADMIN_GUIDE.md`](docs/ADMIN_GUIDE.md)
- Project Structure Map → [`docs/PROJECT_MAP.md`](docs/PROJECT_MAP.md)
- Cloudflare Deployment Checklist → [`docs/DEPLOY_CHECKLIST.md`](docs/DEPLOY_CHECKLIST.md)
- Full Architecture & Audit Graph → [`FULL_PROJECT_AUDIT_GRAPH.md`](FULL_PROJECT_AUDIT_GRAPH.md)
- Historical Bug Audit Log → [`docs/BUG_AUDIT_LOG.md`](docs/BUG_AUDIT_LOG.md)
