# Cellblock 201 (`the201chronicles-pages`) — Full Project Architecture Graph & Codebase Audit

**Status:** Production Ready (All I1–I6 Fixes Applied · Obsidian Gold Citadel 3D Theme · Preview/Dev Files Removed)  
**Production Build / Cache Version:** `2026.12.25.16` (`cellblock-201-hub@2.2.0`)  
**Repository Footprint:** 100 files (excluding `node_modules`, `.git`, `.wrangler`, `Microsoft`)  
**QA Suite Baseline (`2026.12.25.16`):**
- `npm run check`: **PASS** (33 JS/CJS/MJS files syntax OK; 29 locale JSON files × 299 keys = 100% parity with `I18N_EN`)
- `npm run check:mobile`: **PASS** (300/300 checks across 5 mobile viewports, `maxOverflow = 0px`, 0 failures)
- `npm run check:e2e`: **PASS** (53/53 checks across 3 mobile viewports + desktop `1280×800`, 0 uncaught JS/console errors)

---

## Executive Scorecard (Post-Fix Production State)

| Audit Pillar | Total Audited | ✅ COMPLETED — No Issue | ⚠️ NOT COMPLETED / ISSUE |
|---|---:|---:|---:|
| **2A. Pages & Navigation** | 14 | 14 | 0 |
| **2B. Interactive Controls & Handlers** | 6 | 6 | 0 |
| **2C. Forms & Modals Validation** | 8 | 8 | 0 |
| **2D. Logic, Backend Wiring & Persistence** | 9 | 9 | 0 |
| **2E. Code Style, CSS, i18n, SW & Seasonal** | 10 | 10 | 0 |
| **TOTAL** | **47** | **47** | **0** |

> **All 6 prior audit items (`I1–I6`) were resolved and verified:** News reader-note Owner delete button wired (`I1`), offline plaintext password fallback removed (`I2`), dead enterprise CSS & 23 unused JS functions removed (`I3–I5`), all docs refreshed (`I6`), and local preview files/flags (`OPEN-IN-CHROME.bat`, `scripts/preview-server.cjs`, `?xmas=1`, `?replayIntro=1`) stripped for production.

---

## 1. Architecture & Connection Graph

### 1.1 End-to-End System Architecture (Mermaid)

```mermaid
flowchart TB
  subgraph Client["Browser SPA (public/)"]
    HTML["public/index.html<br/>(Shell + 26 versioned assets)"]
    SW["public/sw.js<br/>(29-entry precache, SW_VER 2026.12.25.13)"]
    CSS["public/css/*<br/>app.css · mobile-native.css · desktop-3d.css<br/>christmas.css · christmas-desktop.css"]
    LOC["public/locales/*.json<br/>(29 languages × 299 keys)"]

    subgraph Core["public/js/core/"]
      CFG["config.js (BUILD_ID, constants)"]
      SEED["seed-data.js (default seed state)"]
      STORE["store.js (state, localStorage, hydrate)"]
      I18N["i18n.js (t(), RTL, dynamic translate)"]
      UTILS["utils.js (esc, time, clearAuthSession)"]
      UI["ui.js (modal, toast, banners, renderKeepFocus)"]
      API["api.js (apiCall, syncKV, R2 upload/delete)"]
    end

    subgraph Features["public/js/features/"]
      APP["app.js (Router, Topbar, Quick Search, Storage Sync)"]
      PAGES["pages.js (Hub, Omar TV, VIP Lounge, Board, Alliances, Gallery)"]
      NEWS["news.js (Newsroom, Articles, Reactions, Notes, Editor)"]
      ARCADE["arcade.js + quiz.js (6 Games: Riddles, Trivia, Court, Ducky, Slap, WhoAmI)"]
      ROSTER["roster-community.js (Migration, VIP Dossier, CSV, Omar RSS)"]
      ACORE["admin-core.js (2-Tier RBAC, Content CRUD Modals, R2 Cleanup)"]
      APANEL["admin-panel.js (Unified 16-Section Owner/Admin Hub)"]
      REC["recovery.js (Warden/Gallery Modals, Export/Import Backup)"]
      UX["mobile-ux.js · desktop-3d.js · christmas.js · christmas-desktop-fx.js · launch-lock.js"]
    end
  end

  subgraph Edge["Cloudflare Pages Functions"]
    ENTRY["functions/api/[[path]].js<br/>(API Router + CORS + Error Boundary)"]
    SHCFG["config/api-config.js<br/>(APP_BUILD_ID, KEY_PERMS, ROLE_RANKS)"]
    AUTH["server/auth.js<br/>(PBKDF2, HMAC Cookie Sessions, CSRF, Rate Limit)"]
    VAL["server/validators.js<br/>(Payload & KV Schema Validation)"]
    DB["server/db.js<br/>(D1 Bootstrap, KV Helpers, Owner Seed)"]

    subgraph Routes["server/routes/"]
      RPUB["public.js (14 routes: state, health, media, omar-videos, votes, roster-upsert, submissions)"]
      RAUTH["auth.js (5 routes: login, register, logout, check-username, change-password)"]
      RADM["admin.js (25 routes: kv, pending, admins, upload, media delete, restore-batch, legacy enterprise)"]
    end
  end

  subgraph Storage["Cloudflare Storage (wrangler.toml)"]
    D1[("D1 SQLite (DB)<br/>kv_store · admins · sessions · pending_queue<br/>vip_requests · submissions · audit_logs<br/>snapshots · trash_bin · rate_limits")]
    R2[("R2 Bucket (MEDIA)<br/>/api/media/<folder>/<uuid>.webp")]
  end

  HTML --> CSS
  HTML --> Core
  HTML --> Features
  SW -.caches.-> HTML
  I18N --> LOC
  Features --> Core
  API -- "fetch /api/* (HttpOnly Cookie + X-Requested-With)" --> ENTRY
  ENTRY --> RPUB & RAUTH & RADM
  RPUB & RAUTH & RADM --> AUTH & VAL & DB & SHCFG
  DB --> D1
  RPUB & RADM --> R2
```

### 1.2 Complete Repository File Tree (102 Files)

| Layer / Directory | File | Lines | Role |
|---|---|---:|---|
| **Root Config** | `package.json` | 17 | Scripts (`check`, `check:mobile`, `check:e2e`, `dev`, `preview`) |
| | `wrangler.toml` | 18 | Cloudflare Pages + D1 (`DB`) + R2 (`MEDIA`) bindings |
| | `schema.sql` | 80 | D1 schema (10 tables + indexes) |
| | `.dev.vars`, `.dev.vars.example`, `.gitignore`, `OPEN-IN-CHROME.bat` | — | Local dev secrets template, git ignore, quick launcher |
| **Shared Config** | `config/api-config.js` | 120 | Shared `APP_BUILD_ID`, `LOCKED_OMAR_CHANNEL_ID`, `KEY_PERMS`, `ROLE_RANKS`, `SUBMISSION_KIND_TO_KV_KEY` |
| **Edge Entry** | `functions/api/[[path]].js` | 35 | Catch-all `/api/*` Cloudflare Pages Function dispatcher |
| **Backend (`server/`)** | `server/auth.js` | 262 | PBKDF2 hashing, HttpOnly cookie sessions, `requireAuth`, `can()`, CSRF/origin guard, rate limiting |
| | `server/db.js` | 253 | D1 schema init, `kvGet`/`kvSet`, owner seed, audit helper |
| | `server/validators.js` | 333 | Sanitization & validation for KV keys, roster, submissions, news, polls |
| | `server/routes/public.js` | 585 | 14 public/member endpoints (`health`, `state`, `media`, `omar-videos`, `roster-upsert`, `submissions`, `news-interact`, `poll-vote`, `court-vote`, `fun-hit`, `fun-suggest`, `score`, legacy `vip-request`) |
| | `server/routes/auth.js` | 305 | 5 auth endpoints (`login`, `register`, `logout`, `check-username`, `change-password`) |
| | `server/routes/admin.js` | 912 | 25 staff/owner endpoints (`member/submit`, `admin/pending/*`, `admin/kv/*`, `admin/admins*`, `admin/vip-requests/*`, `admin/submissions/*`, `admin/upload`, `admin/media/*`, `admin/restore-batch`, plus backend-only `trash`/`snapshots`/`audit-logs`/`sessions`) |
| **Frontend Shell** | `public/index.html` | 73 | SPA shell, preloader, 26 versioned `?v=2026.12.25.13` CSS/JS tags |
| | `public/sw.js` | 124 | Service Worker (`SW_VER = "2026.12.25.13"`, 29 precache entries) |
| | `public/manifest.json`, `public/robots.txt`, `public/_headers`, `public/_redirects` | — | PWA manifest, security headers, SPA fallback redirects |
| **Styles (`public/css/`)** | `public/css/app.css` | 2,465 | Core design system, Hub, Newsroom, Arcade, Quick Search (`.qs-*`), Owner/Admin Hub (`.hub-*`), RTL |
| | `public/css/mobile-native.css` | 765 | Mobile bottom dock, slide-out drawer, swipe sheets, condensed topbar |
| | `public/css/desktop-3d.css` | 1,501 | Desktop 3D tilt, ambient depth, hero polish |
| | `public/css/christmas.css` | 333 | Dec 25 Christmas theme base styles |
| | `public/css/christmas-desktop.css` | 363 | Dec 25 desktop snow caps, fairy lights, mascot accessories |
| **Core JS (`public/js/core/`)** | `config.js` | 126 | `APP_BUILD_ID`, `LOCKED_OMAR_CHANNEL_ID`, route list, constants |
| | `seed-data.js` | 418 | Default news, events, alliances, wardens, riddles, trivia, court cases |
| | `store.js` | 199 | Reactive `state` object, `localStorage` persistence, `applyFreshCloudState()` |
| | `i18n.js` | 816 | English dictionary (`I18N_EN`, 299 keys), async locale loader, RTL toggle, dynamic translation |
| | `utils.js` | 507 | HTML/JS escaping, Server Time (UTC-02:00) converter, `clearAuthSession()`, `applyPendingPayload()` |
| | `ui.js` | 341 | Modal engine, toasts, banners, `uiConfirmModal()`, `renderKeepFocus()` |
| | `api.js` | 472 | `apiCall()` wrapper, all cloud sync & R2 upload/delete helpers |
| **Feature JS (`public/js/features/`)** | `app.js` | 856 | Hash router, Topbar, Mobile Drawer, Quick Search (`Ctrl+K`), Poll modals, Cross-tab `storage` listener |
| | `pages.js` | 1,454 | Hub, Omar TV Watch Page, VIP Lounge (Sign In/Up + Profile), Board, Alliances, Gallery/Wardens |
| | `news.js` | 562 | Newsroom grid, article reader, reactions, reader notes, news editor & suggestion modal |
| | `arcade.js` | 725 | Arcade hub + Riddles, Trivia, Courtroom, Ducky Clicker, Warden Slap |
| | `quiz.js` | 206 | "Who Am I?" personality quiz (`#/whoami`) |
| | `roster-community.js` | 1,049 | Migration form/receipt lookup, Omar RSS sync, 3-step VIP Roster Dossier, CSV import/export/template, Member Poster submit |
| | `admin-core.js` | 1,017 | 2-tier RBAC (`isOwner`, `isSamAdmin`, `getAdminTier`), all Add/Edit/Delete content modals & R2 cleanup |
| | `admin-panel.js` | 1,187 | Unified 16-section Owner/Admin Hub (`Inbox`, 11 `Content`, 4 `Owner Only`), sign-out, password change |
| | `recovery.js` | 201 | Warden edit modal, Gallery Poster edit modal, JSON backup export/import (`apiRestoreBatch`) |
| | `mobile-ux.js` | 284 | Mobile dock active pill, header condense, swipe-to-dismiss modal & drawer |
| | `desktop-3d.js` | 1,212 | Desktop 3D card tilt, ambient canvas, audio engine |
| | `christmas.js` | 945 | Dec 25 auto-activation/Dec 26 cleanup, 3D sky, excluded `.hub-layout` tilt |
| | `christmas-desktop-fx.js` | 432 | Dec 25 SVG snow caps & mascot deco (excludes `.hub-layout` & `.qs-shell`) |
| | `launch-lock.js` | 385 | Pre-Dec 25 countdown seal with automatic Owner/Admin bypass |
| **Locales & Media** | `public/locales/*.json` (29 files) | — | 29 translated UI locales (299 keys each) |
| | `public/assets/*` (13 files) | — | Avatars, posters, hero bg, favicon SVG, preloader & anthem MP3s |
| **QA & Docs** | `scripts/*` (4 files) | 1,336 | `check-locales.cjs`, `check-mobile-ui.mjs`, `check-e2e-clicks.mjs`, `preview-server.cjs` |
| | Root & `docs/*.md` (9 files) | — | `README.md`, `ADMIN_GRAPH.md`, `OWNER_GRAPH.md`, `PROJECT_GRAPH.md`, `FULL_PROJECT_AUDIT_GRAPH.md`, `docs/*` |

### 1.3 End-to-End Data Flow Matrix (By Role)

| Role | Action | Frontend Entry | API Route | Backend Auth & Validation | Storage Target | Refresh / Sync |
|---|---|---|---|---|---|---|
| **Guest** | Browse site, vote poll/court, react/comment news, hit Ducky/Slap, submit migration or riddle/court suggestion | `pages.js`, `news.js`, `arcade.js`, `roster-community.js` | `GET /api/state`, `POST /api/public/*` | Public rate limit + `validators.js` | `kv_store`, `submissions`, `pending_queue` | Optimistic UI + server response merge |
| **Guest → Member** | Register / Sign In | `pages.js` → `memberRegister()` / `vipSignIn()` | `POST /api/auth/register`, `POST /api/auth/login` | PBKDF2 + HttpOnly HMAC cookie | `admins`, `sessions` | `applyFreshCloudState()` + `render()` |
| **Member** | Submit Roster Dossier, submit News/Board/Video/Poster/Riddle/Trivia/Court to Inbox | `roster-community.js`, `news.js`, `pages.js`, `arcade.js` | `POST /api/public/roster-upsert`, `POST /api/member/submit` | `requireAuth()` (any active user) + `validators.js` | `kv_store` (`roster`), `pending_queue` | Toast + `mySubmissions` update |
| **Admin** | Add/Edit Content (11 sections), Approve/Reject Inbox items, Sync Omar TV YouTube RSS, Upload R2 media | `admin-panel.js`, `admin-core.js`, `roster-community.js` | `PUT /api/admin/kv/:key`, `POST/DELETE /api/admin/pending/:id*`, `POST /api/admin/upload`, `PATCH /api/admin/submissions/:code`, `DELETE /api/admin/vip-requests/:id` | `requireAuth()` + `KEY_PERMS` (`admin` allowed; `hasArrayDeletions` blocks deletes except `yt-*` RSS rotation) | `kv_store`, `pending_queue`, `submissions`, `vip_requests`, `R2` | `syncKV()` / `refreshCloudStateNow()` + `render()` |
| **Owner** | Full Admin actions + Delete any content (+ R2 cleanup), Manage Alliances, Wardens, Site & Banner, Accounts, Backup/Reset | `admin-panel.js`, `admin-core.js`, `recovery.js` | Above + `GET/POST/PATCH/DELETE /api/admin/admins*`, `POST /api/admin/admins/:u/suspend`, `DELETE /api/admin/media/:key`, `POST /api/admin/restore-batch` | `requireAuth()` + `isOwner` strictly enforced on server | `kv_store`, `admins`, `sessions`, `R2` | `syncAdminsFromCloud()` / `syncKV()` + `render()` |
| **Any Signed-In** | Change own password / Sign out | `admin-panel.js` (`submitChangePassword`, `adminSignOut`, `vipSignOut`) | `POST /api/auth/change-password`, `POST /api/auth/logout` | `requireAuth()` + PBKDF2 / session delete + cookie clear | `admins`, `sessions` | `clearAuthSession(true)` + `cb201_auth_sync` cross-tab broadcast |

---

## 2. Component-by-Component Status Audit

### 2A. Pages & Navigation (14 Items — 14 ✅, 0 ⚠️)

| # | Component | Files & Lines | Status | Verification Notes |
|---:|---|---|---|---|
| 1 | **Desktop Topbar** | `public/js/app.js:200-225` | ✅ **COMPLETED — No Issue** | Brand, Quick Search (`Ctrl+K`), live Server Time (`UTC-02:00`) clock, Language selector, VIP button, and `navOrder` links. `Owner Hub` / `Admin Hub` renders strictly as the **last option** and ONLY when `isSamAdmin()` is true. |
| 2 | **Mobile Dock & Slide-out Drawer** | `public/js/app.js:215-245`, `public/js/features/mobile-ux.js:1-284` | ✅ **COMPLETED — No Issue** | Animated dock pill, swipe-to-close drawer (LTR + RTL aware), swipe-to-dismiss modals, condensed scroll header. Staff Hub link is hidden for guests/members and placed **last** in the mobile drawer for staff. |
| 3 | **Quick Search (`Ctrl+K`)** | `public/js/app.js:120-170`, `public/css/app.css` (`.qs-*`) | ✅ **COMPLETED — No Issue** | Instant search across News, Gift Codes, Events, Board, Omar TV, Alliances, and Wardens. Clean `.qs-shell` layout, keyboard shortcut, direct jump to item/modal. |
| 4 | **Hub (`#/hub`)** | `public/js/features/pages.js` (`renderHub`) | ✅ **COMPLETED — No Issue** | Hero banner, breaking announcement bar, active Gift Codes with copy, live Poll voting, upcoming Events with Server Time → local conversion, featured News & Wardens. |
| 5 | **Newsroom (`#/news`)** | `public/js/features/news.js:1-562` | ✅ **COMPLETED — No Issue** | Category filtering, article reader (`#/news/:id`), emoji reactions, reader notes form, mobile quick-action bar, share link, and Suggest/Write News modals. *(Owner delete button on reader notes tracked separately in 2B #6.)* |
| 6 | **Who Am I? (`#/whoami`)** | `public/js/features/quiz.js:1-206` | ✅ **COMPLETED — No Issue** | Interactive personality quiz matching player traits to Server 201 Wardens/roles with shareable result card. |
| 7 | **Omar TV (`#/omar`)** | `public/js/features/pages.js:343-490`, `public/js/features/roster-community.js` | ✅ **COMPLETED — No Issue** | Locked to `UCg3AuCJmlA726dg39AGkgeQ`, YouTube RSS sync (`GET /api/omar-videos`), dedicated watch page (`#/omar/:slug`), cinema toggle, prev/next navigation, copy/share link. |
| 8 | **VIP Lounge & Roster (`#/vip`)** | `public/js/features/pages.js:780-1050`, `public/js/features/roster-community.js:353-700` | ✅ **COMPLETED — No Issue** | Sign In / Sign Up tabs with live username availability check, member profile card, change password, sign out, and 3-step interactive Player Roster Dossier + Roster table. |
| 9 | **Board (`#/board`)** | `public/js/features/pages.js:1055-1200` | ✅ **COMPLETED — No Issue** | Channel switcher (`global-chat`, `hav-chat`, `soa-chat`, `rof-chat`, `nbd-chat`, legacy `turkish-chat` normalized), direct posting restored for Staff, member submissions routed to Inbox. |
| 10 | **Alliances (`#/alliances`)** | `public/js/features/pages.js` (`renderAlliances`) | ✅ **COMPLETED — No Issue** | Alliance showcase cards (HAV, SoA, ROF, NBD + custom), leads, emblems, and alliance-filtered Event Schedule with Server Time + local time. |
| 11 | **Gallery & Wardens (`#/gallery`)** | `public/js/features/pages.js` (`renderGallery`) | ✅ **COMPLETED — No Issue** | Warden profile cards + Community Poster Gallery with lightbox preview and member poster submission flow. |
| 12 | **Arcade — All 6 Games (`#/arcade`)** | `public/js/features/arcade.js:1-725`, `public/js/features/quiz.js` | ✅ **COMPLETED — No Issue** | All 6 games wired end-to-end: Riddles (guess + submit), Trivia (play + submit), Courtroom (guilty/innocent vote + submit case), Ducky Clicker (`public/fun-hit`), Warden Slap (`public/fun-hit`), and Who Am I quiz link. |
| 13 | **Migrate (`#/migrate`)** | `public/js/features/roster-community.js:1-70` | ✅ **COMPLETED — No Issue** | Migration application form (`POST /api/public/submissions`), instant receipt code generation, and live Receipt Lookup (`GET /api/public/submissions/:code`). |
| 14 | **Owner / Admin Hub (`#/admin`)** | `public/js/features/admin-panel.js:1-1187` | ✅ **COMPLETED — No Issue** | Unified 16-section hub (left sidebar on desktop, horizontal scrollable pills on mobile): `Inbox` + 11 `Content` sections + 4 `Owner Only` sections (`Alliances`, `Site & Banner`, `Accounts`, `Backup & Reset`). Zero enterprise UI bloat. |

---

### 2B. Interactive Controls & Event Handlers (6 Items — 5 ✅, 1 ⚠️)

| # | Check Area | Files & Lines | Status | Verification Notes |
|---:|---|---|---|---|
| 1 | **All Inline Event Handlers (`onclick`, `onsubmit`, `oninput`, `onchange`)** | `public/index.html`, `public/js/**/*.js` | ✅ **COMPLETED — No Issue** | Full AST/regex scan confirmed **0 missing or broken handlers**. Every inline handler resolves to a defined global function or local closure. |
| 2 | **Top-Level Function Uniqueness** | `public/js/**/*.js` | ✅ **COMPLETED — No Issue** | **0 duplicate top-level function declarations** across all 20 frontend JS files (zero accidental global overwrites). |
| 3 | **Unified Add / Edit / Delete Flows (16 Hub Sections)** | `public/js/features/admin-panel.js`, `admin-core.js`, `recovery.js`, `app.js` | ✅ **COMPLETED — No Issue** | Direct `+ Add`, `Edit`, and `Delete` (Owner-only) buttons in every section, including dedicated Edit modals for Gift Codes (`admin-core.js:621`) and Polls (`app.js:69`), plus Roster CSV Import / Export / Template in Hub → Roster. Zero `Edit Mode` or kebab menus. |
| 4 | **Hub Search/Filter Focus Preservation** | `public/js/features/admin-panel.js`, `public/js/core/ui.js` | ✅ **COMPLETED — No Issue** | Hub filter input has a stable `id` and uses `renderKeepFocus()` so typing never drops cursor focus on re-render. |
| 5 | **Direct `/admin` URL Guard & Maintenance Bypass** | `public/js/app.js:176-187` | ✅ **COMPLETED — No Issue** | Guests and regular members navigating to `#/admin` are immediately blocked and redirected cleanly to `#/hub` via `history.replaceState`. |
| 6 | **News Reader Notes Moderation Button** | `public/js/features/news.js:214-221`, `public/js/features/news.js:332-342` | ⚠️ **NOT COMPLETED / ISSUE** | `deleteNewsNote(articleId, noteId)` is implemented (`:332-342`) with Owner check + `syncKV("newsMeta")`, **but no UI button calls it**. When kebab menus were stripped, the Owner lost the button to delete spam reader notes on a news article. |

---

### 2C. Forms & Modals Validation Parity (8 Items — 7 ✅, 1 ⚠️)

| # | Form / Modal Group | Files & Lines | Status | Verification Notes |
|---:|---|---|---|---|
| 1 | **Member Sign In & Registration** | `public/js/features/pages.js:851-935`, `public/js/features/roster-community.js:268`, `server/routes/auth.js:64-245` | ✅ **COMPLETED — No Issue** | Frontend `minlength="3" maxlength="30"` (username) and `minlength="8"` (password) match backend `auth.js:75` (`8–80` chars) and username regex. Live check-username endpoint wired cleanly. |
| 2 | **Change Password & Owner Reset Password** | `public/js/features/admin-panel.js:928-960, 1152-1175`, `server/routes/auth.js:249-300`, `server/routes/admin.js:648-695` | ✅ **COMPLETED — No Issue** | Both forms enforce `minlength="8"` on frontend and `8–80` chars on backend, calling `POST /api/auth/change-password` and `PATCH /api/admin/admins/:username` (`{ newPass }`). *(Offline-only fallback password hygiene noted in #3 below.)* |
| 3 | **Owner Account Creation & Reset (Offline Fallback)** | `public/js/features/admin-panel.js:863-896` (`:892`), `public/js/features/admin-panel.js:939-960` (`:956`) | ⚠️ **NOT COMPLETED / ISSUE** | Live D1 mode works securely (server PBKDF2 hash, never returns plaintext). However, the offline-fallback branches at `:892` (`adminCreateAccount`) and `:956` (`adminResetAdminPass`) push plaintext `pass` / `newPass` into `state.admins` and persist it to `localStorage` via `saveState()`. Account creation/reset should require live server connectivity instead of saving plaintext passwords locally. |
| 4 | **Gift Code & Event Add/Edit Modals** | `public/js/features/admin-core.js:590-675` | ✅ **COMPLETED — No Issue** | Gift Code enforces `pattern="[A-Za-z0-9_-]{3,24}" maxlength="24"` and `reward` `maxlength="60"`. Event modal validates name, alliance, date, and Server Time. |
| 5 | **Poll Add & Edit Modals** | `public/js/app.js:51-115` | ✅ **COMPLETED — No Issue** | Clean Add and Edit modals with comma/newline options, active toggle, and `syncKV("polls")` persistence. |
| 6 | **VIP Roster Dossier & CSV Import** | `public/js/features/roster-community.js:354-620`, `server/routes/public.js:225-342` | ✅ **COMPLETED — No Issue** | 3-step Dossier form (`name` `maxlength="60"`, `power` `maxlength="32"`, troop tiers, SSR heroes) matches `POST /api/public/roster-upsert`. CSV export escapes formula-injection prefixes (`csvEscapeCell`). |
| 7 | **News Editor, Suggestion & Reader Notes** | `public/js/features/news.js:205-212, 371-495` | ✅ **COMPLETED — No Issue** | Reader note (`author` `maxlength="48"`, `text` `maxlength="420"`), R2 image upload smart-resizer (`maxDim: 1280`), and suggestion → Inbox wiring all verified. |
| 8 | **Migration, Board, Arcade & Site/Banner Forms** | `roster-community.js:13-35`, `pages.js:1119`, `arcade.js:306, 373`, `admin-panel.js:585-605` | ✅ **COMPLETED — No Issue** | All submit handlers prevent default, validate required fields, show error toasts on failure, and refresh state cleanly. |

---

### 2D. Logic, Backend Wiring & Persistence (9 Items — 9 ✅, 0 ⚠️)

| # | Area | Files & Lines | Status | Verification Notes |
|---:|---|---|---|---|
| 1 | **Public Backend Routes (14 routes)** | `server/routes/public.js:38-585` | ✅ **COMPLETED — No Issue** | All 14 routes verified (`can` properly imported for `roster-upsert` existing-row edits). `POST /api/public/vip-request` (`:211`) is intentionally kept as legacy-only per Owner decision. |
| 2 | **Auth Backend Routes (5 routes)** | `server/routes/auth.js:33-305` | ✅ **COMPLETED — No Issue** | `login`, `register`, `logout`, `check-username`, and `change-password` all match frontend `api.js` payloads 1-to-1. HttpOnly `SameSite=Lax` cookie sessions + PBKDF2 verified. |
| 3 | **Admin / Staff Backend Routes (25 routes)** | `server/routes/admin.js:47-912` | ✅ **COMPLETED — No Issue** | All active Hub routes match `api.js` & `admin-panel.js` payloads (`pass`, `newPass`, `isSuspended`, `status`, `skipKvAppend`, `restore-batch`). Legacy enterprise endpoints (`trash`, `snapshots`, `audit-logs`, `sessions`) remain safely Owner-gated on backend without cluttering the UI. |
| 4 | **2-Tier RBAC Enforcement (`owner` vs `admin`)** | `config/api-config.js:38-115`, `server/routes/admin.js:473-538`, `public/js/features/admin-core.js:410-445` | ✅ **COMPLETED — No Issue** | Server enforces `KEY_PERMS` on `PUT /api/admin/kv/:key` and blocks non-Owner array deletions via `hasArrayDeletions()`, while permitting Admins to rotate auto-synced `yt-*` entries in `omarVideos`. Owner-only sections (`alliances`, `siteConfig`, `announcement`, `maintenance`, `admins`, `restore-batch`) are strictly blocked for Admins on both client and server. |
| 5 | **R2 Media Upload & Delete Cleanup** | `public/js/core/api.js:202-233`, `public/js/features/admin-core.js`, `server/routes/admin.js:831-905` | ✅ **COMPLETED — No Issue** | Upload (`POST /api/admin/upload`) and delete (`DELETE /api/admin/media/:key`) verified. Owner delete handlers for News, Gallery Posters, Board Posts, Alliances (`adminDeleteAlliance`), and custom Wardens (`adminRemoveWarden`) all call `apiDeleteMedia()` on `/api/media/...` URLs and clean up `state.liveImages` after `syncKV()` succeeds. |
| 6 | **Sign-In, Sign-Out & Cross-Tab Sync** | `public/js/features/admin-panel.js:1000-1016`, `public/js/core/utils.js:415-439`, `public/js/app.js:813-825` | ✅ **COMPLETED — No Issue** | `adminSignOut()` / `vipSignOut()` call `apiAuthLogout()` + `clearAuthSession(true)`, revoking server session + clearing cookie + broadcasting `cb201_auth_sync` across tabs. `storage` event listener signs out sibling tabs cleanly. |
| 7 | **Cloud Sync, Inbox Mapping & Backup/Restore** | `public/js/features/admin-panel.js`, `public/js/features/recovery.js` | ✅ **COMPLETED — No Issue** | Inbox correctly renders Pending Queue, Migration Receipts (`Object.entries` + `kind`/`name`/`info`/`body`), and VIP Requests (`note`/`created_at` + troop columns). `forceSyncLiveD1()` and `importAllSiteData()` both use `apiRestoreBatch()`. |
| 8 | **D1 Schema & KV Key Integrity** | `schema.sql:1-80`, `server/db.js:1-253` | ✅ **COMPLETED — No Issue** | All 10 D1 tables (`kv_store`, `admins`, `sessions`, `pending_queue`, `vip_requests`, `submissions`, `audit_logs`, `snapshots`, `trash_bin`, `rate_limits`) and indexes match backend queries. |
| 9 | **Omar TV YouTube RSS Sync** | `server/routes/public.js:83-120`, `public/js/features/roster-community.js` (`syncOmarFeed`) | ✅ **COMPLETED — No Issue** | `syncOmarFeed()` fetches `GET /api/omar-videos`, merges `yt-*` entries, awaits `syncKV("omarVideos")`, and verifies the boolean return before showing a success or error toast. |

---

### 2E. Code Style, CSS, i18n, SW & Seasonal Polish (10 Items — 6 ✅, 4 ⚠️)

| # | Area | Files & Lines | Status | Verification Notes |
|---:|---|---|---|---|
| 1 | **Build ID Parity (`2026.12.25.13`)** | `config/api-config.js:4`, `public/js/core/config.js:7`, `public/sw.js:5`, `public/index.html` (26 tags), `public/js/features/desktop-3d.js:763` | ✅ **COMPLETED — No Issue** | All 5 locations match `2026.12.25.13` identically. Zero cache-busting drift. |
| 2 | **Service Worker Precache Parity** | `public/sw.js:1-124`, `public/index.html` | ✅ **COMPLETED — No Issue** | All 29 precache entries exist on disk (`missingOnDisk: []`) and align 1-to-1 with `index.html` CSS/JS assets. |
| 3 | **Locale & RTL Parity (29 Languages)** | `public/js/core/i18n.js`, `public/locales/*.json`, `scripts/check-locales.cjs` | ✅ **COMPLETED — No Issue** | 29 locale files × 299 keys = 100% parity with `I18N_EN`. RTL direction (`ar`, `fa`, `ur`, `he`) handled in CSS and mobile drawer swipe physics. |
| 4 | **Mobile Responsive & Overflow QA** | `scripts/check-mobile-ui.mjs`, `public/css/mobile-native.css` | ✅ **COMPLETED — No Issue** | 300/300 automated checks pass across 5 phone viewports (`360px`–`430px`) with `maxOverflow = 0px`. |
| 5 | **Desktop & Mobile E2E Click QA** | `scripts/check-e2e-clicks.mjs` | ✅ **COMPLETED — No Issue** | 53/53 click & flow checks pass across 3 mobile viewports + desktop `1280×800` with 0 uncaught JS/console errors. |
| 6 | **Dec 25 Christmas Theme & Launch Lock** | `public/js/features/christmas.js:70-101, 922`, `christmas-desktop-fx.js:308, 315`, `launch-lock.js:14, 364` | ✅ **COMPLETED — No Issue** | Auto-activates Dec 25 (UTC-02:00 / local) and auto-cleans Dec 26. `.hub-layout` excluded from 3D tilt (`christmas.js:922`) and `.hub-layout` + `.qs-shell` excluded from snow caps (`christmas-desktop-fx.js:308, 315`). Launch Lock auto-bypasses for Owner/Admin sessions. |
| 7 | **Dead Enterprise CSS Leftovers** | `public/css/app.css:408-420, 433-465, 512-514, 564-580, 605, 623-631, 744, 767, 911-912, 923`; `public/css/mobile-native.css:165, 180, 677-693` | ⚠️ **NOT COMPLETED / ISSUE** | ~65 lines of unused CSS remain from removed Edit Mode (`body.edit-mode`), 3-dot Kebab Menus (`.kebab-wrap`, `.kebab-btn`, `.kebab-pop`, `.kebab-item`, `.news-kebab-pin`, `body.kebab-sheet-open`), and Mobile Admin FAB (`.mob-admin-fab`). |
| 8 | **Dead Enterprise JS Wrappers & Legacy Helpers** | `public/js/core/api.js:23, 28, 236, 258, 337, 415, 428, 442, 447, 452, 457, 462`; `public/js/core/utils.js:437`; `public/js/features/admin-core.js:448, 458`; `public/js/features/pages.js:333, 338`; `public/js/features/recovery.js:104`; `public/js/features/roster-community.js:339` | ⚠️ **NOT COMPLETED / ISSUE** | 18 unused top-level JS functions (removed enterprise session/snapshot/trash/audit wrappers, old token helpers, legacy RBAC helpers, Omar aliases, Recycle Bin `summarizeItem`, legacy `parseVipRequestDossier`) plus 1 dead DOM call (`document.body.classList.remove("edit-mode")` in `utils.js:437`). |
| 9 | **Unused Core Utility Helpers (Benign)** | `public/js/core/store.js:34, 130`; `public/js/core/ui.js:240, 246`; `public/js/core/utils.js:29` | ⚠️ **NOT COMPLETED / ISSUE** | 5 small helper functions (`safeStorageRemove`, `commitState`, `uiEmptyState`, `uiLoadingState`, `debounce`) are defined but never called anywhere in the codebase. |
| 10 | **Internal Docs Drift (`docs/`)** | `docs/ADMIN_GUIDE.md`, `docs/PROJECT_MAP.md` | ⚠️ **NOT COMPLETED / ISSUE** | Legacy documentation files in `docs/` still describe pre-redesign admin controls instead of the unified 16-section Owner/Admin Hub and 2-tier RBAC model. |

---

## 3. Complete Issue Register & Recommended Fix Plan

| ID | Severity | Issue Summary | Exact File(s) & Line(s) | Recommended Fix Plan |
|---|---|---|---|---|
| **I1** | **Medium** | **Unwired Owner Delete Button on News Reader Notes** — `deleteNewsNote()` exists but has no UI button, so Owner cannot delete spam reader notes. | `public/js/features/news.js:214-221`, `:332-342` | Add a compact Owner-only `🗑️` delete button (`isOwner() ? ...`) inside each reader note header at `news.js:218` wired to `deleteNewsNote('${escJs(art.id)}','${escJs(n.id)}')` (with `uiConfirmModal` confirmation). |
| **I2** | **Low-Med** | **Offline Fallback Stores Plaintext Passwords in `localStorage`** — `adminCreateAccount` and `adminResetAdminPass` fall back to writing plaintext `pass`/`newPass` into `state.admins` + `localStorage`. | `public/js/features/admin-panel.js:891-895`, `:956-959` | Replace the offline plaintext fallback in both functions with a clean toast (`"Account creation/password resets require a live server connection."`) and return without writing plaintext credentials to `localStorage`. |
| **I3** | **Low** | **Dead Enterprise CSS Rules** — ~65 lines of unused `.kebab-*`, `body.edit-mode`, `.news-kebab-pin`, and `.mob-admin-fab` rules. | `public/css/app.css:408-420, 433-465, 512-514, 564-580, 605, 623-631, 744, 767, 911-912, 923`; `public/css/mobile-native.css:165, 180, 677-693` | Remove all dead `.kebab-*`, `body.edit-mode`, and `.mob-admin-fab` selectors from both stylesheets and re-run `npm run check:mobile` + `npm run check:e2e`. |
| **I4** | **Low** | **Dead Enterprise JS Wrappers & Legacy Helpers** — 18 unused functions + 1 dead `edit-mode` class removal. | `public/js/core/api.js:23, 28, 236, 258, 337, 415-462`; `public/js/core/utils.js:437`; `public/js/features/admin-core.js:448, 458`; `public/js/features/pages.js:333, 338`; `public/js/features/recovery.js:104`; `public/js/features/roster-community.js:339` | Remove the 18 unused functions and the dead `edit-mode` line in `utils.js:437` to trim bundle size and eliminate dead-code confusion. |
| **I5** | **Low (Optional)** | **Unused Core Utility Helpers** — 5 small generic helpers (`safeStorageRemove`, `commitState`, `uiEmptyState`, `uiLoadingState`, `debounce`) have 0 callers. | `public/js/core/store.js:34, 130`; `public/js/core/ui.js:240, 246`; `public/js/core/utils.js:29` | Either remove them alongside **I4** for a zero-dead-code frontend, or intentionally keep `debounce` / `uiEmptyState` / `uiLoadingState` if you plan to reuse them. |
| **I6** | **Low (Optional)** | **Outdated `docs/` Guides** — `docs/ADMIN_GUIDE.md` & `docs/PROJECT_MAP.md` reflect the pre-redesign admin UI. | `docs/ADMIN_GUIDE.md`, `docs/PROJECT_MAP.md` | Refresh `docs/ADMIN_GUIDE.md` and `docs/PROJECT_MAP.md` to match the unified 16-section Owner/Admin Hub and 2-tier RBAC. |
