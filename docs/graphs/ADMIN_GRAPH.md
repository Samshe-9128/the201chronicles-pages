# Cellblock 201 — Admin System Architecture & Permission Graph

> **Snapshot Date:** 2026-12-21 · **Build ID:** `2026.12.25.10`  
> **Purpose:** Complete audit of every frontend admin control, backend API route, database table, KV key, and role/permission check in the current codebase before simplifying into a clean **Owner vs. Admin** two-tier model.

---

## 1. File Map (Admin & Auth Surface)

| Layer | File | Responsibility |
|---|---|---|
| **Shared Config** | `config/api-config.js` | `ROLE_RANKS` (5 tiers), `ALL_PERMS` (10 booleans), `KEY_PERMS` (KV key → perm map), `SUBMISSION_KIND_TO_PERM`, `SUBMISSION_KIND_TO_KV_KEY` |
| **Frontend Config** | `public/js/core/config.js` | `PERM_LABELS` (10 toggles), `ROLE_META` (5 tiers), `DEL_KEY_PERM`, `BACKUP_SITE_KEYS` |
| **Backend Auth & RBAC** | `server/auth.js` | PBKDF2 hashing, cookie/session lookup (`getSession`), `can()`, `canEditKvKey()`, `canApproveItem()`, `sanitizeDelegatedPerms()` |
| **Backend Auth Routes** | `server/routes/auth.js` | `auth/login`, `auth/register`, `auth/logout`, `auth/check-username`, `auth/change-password` |
| **Backend Admin Routes** | `server/routes/admin.js` | Pending queue approve/reject, trash restore, restore-batch, snapshots, audit logs, KV writes, admin CRUD, suspend, sessions/kick, VIP requests, migration receipts, R2 upload/delete |
| **Backend Public Sync** | `server/routes/public.js` | `GET /api/state` (role-filtered hydration of `pendingQueue`, `trashBin`, `vipRequests`, `submissions`, `snapshots`, `auditLog`) |
| **Backend Validators** | `server/validators.js` | `validateAndNormalizeKvValue()`, `hasArrayDeletions()`, `sanitizeMemberPayload()` |
| **Database Schema** | `schema.sql` | 7 D1 tables: `site_kv`, `admins`, `sessions`, `vip_requests`, `submissions`, `snapshots`, `audit_logs` |
| **Frontend State/API** | `public/js/core/api.js`, `public/js/core/store.js` | `syncKV()`, `apiRestoreTrashItem()`, `apiRestoreBatch()`, `apiGetAuditLogs()`, `apiSetAdminSuspended()`, `apiGetActiveSessions()`, `apiKick*()`, `apiDeleteMedia()`, Undo/Redo stack |
| **Admin Core** | `public/js/features/admin-core.js` | `toggleEditMode()`, inline visual editors (`data-edit-text`, `data-edit-img`, `data-edit-emoji`), entity edit modals, RBAC helpers (`getAdminTier`, `getAdminRank`, `hasPerm`, `isSamAdmin`, `canManageTargetAdmin`, `requireEditMode`), `logAudit()` |
| **Admin Panel UI** | `public/js/features/admin-panel.js` | Full `/admin` board (Header bar, 4 KPI cards, 14-button Quick Actions strip, 7 tabs, Account Management, Server Audit Log, Export/Import JSON, Active Sessions modal, Change Password modal) |
| **Recovery & Utilities** | `public/js/features/recovery.js` | `renderKebabMenu()`, `confirmAdminDelete()`, Warden/Poster edit modals, Recycle Bin modal, Cloud Snapshots modal, `archivePastEvents()`, `⌘K` Command Palette (`openCommandPalette`), `canEditPage()`, `requireEditMode()` |
| **App Shell & Pages** | `public/js/app.js`, `pages.js`, `news.js`, `arcade.js`, `roster-community.js`, `launch-lock.js` | `isOwner()`, maintenance/announcement/edit-mode banners, mobile drawer admin actions, mobile Admin FAB, per-page `+ Add` buttons and `⋮` kebab menus, launch-lock admin bypass (`rank >= 40`) |

---

## 2. Current Role & Permission Model (Over-Engineered)

### 2.1 Five-Tier Hierarchy (`config/api-config.js`, `public/js/core/config.js`)
| Tier Key | Rank | Current Capabilities |
|---|---:|---|
| `owner` | `100` | Bypasses all `can()` / `hasPerm()` checks; exclusive access to Maintenance, Snapshots, Audit Logs, JSON Import, Kick All Sessions, Reset Passwords, Empty Recycle Bin |
| `coadmin` | `70` | Delegated admin; can be granted `manageAdmins` to create/edit/suspend/kick/delete `moderator` and `member` accounts, view Active Sessions, and hold any subset of the 10 permissions |
| `moderator` | `40` | Delegated admin; cannot hold `manageAdmins`, can hold any subset of the other 9 permissions |
| `member` | `10` | Registered community member; no admin panel access, can submit items to `pendingQueue`, view/update own VIP Roster dossier |
| `guest` | `0` | Unauthenticated visitor; read-only public pages + public VIP request & migration forms |

### 2.2 Ten Granular Permission Booleans (`ALL_PERMS` / `PERM_LABELS`)
1. `siteEditor` — Whole-site branding/hero copy, live text/images, gift codes, events, alliances, announcement banner
2. `manageAdmins` — View/create/edit/suspend/kick/delete lower-rank accounts + view Active Sessions
3. `vipRoster` — Edit VIP Roster, CSV import, approve/dismiss VIP requests
4. `migrations` — Update migration receipt statuses
5. `riddles` — Add/edit/delete riddles & approve riddle submissions
6. `games` — Edit game emojis/PNGs, trivia, courtroom cases, leaderboard, reset arcade scores
7. `omar` — Add/edit/delete Omar TV videos & YouTube RSS sync
8. `board` — Publish/edit/delete board posts, polls, news articles & news comments
9. `gallery` — Add/edit/remove wardens, gallery posters, swap warden/inline images
10. `canDelete` — Required in addition to section permission to delete items from arrays or show danger kebab items

---

## 3. Complete Admin UI Inventory

### 3.1 Admin Panel Top Header Bar (`admin-panel.js`)
| Control | Current Frontend Gate | Current Backend Route / Action |
|---|---|---|
| `Edit Mode: ON / OFF` | `isSamAdmin()` | Client toggle (`ui.editMode`) — **blocks all edits/approvals when OFF** |
| `Sessions` button | `hasPerm("manageAdmins")` | `GET /api/admin/sessions`, `POST /api/admin/sessions/kick/:u` |
| `Maintenance: ON / OFF` | `isOwner()` + Edit Mode | `PUT /api/admin/kv/maintenance` |
| `Kick All Sessions` | `isOwner()` + Edit Mode | `POST /api/admin/sessions/kick-all` |
| `Export JSON` | **Any admin (`isSamAdmin()`)** ⚠️ | Client-side full `BACKUP_SITE_KEYS` JSON export |
| `Import JSON` | `isOwner()` + Edit Mode | `POST /api/admin/restore-batch` (`reason: "import"`) |
| `Lock & Sign Out` | `isSamAdmin()` | `POST /api/auth/logout` |

### 3.2 Admin KPI Strip & 14-Button Quick Actions Bar (`admin-panel.js`)
- **4 KPI Cards:** Pending Queue count, VIP Requests count, Active Staff count, Total Content Items.
- **14 Quick Action Buttons** (duplicating tab actions & Command Palette):
  1. `⌘K Quick Jump` (any admin)
  2. `Recycle Bin` (any admin)
  3. `Snapshots` (Owner only)
  4. `+ News` (`board || siteEditor`)
  5. `+ Event` (`siteEditor`)
  6. `+ Gift Code` (`siteEditor`)
  7. `Banner` (`siteEditor`)
  8. `+ Poll` (`board || siteEditor`)
  9. `+ Warden` (`gallery`)
  10. `+ Poster` (`gallery`)
  11. `+ Riddle` (`riddles`)
  12. `+ Video` (`omar`)
  13. `+ VIP` (`vipRoster`)
  14. `Emojis` (`games || siteEditor`)
  15. `Sync D1` (Owner only)

### 3.3 Seven Admin Panel Tabs (`admin-panel.js`)
| # | Tab ID | Current Contents | Current Gate |
|---|---|---|---|
| 1 | `inbox` | Pending member submissions (`pendingQueue`), VIP Requests (`vip_requests`), Migration Receipts (`submissions`) | Visible to all admins (items filtered by `canApproveItem`, `vipRoster`, `migrations`) |
| 2 | `site` | Whole-site branding (`siteConfig`: title, hero, subtitle, footer), breaking `announcement` banner, alliance schedules (`allianceEdits`, `customAlliances`), events, gift codes | `hasPerm("siteEditor")` |
| 3 | `admins` | 5-tier hierarchy banner, permission cheat sheet, Add Account form (role dropdown + 5 presets + 10 checkboxes), Staff cards (10 inline toggleable permission chips + 9-item kebab menu), Registered Members grid (promote/demote/suspend/kick/delete) | `hasPerm("manageAdmins")` |
| 4 | `games` | Game emoji/PNG editor (`gameEmojis`), Trivia list, Courtroom list, `Reset Arcade Scores` (`duckEaten`, `bodWhips`, `rallyBest`) | `hasPerm("games")` |
| 5 | `vip` | VIP Requests list (again—duplicated from Inbox), VIP Roster list + CSV import, Migration Receipts (again—duplicated from Inbox) | `hasPerm("vipRoster") \|\| hasPerm("migrations")` |
| 6 | `content` | Chronicles News articles, Riddles, Omar TV videos, Board posts, Wardens editor/restore, Gallery posters | Any of `board`, `siteEditor`, `riddles`, `omar`, `gallery` |
| 7 | `audit` | Tamper-proof D1 `audit_logs` viewer (search, 8 category filters, actor chips, pagination, CSV/JSON export, per-entry Undo) | `isOwner()` |

### 3.4 Global & On-Page Admin Surfaces (Outside `/admin`)
- **Top Bar (`app.js`):** Search button switches to `openCommandPalette()` for admins instead of member `openQuickSearch()`.
- **Edit Mode Banner (`app.js`):** Sticky top banner with Undo/Redo buttons, Recycle Bin, and visual click-to-edit instructions.
- **Inline Visual Click-to-Edit (`admin-core.js:466–498`):** Global document click listener intercepts `[data-edit-text]`, `[data-edit-img]`, `[data-edit-emoji]` when `ui.editMode` is ON.
- **Mobile Drawer & FAB (`app.js`):** Mobile drawer shows `Edit Mode` toggle + `Recycle Bin` for any admin; floating `.mob-admin-fab` button opens `⌘K` Command Palette for any admin.
- **Per-Page Controls (`pages.js`, `news.js`, `arcade.js`, `roster-community.js`):** `+ Add` buttons and `⋮` kebab menus appear inline on public pages whenever `canEditPage(perm)` is true (`ui.editMode && hasPerm(perm)`).

---

## 4. End-to-End Frontend → Backend → DB → Auth Mapping

```
Frontend Action / UI Control
  └──► API Endpoint (server/routes/*.js)
         └──► Auth / RBAC Check (server/auth.js)
                └──► Storage (D1 Table / KV Key / R2)
```

| Feature / Action | Frontend Handler | Backend Route | Backend Auth Check | Storage Target |
|---|---|---|---|---|
| **Login / Logout / Register** | `roster-community.js`, `admin-panel.js` | `POST /api/auth/login`, `logout`, `register` | Public (rate-limited + D1 lockout + PBKDF2) | D1 `admins`, `sessions`, `audit_logs` |
| **Change Own Password** | `submitChangePassword()` | `POST /api/auth/change-password` | Authenticated non-Owner | D1 `admins`, `sessions` |
| **Hydrate State** | `refreshCloudStateNow()` | `GET /api/state` | Role-filtered (`isOwner`, `rank >= 40`, `can()`) | D1 `site_kv`, `vip_requests`, `submissions`, `snapshots`, `audit_logs` |
| **Approve / Reject Submission** | `approvePending()`, `rejectPending()` | `POST /api/admin/pending/:id/approve`, `DELETE /api/admin/pending/:id` | `canApproveItem(sess, item)` | D1 `site_kv` (`pendingQueue`, target key, `memberSubHistory`), `audit_logs` |
| **Edit Content / Config KV** | `syncKV(key)` | `PUT /api/admin/kv/:key` | `canEditKvKey(sess, key)` + `hasArrayDeletions` → `can(sess, "canDelete")` | D1 `site_kv` (`KEY_PERMS` whitelist), `audit_logs` |
| **Maintenance Mode** | `toggleMaintenanceMode()` | `PUT /api/admin/kv/maintenance` | `KEY_PERMS.maintenance = "__owner_only__"` | D1 `site_kv` (`maintenance`), `audit_logs` |
| **Recycle Bin Restore** | `restoreTrashItem()` | `POST /api/admin/trash/:id/restore` | `sess.rank >= 40` + `canEditKvKey(sess, targetKey)` | D1 `site_kv` (`trashBin` + target key), `audit_logs` |
| **Recycle Bin Empty / Remove** | `adminEmptyTrash()` | `PUT /api/admin/kv/trashBin` | `sess.isOwner` (when shrinking) | D1 `site_kv` (`trashBin`), `audit_logs` |
| **Undo/Redo & JSON Import** | `applyUndoRedo()`, `importAllSiteData()` | `POST /api/admin/restore-batch` | `import`/`snapshot`: `sess.isOwner`; `undo`: `rank >= 40` + per-key `canEditKvKey` | D1 `site_kv` (batch), `audit_logs` |
| **Cloud Snapshots** | `openSnapshotsModal()`, `createSnapshot()`, `restoreSnapshot()`, `deleteSnapshot()` | `GET/POST /api/admin/snapshots`, `POST .../restore`, `DELETE .../:id` | `sess.isOwner` | D1 `snapshots`, `site_kv`, `audit_logs` |
| **Server Audit Logs** | `loadServerAuditLogs()`, `exportAuditJson()` | `GET /api/admin/audit-logs` | `sess.isOwner` | D1 `audit_logs` |
| **Client Audit Append** | `logAudit()` | `POST /api/admin/audit` | `sess.rank >= 40` | D1 `audit_logs` |
| **List / Create / Edit / Delete Accounts** | `admin-panel.js` (`admins` tab) | `GET/POST/PATCH/DELETE /api/admin/admins` | `can(sess, "manageAdmins")` + `sess.rank > target.rank` (password reset: `sess.isOwner`) | D1 `admins`, `sessions`, `audit_logs` |
| **Suspend / Unsuspend Account** | `adminToggleSuspend()` | `POST /api/admin/admins/:u/suspend` | `can(sess, "manageAdmins")` + `sess.rank > target.rank` | D1 `admins`, `sessions`, `audit_logs` |
| **View / Kick Sessions** | `openActiveSessionsModal()`, `adminKickUserSessions()` | `GET /api/admin/sessions`, `POST /api/admin/sessions/kick/:u` | `can(sess, "manageAdmins")` + `sess.rank > target.rank` | D1 `sessions`, `audit_logs` |
| **Kick All Non-Owner Sessions** | `adminKickAllSessions()` | `POST /api/admin/sessions/kick-all` | `sess.isOwner` | D1 `sessions`, `audit_logs` |
| **Dismiss VIP Request** | `dismissVipRequest()` | `DELETE /api/admin/vip-requests/:id` | `can(sess, "vipRoster")` | D1 `vip_requests`, `audit_logs` |
| **Update Migration Receipt** | `updateSubmissionStatus()` | `PATCH /api/admin/submissions/:code` | `can(sess, "migrations")` | D1 `submissions`, `audit_logs` |
| **Upload / Cleanup R2 Media** | `uploadImageSmart()`, `apiDeleteMedia()` | `POST /api/admin/upload`, `DELETE /api/admin/media/:key` | `can(gallery \|\| siteEditor \|\| board \|\| games)` | Cloudflare R2 `MEDIA`, D1 `audit_logs` |

---

## 5. Audit Findings: Overly Complicated, Cluttered, or Risky Features

### 5.1 Over-Engineered Role & Permission Machinery
- **5 tiers + 10 boolean toggles + 5 presets + delegation sanitizer** (`ROLE_RANKS`, `ALL_PERMS`, `PERM_LABELS`, `sanitizeDelegatedPerms`, inline 10-chip toggles per staff card, 9-item kebab menus, hierarchy cheat sheet) create massive cognitive and maintenance overhead when the platform only needs **Owner** (full control) and **Admin** (safe day-to-day moderation & content).

### 5.2 High-Friction UX & Cluttered Admin Surfaces
- **Mandatory `Edit Mode` lock inside `/admin`:** Even after navigating to the Admin Board, admins are blocked from approving a pending submission, editing an article, or updating a receipt unless they remember to toggle `Edit Mode: ON`.
- **Triple-duplicated action surfaces:** The same "+ Add" actions appear in (1) the 14-button `⚡ QUICK ACTIONS` strip, (2) the 7 Admin tabs, (3) the `⌘K` Command Palette, and (4) inline page headers.
- **Duplicate data across tabs:** VIP Requests and Migration Receipts appear in **both** the `Inbox` tab and the `VIP` tab.
- **Noisy visual click-to-edit (`data-edit-text`, `data-edit-img`, `data-edit-emoji`):** Lets non-owner admins accidentally click and overwrite hero text, section titles, or site sprites across the public UI.
- **Admin top bar hijacks Quick Search:** Clicking Search or pressing `⌘K` as an admin opens the Admin Command Palette instead of letting admins use the normal member search unless they sign out.

### 5.3 Risky Capabilities Currently Exposed to Non-Owner Admins
1. **`Export JSON` has zero Owner check (`admin-panel.js:571`):** Any admin can export the entire `BACKUP_SITE_KEYS` site database dump.
2. **Account & Session Management delegatable to Co-Admins:** `manageAdmins` lets non-owners create/promote/suspend/kick/delete accounts and inspect active sessions.
3. **Whole-site branding & config (`siteConfig`, `allianceEdits`, `customAlliances`, `liveText`, `liveImages`):** Non-owners with `siteEditor` can rewrite site branding, alliance structures, and live site copy/assets.
4. **Destructive actions & Recycle Bin:** Non-owners can access Recycle Bin (`trashBin`), run `adminResetArcadeScores()` (wiping Ducky/BOD/Rally counters), delete VIP Roster players or Wardens, or trigger `archivePastEvents()` bulk wipes.
5. **Unbounded R2 media deletion (`DELETE /api/admin/media/:key`):** Currently allows any admin with upload perms to trigger R2 deletes.

---

## 6. Target Two-Tier Design (Summary Preview)

- **Owner (`owner`, rank `100`):** Full platform control from one clean, streamlined Owner Control Center — Site Settings & Branding, Maintenance Mode, Security & Sessions, Accounts (promote/demote between Member and Admin, suspend, reset password, kick, delete), Backups (Export/Import JSON & Cloud Snapshots), Recycle Bin, Audit Log, Inline Visual Edit Mode, and all destructive/reset actions.
- **Admin (`admin`, rank `50` — backward-compatible with existing `coadmin`/`moderator` rows):** Clean, zero-friction day-to-day operations only — Inbox approvals/rejections, News/Board/Polls/Events/Gift Codes/Riddles/Omar TV/Gallery/Trivia/Courtroom additions & edits, VIP Roster & Migration Receipt updates. No `Edit Mode` friction inside `/admin`, no site branding/config, no account/session management, no exports/imports/snapshots, no audit log, no destructive wipes.
- **Dual Enforcement:** Every restriction enforced identically in both frontend UI rendering/handlers **and** backend API routes (`server/auth.js`, `server/routes/admin.js`, `server/routes/public.js`).
