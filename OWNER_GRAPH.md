# Cellblock 201 — Simplified One-Place Owner Hub Graph (`OWNER_GRAPH.md`)

> **Design Goal:** Replace the over-engineered enterprise admin dashboard (5 role tiers, 10 permission checkboxes, 7 overlapping tabs, Edit Mode lock, Audit Logs, Sessions, Snapshots, Recycle Bin, 14 Quick Actions, `⌘K` palette) with a **clean, friends-only, one-place Owner Hub** where every section of the site uses the exact same **Add / Edit / Delete** flow, backed by a strict 2-tier **Owner vs. Admin** permission split.

---

## 1. Unified One-Place Owner Hub Architecture

Instead of juggling 7 tabs, a 14-button Quick Actions bar, `⌘K` Command Palette, and an on-page `Edit Mode` lock, `/admin` becomes a single **Owner Hub** (or **Admin Hub** for regular Admins) with one clean section picker and one active workspace:

```
┌────────────────────────────────────────────────────────────────────────┐
│  🛡️ Owner Hub   [Sam (Owner)]            [🌐 Maintenance: OFF] [Sign Out] │
├───────────────────────┬────────────────────────────────────────────────┤
│  SECTIONS             │  ACTIVE SECTION WORKSPACE                      │
│                       │  ┌──────────────────────────────────────────┐  │
│  📥 Inbox (N)         │  │  Section Title          [+ Add <Item>]   │  │
│  ───────────────────  │  │  [Quick search / filter if > 6 items]    │  │
│  CONTENT              │  ├──────────────────────────────────────────┤  │
│  📰 News              │  │  Item 1 Title & summary   [Edit] [Delete]│  │
│  📅 Events            │  │  Item 2 Title & summary   [Edit] [Delete]│  │
│  🎁 Gift Codes        │  │  Item 3 Title & summary   [Edit] [Delete]│  │
│  📊 Polls             │  └──────────────────────────────────────────┘  │
│  🧩 Riddles           │                                                │
│  📺 Omar TV           │  • Desktop: Compact left sidebar + main panel  │
│  💬 Board             │  • Mobile:  Horizontal scrollable section pills │
│  🖼️ Gallery & Wardens │  • Zero Edit Mode toggle required              │
│  🎯 Trivia            │  • Zero hidden ⋮ kebab menus                   │
│  ⚖️ Courtroom         │  • Same Add / Edit / Delete pattern everywhere │
│  🔐 VIP Roster        │                                                │
│  ───────────────────  │                                                │
│  OWNER ONLY           │                                                │
│  🏰 Alliances         │                                                │
│  🎨 Site & Banner     │                                                │
│  👥 Accounts          │                                                │
│  💾 Backup & Reset    │                                                │
└───────────────────────┴────────────────────────────────────────────────┘
```

### Section-by-Section Map (All 16 Manageable Areas in One Place)

| Group | Section ID | What Lives Here | Owner Actions | Admin Actions |
|---|---|---|---|---|
| **Queue** | `inbox` | Pending member submissions (`pendingQueue`), VIP Requests (`vip_requests`), Migration Receipts (`submissions`) | Approve / Reject / Update status | Approve / Reject / Update status |
| **Content** | `news` | Chronicles News articles (`newsArticles`) & reader notes (`newsMeta`) | `+ Add Story`, `Edit`, `Delete` | `+ Add Story`, `Edit` |
| **Content** | `events` | Dated & recurring alliance events (`events`) | `+ Add Event`, `Edit`, `Delete`, `Clear Past` | `+ Add Event`, `Edit` |
| **Content** | `giftCodes` | Active redeem codes (`giftCodes`) | `+ Add Code`, `Edit`, `Delete` | `+ Add Code`, `Edit` |
| **Content** | `polls` | Community polls (`polls`) | `+ Add Poll`, `Edit`, `Delete` | `+ Add Poll`, `Edit` |
| **Content** | `riddles` | Server 201 riddles (`riddles`) | `+ Add Riddle`, `Edit`, `Delete` | `+ Add Riddle`, `Edit` |
| **Content** | `omar` | Omar TV YouTube videos (`omarVideos`) | `+ Add Video`, `Sync YouTube`, `Edit`, `Delete` | `+ Add Video`, `Sync YouTube`, `Edit` |
| **Content** | `board` | Community board posts (`boardPosts`) | `+ Add Post`, `Edit`, `Delete` | `+ Add Post`, `Edit` |
| **Content** | `gallery` | Gallery posters (`galleryExtra`) + Wardens (`customWardens` / `wardenEdits` / `hiddenWardens`) | Posters: `+ Add`, `Edit`, `Delete` · Wardens: `+ Add`, `Edit`, `Delete`, `Restore Defaults` | Posters: `+ Add`, `Edit` *(Wardens hidden from Admin)* |
| **Content** | `trivia` | Arcade Trivia questions (`triviaQuestions`) | `+ Add Question`, `Edit`, `Delete` | `+ Add Question`, `Edit` |
| **Content** | `court` | Arcade Courtroom cases (`courtCases`) | `+ Add Case`, `Edit`, `Delete` | `+ Add Case`, `Edit` |
| **Content** | `roster` | Tension's VIP Roster (`roster`) | `+ Add Player`, `Import CSV`, `Edit`, `Delete` | `+ Add Player`, `Import CSV`, `Edit` |
| **Owner Only** | `alliances` | Alliance cards, schedules, emblems (`allianceEdits`, `customAlliances`) | `+ Add Alliance`, `Edit`, `Delete` | *Hidden & blocked (403)* |
| **Owner Only** | `site` | Site title/hero/subtitle/footer (`siteConfig`), Breaking Banner (`announcement`), Game Emojis/PNGs (`gameEmojis`), Maintenance toggle (`maintenance`) | Edit & Save directly inline | *Hidden & blocked (403)* *(Admin can still edit Breaking Banner from Content if desired, or keep Banner in Site — configurable)* |
| **Owner Only** | `accounts` | Friends' accounts (`admins` table) — simple list of Admins & Members | `+ Create Account`, `Make Admin / Make Member`, `Reset Password`, `Suspend / Unsuspend`, `Delete` | *Hidden & blocked (403)* |
| **Owner Only** | `backup` | Full JSON Backup/Restore & Arcade Score Reset (`duckEaten`, `bodWhips`, `leaderboard`) | `Export JSON`, `Import JSON`, `Reset Arcade Scores` | *Hidden & blocked (403)* |

---

## 2. Smooth Single-Flow Actions (Add / Edit / Delete)

Every list-based section in the Owner Hub uses one predictable interaction loop:

```
Click Section in Sidebar/Pills
  ├── [+ Add <Item>] ──► Opens clean modal ──► Save ──► Syncs to D1 ──► List updates immediately
  ├── [✏️ Edit]      ──► Opens same modal pre-filled ──► Save ──► Syncs to D1 ──► Row updates immediately
  └── [🗑️ Delete]    ──► Simple confirm dialog (Owner only) ──► Syncs to D1 ──► Row removed immediately
```

### Consistency Upgrades
- **No `Edit Mode` gate anywhere:** Opening `/admin` (or clicking a modal from the Hub) works immediately—zero `"Turn on Edit Mode first"` blocking toasts.
- **Direct buttons instead of `⋮` kebab menus:** Each row displays clear `Edit` and (for Owner) `Delete` buttons right beside the item—no 2-click dropdown popovers that clip on mobile.
- **No duplicate screens:** VIP Requests and Migration Receipts live **only** in `Inbox` (not duplicated inside `VIP Roster`).
- **Missing Edit modals filled in:** Gift Codes and Polls get clean `Edit` modals so every single content type supports the exact same **Add / Edit / Delete** triad.
- **Public pages stay clean:** Public pages show normal member UX (and normal Quick Search via top bar / `Ctrl+K`), without noisy dashed visual-edit borders or floating admin FABs. Admins/Owners manage everything calmly from the Hub (with a single `🛡️ Owner Hub` / `🛡️ Admin Hub` nav link).

---

## 3. What to Strip Out (Enterprise Bloat Removal List)

| Removed Feature / UI Element | Where It Currently Lives | Why Remove It |
|---|---|---|
| **Audit Logs Tab & UI** | `admin-panel.js` (`audit` tab, `loadServerAuditLogs`, `exportAuditJson`) | Overkill for a friends-only site; server can silently keep writing minimal D1 logs if desired, or stop cluttering UI |
| **Active Sessions & Kick All UI** | `admin-panel.js` (`openActiveSessionsModal`, `adminKickAllSessions`, `adminKickUserSessions`) | Unnecessary enterprise security dashboard for a friends group |
| **Cloud Snapshots Modal & UI** | `recovery.js` (`openSnapshotsModal`, `createSnapshot`, `restoreSnapshot`, `deleteSnapshot`) | Replaced by simple one-click `Export JSON` / `Import JSON` in **Backup & Reset** |
| **Recycle Bin Modal & UI** | `recovery.js` (`openRecycleBinModal`, `restoreTrashItem`, `adminEmptyTrash`, `pushTrash`) | Replaced by a clean Delete confirmation modal; eliminates `trashBin` KV bloat and drawer buttons |
| **Edit Mode Toggle & Inline Visual Click-to-Edit** | `admin-core.js` (`toggleEditMode`, `data-edit-text`, `data-edit-img`, `data-edit-emoji`, `requireEditMode`), `app.js` (`.edit-banner`, Undo/Redo buttons) | Biggest source of friction and accidental edits; all text/images/branding are edited cleanly inside **Site & Banner** / **Gallery & Wardens** / **Alliances** |
| **14-Button `⚡ QUICK ACTIONS` Strip** | `admin-panel.js` (top of Admin Board) | Clutters mobile & desktop; every action is already 1 click away in the Hub section sidebar |
| **Admin `⌘K` Command Palette & Mobile Admin FAB** | `recovery.js` (`openCommandPalette`), `app.js` (`.mob-admin-fab`, top-bar search hijack) | Hijacks normal Quick Search and duplicates navigation; both Owner and Admin get normal Quick Search back |
| **5-Tier Role Hierarchy & 10-Checkbox Permission Matrix** | `config/api-config.js`, `public/js/core/config.js`, `admin-panel.js` (`admins` tab presets, 10 permission chips, 9-item kebab menu, hierarchy cheat sheet) | Replaced by a single **Owner vs. Admin** split (and 1-click **Member ↔ Admin** toggle in Accounts) |
| **Duplicate VIP/Migrations Panels** | `admin-panel.js` (`vip` tab duplicating `inbox` tab) | VIP Requests & Migration Receipts live solely in **Inbox**; **VIP Roster** is strictly the player roster |

---

## 4. Simple 2-Tier Backend Mapping & Dual Enforcement

Every rule below is enforced **both** in the frontend Hub UI **and** in the backend Cloudflare Pages Functions API (`config/api-config.js`, `server/auth.js`, `server/routes/admin.js`, `server/routes/public.js`).

### 4.1 Role Normalization (Zero Breaking DB Migration)
| D1 `role_tier` / `is_owner` | Normalized Tier | Rank | Capabilities |
|---|---|---:|---|
| `is_owner = 1` or `role_tier = 'owner'` | `owner` | `100` | Full Add / Edit / Delete across all 16 sections + Site, Alliances, Wardens, Accounts, Maintenance, Backup/Reset |
| `role_tier IN ('admin', 'coadmin', 'moderator')` or `rank >= 40` | `admin` | `50` | Inbox (approve/reject/receipts) + Add / Edit on day-to-day content & VIP Roster. **No deletes, no Site/Alliances/Wardens/Accounts/Backup/Reset.** |
| `role_tier = 'member'` | `member` | `10` | Normal member features (submit to pending queue, update own VIP Roster dossier, change own password) |
| Unauthenticated | `guest` | `0` | Read-only public site + public VIP request & migration forms |

### 4.2 Backend Route & KV Key Access Matrix

| Owner Hub Section | Backend Route(s) | D1 Table / KV Key / R2 | Backend Auth Rule |
|---|---|---|---|
| **Inbox — Submissions** | `POST /api/admin/pending/:id/approve`<br>`DELETE /api/admin/pending/:id` | `site_kv`: `pendingQueue`, target content key, `memberSubHistory` | `isAdmin(sess)` (`owner` or `admin`) |
| **Inbox — VIP Requests** | `DELETE /api/admin/vip-requests/:id` | D1 `vip_requests` | `isAdmin(sess)` (`owner` or `admin`) |
| **Inbox — Migrations** | `PATCH /api/admin/submissions/:code` | D1 `submissions` | `isAdmin(sess)` (`owner` or `admin`) |
| **Day-to-Day Content**<br>*(News, Events, Gift Codes, Polls, Riddles, Omar TV, Board, Gallery Posters, Trivia, Courtroom, VIP Roster)* | `PUT /api/admin/kv/:key`<br>`POST /api/admin/upload` | `site_kv`: `newsArticles`, `newsMeta`, `events`, `giftCodes`, `polls`, `riddles`, `omarVideos`, `boardPosts`, `galleryExtra`, `triviaQuestions`, `courtCases`, `roster`<br>R2 `MEDIA` (uploads) | **Add / Edit:** `isAdmin(sess)`<br>**Delete (`hasArrayDeletions`):** `sess.isOwner` ONLY (`403` for Admin) |
| **Wardens** | `PUT /api/admin/kv/:key` | `site_kv`: `wardenEdits`, `customWardens`, `hiddenWardens` | `sess.isOwner` ONLY (`403` for Admin) |
| **Alliances** | `PUT /api/admin/kv/:key` | `site_kv`: `allianceEdits`, `customAlliances` | `sess.isOwner` ONLY (`403` for Admin) |
| **Site Branding, Banner, Visuals & Maintenance** | `PUT /api/admin/kv/:key` | `site_kv`: `siteConfig`, `announcement`, `liveText`, `liveImages`, `gameEmojis`, `maintenance` | `sess.isOwner` ONLY (`403` for Admin) |
| **Accounts** | `GET /api/admin/admins`<br>`POST /api/admin/admins`<br>`PATCH /api/admin/admins/:u`<br>`POST /api/admin/admins/:u/suspend`<br>`DELETE /api/admin/admins/:u` | D1 `admins`, `sessions` | `sess.isOwner` ONLY (`403` for Admin) |
| **Backup & Reset** | `POST /api/admin/restore-batch` (`import`)<br>`PUT /api/admin/kv/duckEaten`, `bodWhips`, `leaderboard`<br>`DELETE /api/admin/media/:key` | `site_kv` (batch / arcade counters)<br>R2 `MEDIA` (orphan cleanup) | `sess.isOwner` ONLY (`403` for Admin) |
| **State Sync** | `GET /api/state` | `site_kv`, `vip_requests`, `submissions` | Hydrates `pendingQueue`, `vipRequests`, `submissions` for `owner` & `admin`; never exposes `auditLog`, `snapshots`, or `trashBin` to non-owners (and stops needing them in UI) |
| **Legacy Enterprise Routes** | `GET /api/admin/audit-logs`, `/api/admin/snapshots*`, `/api/admin/sessions*`, `/api/admin/trash/*` | D1 `audit_logs`, `snapshots`, `sessions` | Locked to `sess.isOwner` ONLY (`403` for Admin); unlinked from UI |

---

## 5. Planned Files to Update (After Approval Only)

- **Backend & Config:** `config/api-config.js`, `server/auth.js`, `server/routes/admin.js`, `server/routes/auth.js`, `server/routes/public.js`
- **Frontend Core:** `public/js/core/config.js`, `public/js/core/store.js`, `public/js/core/api.js`
- **Frontend Admin & Shell:** `public/js/features/admin-panel.js`, `public/js/features/admin-core.js`, `public/js/features/recovery.js`, `public/js/app.js`, `public/js/features/pages.js`, `public/js/features/news.js`, `public/js/features/arcade.js`, `public/js/features/roster-community.js`
- **Styles & Cache Bump:** `public/css/app.css` (Owner Hub sidebar/pill layout & clean row action buttons), Build ID / `public/sw.js` cache bump
- **Verification:** `npm run check`, `npm run check:mobile`, `npm run check:e2e`, plus automated Owner vs. Admin role/API enforcement checks.
