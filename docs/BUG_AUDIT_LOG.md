# Cellblock 201 — Bug Audit & Fix Log

**Latest Verified Build:** `2026.12.25.07` (`package.json` `2.2.0`)  
**Last Updated:** 2026-12-21  
**Scope:** Historical Pass 1–9 static/runtime bug audit (46 fixes), **Phase 1 Full Bug Audit & Stabilization (Rounds 1–12 — 119 confirmed bugs fixed)**, and **Christmas Launch & Audio/Performance Polish (`2026.12.25.01`–`2026.12.25.07`)** covering desktop-only icy Christmas theme, dual-mode first-visit preloader, blended BGM, lower-version auto-refresh, launch lock, and preloader-to-site audio handoff.  
**Verification Status (`2026.12.25.07`):** `npm run check` PASS (34 JS/CJS/MJS files + 29 locales / 299 keys each), `npm run check:mobile` PASS (300/300 across 5 phones, `0px` overflow), `npm run check:e2e` PASS (53/53 mobile + desktop click & function checks, 0 uncaught exceptions, 0 console errors).

---

## Pass 1 — Static, Asset & PWA Audit (3 Bugs Fixed)

### 1. Broken Hero Background Image Path (`404` on `/css/assets/hero-bg.jpg`)
- **Severity:** High (Visual)
- **File:** `public/css/app.css` (line 119)
- **Root Cause:** After splitting inline styles out of `public/index.html` into `public/css/app.css`, `url("./assets/hero-bg.jpg")` resolved relative to `/css/`, triggering a `404` for `/css/assets/hero-bg.jpg`.
- **Fix:** Updated path to `url("../assets/hero-bg.jpg")`.

### 2. Offline Service Worker `TypeError` & Missing Shell Caching
- **Severity:** Medium (PWA / Offline Reliability)
- **File:** `public/sw.js` (lines 16–24)
- **Root Cause:** The fetch handler called `fetch(req).catch(() => caches.match(req))` without ever writing responses to `SW_CACHE`. When offline, `caches.match(req)` resolved to `undefined`, causing `TypeError: Failed to convert value to 'Response'`.
- **Fix:** Cached successful same-origin static responses in `SW_CACHE` (excluding `/api/*` and `.mp3` audio) and added a `new Response("Offline", { status: 503 })` fallback when both network and cache miss.

### 3. Missing `no-cache` Header for `sw.js`
- **Severity:** Medium (Deployment / Caching)
- **File:** `public/_headers`
- **Root Cause:** `/sw.js` was not listed in `_headers`, risking Cloudflare edge/browser caching of an outdated Service Worker after a deploy.
- **Fix:** Added `/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` and `Pragma: no-cache`.

---

## Pass 2 — Deep Backend, D1 Sync, Security & Runtime Audit (7 Bugs Fixed)

### 4. VIP Approvals, Dismissals & Migration Receipt Updates Never Synced to D1
- **Severity:** Critical (Data Persistence)
- **File:** `public/js/admin.js` (`adminApproveVip`, `adminDismissVip`, `adminSetReceipt`)
- **Root Cause:** Although the Cloudflare Worker exposed `DELETE /api/admin/vip-requests/:id` and `PATCH /api/admin/submissions/:code`, the frontend admin functions only mutated local `state` and `localStorage`. Every 30-second D1 auto-refresh restored dismissed/approved VIP requests and reverted receipt statuses to `"Pending review"`.
- **Fix:** Wired `adminApproveVip` and `adminDismissVip` to call `DELETE /api/admin/vip-requests/:id`, wired `adminSetReceipt` to call `PATCH /api/admin/submissions/:code`, and added `logAudit(...)` entries for all three actions.

### 5. Admin Inbox Did Not Auto-Refresh on New VIP or Migration Requests
- **Severity:** High (Live Sync)
- **File:** `functions/api/[[path]].js` (`GET /api/health`)
- **Root Cause:** `kvStamp` only queried `site_kv`, ignoring new rows in `vip_requests` and `submissions`. Online admins did not receive live Inbox refreshes until an unrelated KV key changed.
- **Fix:** Extended `kvStamp` to include row counts and latest IDs/timestamps from `vip_requests` and `submissions`.

### 6. Admin Sign-Out Left D1 Session Tokens Valid for 7 Days
- **Severity:** High (Security)
- **Files:** `functions/api/[[path]].js`, `public/js/admin.js` (`adminSignOut`)
- **Root Cause:** Signing out only cleared `localStorage` (`cb201_token`) on the client; the Bearer token remained active in the D1 `sessions` table until its 7-day expiry.
- **Fix:** Added `POST /api/auth/logout` in the Worker (`DELETE FROM sessions WHERE token = ?`) and called it inside `adminSignOut()` before clearing `_authToken`.

### 7. Full Site JSON Backup & Restore Skipped 9 Sections
- **Severity:** High (Disaster Recovery / Data Loss Risk)
- **File:** `public/js/admin.js` (`exportAllSiteData`, `importAllSiteData`)
- **Root Cause:** Export and import hardcoded an older 13-key list, omitting `newsArticles`, `newsMeta`, `polls`, `events`, `customAlliances`, `customWardens`, `hiddenWardens`, `liveText`, and `liveImages`.
- **Fix:** Unified export and import on a single 22-key `BACKUP_SITE_KEYS` constant covering every site KV section.

### 8. D1 Auto-Refresh Reset Logged-In User's Alliance to `"HAV"`
- **Severity:** Medium (State Bug)
- **File:** `public/js/app.js` (`applyFreshCloudState`)
- **Root Cause:** Every 30-second sync rebuilt `state.vipUser` with hardcoded `alliance: "HAV"`, overwriting `ROF`, `SoA`, or `NBD` for signed-in users.
- **Fix:** Preserved `(state.vipUser && state.vipUser.alliance) || "HAV"`.

### 9. Blank Username Login Allowed & Unguarded JSON Parsing in Worker API
- **Severity:** Medium (Input Validation / Error Handling)
- **File:** `functions/api/[[path]].js` (`POST /api/auth/login`, `readJson`)
- **Root Cause:** `POST /api/auth/login` accepted an empty `username` and created a live session row, and unguarded `await request.json()` threw unhandled `500` errors on malformed payloads.
- **Fix:** Added a safe `readJson(request)` helper returning `400 Invalid JSON`, and rejected blank usernames with `400 Username is required`.

### 10. Ambient Particle Canvas Drained Battery in Background Tabs
- **Severity:** Low (Mobile Performance)
- **File:** `public/js/app.js` (`initAmbientCanvas`)
- **Root Cause:** `requestAnimationFrame(draw)` continued rendering particles even when `document.hidden` was true or when the user enabled `prefers-reduced-motion: reduce`.
- **Fix:** Skipped particle rendering when `document.hidden` is true and disabled the loop when `prefers-reduced-motion: reduce` is active.

---

## Pass 3 — Cross-File Sync, Admin Audit Coverage & Edge-Case Audit (6 Bugs Fixed)

### 11. Delegated Admins List Never Synced Across Devices (`GET /api/admin/admins` Unused)
- **Severity:** Critical (Cross-Device Admin Sync)
- **File:** `public/js/app.js` (`syncAdminsFromCloud`, `applyFreshCloudState`)
- **Root Cause:** `/api/state` did not include the `admins` table and the frontend never called `GET /api/admin/admins`, so Co-Admins or Moderators created on one device did not appear on other devices.
- **Fix:** Added `syncAdminsFromCloud()` and triggered it inside `applyFreshCloudState()` whenever the active session has `isOwner` or `manageAdmins`.

### 12. Recycle Bin Key Typo in Safe D1 News Merge
- **Severity:** High (Data Integrity)
- **File:** `public/js/app.js` (`applyFreshCloudState`)
- **Root Cause:** `pushTrash()` stores the section name under `t.key`, while the safe news merge checked `t.bucket === "newsArticles"`. Intentionally deleted built-in news stories could be resurrected on D1 refresh.
- **Fix:** Checked `(t.key === "newsArticles" || t.bucket === "newsArticles")`.

### 13. CSV VIP Roster Import Never Synced to D1 or Logged
- **Severity:** High (Data Persistence & Audit)
- **File:** `public/js/arcade.js` (`importRosterCSV`)
- **Root Cause:** `importRosterCSV()` saved imported players only to `localStorage` without calling `syncKV("roster")` or `logAudit(...)`, causing D1 auto-refresh to wipe imported rows.
- **Fix:** Added `logAudit(...)` and `syncKV("roster")`.

### 14. Board Posts Hardcoded Date `"18 Dec 2026"` & Skipped Audit Log
- **Severity:** Medium (Data Accuracy)
- **File:** `public/js/arcade.js` (`addBoardPost`)
- **Root Cause:** Every new Board post was stamped with the hardcoded string `"18 Dec 2026"` instead of the current date and did not log direct admin posts.
- **Fix:** Replaced with live formatted date (`en-GB`) and added `logAudit(...)` for direct admin posts.

### 15. Undo & Cloud Snapshot Restore Called `syncKV()` on Non-KV Tables
- **Severity:** Medium (Runtime Sync Error)
- **File:** `public/js/data.js` (`_applyUndoSnap`, `restoreCloudSnapshot`)
- **Root Cause:** `UNDO_KEYS` includes `vipRequests`, `submissions`, and `pendingQueue`, which live in dedicated SQL tables / approval routes rather than `PUT /api/admin/kv/:key`. Undoing or restoring snapshots triggered `400 Unknown config key` sync error toasts.
- **Fix:** Filtered out `vipRequests`, `submissions`, and `pendingQueue` before calling `syncKV(k)` during Undo and Snapshot restore.

### 16. 17 Admin Edit/Reset Actions Missing Audit Log Entries
- **Severity:** Medium (Admin Accountability)
- **Files:** `public/js/admin.js`, `public/js/data.js`
- **Root Cause:** Visual edits (`saveInlineText`, `resetInlineText`, `saveInlineImage`, `resetInlineImage`), game visuals (`saveGameEmojis`, `resetGameEmojis`), section item editors (`saveEditRiddle`, `saveEditTrivia`, `saveEditCourt`, `saveEditBoard`, `saveEditVideo`, `saveEditRoster`), `adminResetArcadeScores`, `adminSaveSiteConfig`, `adminSaveAlliance`, `adminAddPoster`, and `deleteCloudSnapshot` did not call `logAudit(...)`. Several also called bare `syncKV(...)` without a `typeof` guard.
- **Fix:** Added structured `logAudit(...)` calls and guarded `syncKV(...)` across all 17 functions.

---

## Pass 4 — Final Hardening & Dead-Code Cleanup (3 Items Fixed)

### 17. Remaining 10 Unguarded `request.json()` Calls in Worker API
- **Severity:** Medium (API Resilience)
- **File:** `functions/api/[[path]].js`
- **Root Cause:** Ten POST/PUT/PATCH endpoints still called raw `await request.json()`, throwing unhandled `500` errors on malformed JSON payloads.
- **Fix:** Switched every endpoint to `readJson(request)` with clean `400 Invalid JSON` responses.

### 18. Local Preview `404` Noise on News Reactions & Notes
- **Severity:** Low (Local Preview Polish)
- **File:** `public/js/news.js` (`reactNews`, `submitNewsNote`)
- **Root Cause:** Both functions called `fetch("/api/public/news-interact")` even when `_apiLive` was `false` (local preview mode), logging failed network requests.
- **Fix:** Guarded both calls with `if (typeof _apiLive === "undefined" || !_apiLive) return;`.

### 19. Dead Unused Helpers Removed (`nextRiddle`, `exportRiddles`)
- **Severity:** Low (Code Hygiene)
- **File:** `public/js/arcade.js`
- **Fix:** Removed both unreferenced legacy functions (`UNUSED_FN: 0`).

---

## Pass 5 — Undo & Audit Log End-to-End Verification (3 Bugs Fixed)

### 20. Deleted Reader Notes (`newsMeta`) Could Not Be Undone
- **Severity:** Medium (Undo Coverage)
- **File:** `public/js/data.js` (`UNDO_KEYS`, `UNDO_KEY_PERM`)
- **Root Cause:** `newsMeta` was missing from `UNDO_KEYS` and `UNDO_KEY_PERM`, so accidentally deleting a reader note via `deleteNewsNote()` could not be reverted by `Ctrl+Z` or Audit Log Undo.
- **Fix:** Added `"newsMeta"` to `UNDO_KEYS` and `newsMeta: ["board", "siteEditor"]` to `UNDO_KEY_PERM`.

### 21. 5 Admin Actions Called `saveState()` Before `logAudit()`, Breaking Audit Log Undo Buttons
- **Severity:** High (Audit Log Undo Wiring)
- **Files:** `public/js/app.js` (`submitNewPoll`, `toggleMaintenanceMode`, `confirmMaintenanceMode`), `public/js/news.js` (`deleteNewsNote`, `setFeaturedNews`)
- **Root Cause:** `saveState()` attaches the undo snapshot `undoId` to `_pendingAuditEntry` set by `logAudit()`. Calling `saveState()` before `logAudit()` left `undoId` unset on those 5 Audit Log rows and gave the undo stack a generic `"Admin change"` label.
- **Fix:** Reordered all 5 functions so `logAudit()` always runs immediately before `saveState()` (`ORDER_BUGS: 0`).

### 22. `approveAllVisiblePending()` Called Undefined `approvePending(i)` (`ReferenceError`)
- **Severity:** High (Admin Inbox Bulk Action)
- **File:** `public/js/app.js` (`approveAllVisiblePending`)
- **Root Cause:** Line 67 called `approvePending(i)`, whereas the actual function in `admin.js` is named `adminApprovePending(idx)`.
- **Fix:** Updated to `adminApprovePending(i)`.

---

## Pass 6 — Security, Poll Sync, Pending-Approval Race & Escaping Audit (9 Bugs Fixed)

### 23. Owner Session Kick Bypass in `POST /api/admin/sessions/kick/:target`
- **Severity:** Critical (Security / Hierarchy Bypass)
- **File:** `functions/api/[[path]].js`
- **Root Cause:** The kick endpoint only checked rank against the D1 `admins` table. Because the Owner (`env.OWNER_USERNAME`, default `sam9128`) authenticates via Cloudflare Secrets and has no row in `admins`, `existing` was `null`, allowing a Co-Admin with `manageAdmins` to kick the Owner's active session.
- **Fix:** Explicitly blocked kicking `env.OWNER_USERNAME || "sam9128"` with `403 Forbidden`.

### 24. Duplicate Insert Race on Pending Submission Approval
- **Severity:** High (Data Integrity)
- **Files:** `public/js/app.js` (`syncPendingDecision`), `functions/api/[[path]].js` (`POST /api/admin/pending/:id/approve`)
- **Root Cause:** `adminApprovePending()` pushed the approved item into `state[targetKey]` and synced via `syncKV(targetKey)`, while `POST /api/admin/pending/:id/approve` also appended `item.payload` to `site_kv[targetKey]` a second time.
- **Fix:** Passed `{ skipKvAppend: true }` from `syncPendingDecision(id, "approve")` and honored it on the server so D1 pops `pendingQueue` without duplicating the published item.

### 25. Public & Member Poll Votes Never Persisted to Cloudflare D1
- **Severity:** High (Live Sync)
- **Files:** `public/js/app.js` (`votePoll`), `functions/api/[[path]].js` (`POST /api/public/poll-vote`)
- **Root Cause:** `votePoll()` called `syncKV("polls")` (`PUT /api/admin/kv/polls`), which rejects non-admin voters (`401`/`403`). Regular players' votes stayed local-only and were overwritten on the next 30-second cloud refresh.
- **Fix:** Added public endpoint `POST /api/public/poll-vote` to update D1 `site_kv.polls` safely and wired `votePoll()` to call it when `_apiLive` is true.

### 26. 16 Broken Inline JS String Escapes (`esc(...).replace(/'/g, "\\'")`) Causing Click `SyntaxError`
- **Severity:** High (UI Crash on Apostrophes)
- **Files:** `public/js/data.js` (`escJs`), `public/js/pages.js` (8), `public/js/admin.js` (5), `public/js/news.js` (2), `public/js/quiz.js` (1)
- **Root Cause:** `esc()` converts `'` to `&#39;`, so chaining `.replace(/'/g, "\\'")` matched nothing. When the browser decoded `&#39;` inside `onclick="..."`, any apostrophe in a YouTube title, riddle hint/answer, story headline, player/event/warden/poster/admin name, or quiz share text caused a JavaScript `SyntaxError`.
- **Fix:** Added `escJs(s)` in `data.js` (escapes `\`, `'`, and newlines before HTML-escaping) and replaced all 16 broken inline attribute escapes.

### 27. `POST /api/admin/admins` Missing Validation, Owner Collision & Case-Insensitive Duplicate Check
- **Severity:** Medium (Backend Integrity)
- **File:** `functions/api/[[path]].js`
- **Fix:** Validated non-empty username/password, blocked collisions with `OWNER_USERNAME`, and checked `LOWER(username) = LOWER(?)` returning `409 Conflict` instead of raw SQLite `500` errors or case-variant duplicates.

### 28. `POST /api/admin/upload` Missing Image MIME & Size Validation
- **Severity:** Medium (Security)
- **File:** `functions/api/[[path]].js`
- **Fix:** Restricted R2 uploads to `image/jpeg`, `image/png`, `image/webp`, and `image/gif` up to `5 MB`, and added `X-Content-Type-Options: nosniff` on `/api/media/*` responses.

### 29. Worker Input Hardening & Expired Session Pruning
- **Severity:** Medium (Backend Robustness)
- **File:** `functions/api/[[path]].js`
- **Fix:** Rejected missing `body.value` in `PUT /api/admin/kv/:key`, validated positive integer `id` in `DELETE /api/admin/vip-requests/:id`, added `decodeURIComponent` on receipt code routes, and opportunistically pruned expired rows (`DELETE FROM sessions WHERE expires_at < ?`) on login.

### 30. PWA Manifest Icon Dimension Mismatch
- **Severity:** Low (PWA / Lighthouse)
- **File:** `public/manifest.json`
- **Fix:** Updated `hav-mascot.jpg` declared size from `512x512` to its actual `420x420` dimensions.

### 31. `exportAuditCsv()` Object URL Not Revoked
- **Severity:** Low (Memory Hygiene)
- **File:** `public/js/app.js`
- **Fix:** Added `setTimeout(() => URL.revokeObjectURL(url), 1500)` after triggering CSV download.

---

## Pass 7 — Deep Database, Live Sync & Auto-Refresh Audit (7 Bugs Fixed)

### 32. Kicked or Expired Admin Sessions Stayed Logged In Locally on Cloud Refresh
- **Severity:** Critical (Session Sync / Security)
- **File:** `public/js/app.js` (`applyFreshCloudState`)
- **Root Cause:** `GET /api/state` returns HTTP `200` with `session: null` when a token has been kicked or expired. Because `applyFreshCloudState()` only handled `if (st.session)` with no `else if (_authToken)` branch, kicked admins stayed signed in locally until a write failed with `401`.
- **Fix:** Added an `else if (_authToken)` branch that immediately clears `_authToken`, `cb201_token`, `state.vipUser`, and local undo stacks, and notifies the user that their session ended.

### 33. `GET /api/health` `kvStamp` Missed Receipt Status Updates, Admin Table Edits & Same-Second Writes
- **Severity:** High (Live Auto-Refresh Sync)
- **File:** `functions/api/[[path]].js` (`GET /api/health`)
- **Root Cause:** `submissions` only tracked `COUNT(*)` and `MAX(created_at)` (missing `PATCH` status updates), `admins` was omitted completely, and `site_kv` relied on 1-second `CURRENT_TIMESTAMP` granularity (missing same-second updates).
- **Fix:** Expanded `kvStamp` to include `site_kv` payload size sum (`SUM(LENGTH(value_json))`), `submissions` pending/approved counts, and `admins` count + permissions/rank signature.

### 34. `lookupReceipt()` Showed Stale `"Pending review"` Forever After Admin Approval
- **Severity:** High (Database Read Sync)
- **File:** `public/js/arcade.js` (`lookupReceipt`)
- **Root Cause:** `submitMigration()` cached `{ status: "Pending review" }` in `localStorage`, and `lookupReceipt()` only queried D1 (`fetchPublicReceipt`) when `state.submissions[code]` was missing — so the submitting player never saw their updated `"Approved"` / `"Declined"` status from D1.
- **Fix:** When `_apiLive` is true, `lookupReceipt()` now fetches live status from D1 first, refreshes `state.submissions[code]`, and falls back to `localStorage` only when offline.

### 35. Member Pending Submission ID Mismatch + Hardcoded `"18 Dec 2026"` Dates
- **Severity:** High (D1 Queue Sync)
- **Files:** `public/js/app.js` (`syncMemberSubmit`), `public/js/admin.js` (`queuePendingSubmission`), `public/js/arcade.js` (`addRiddle`)
- **Root Cause:** Client-side `pendingQueue` items generated random `pq-...` IDs that didn't match the ID created by `POST /api/member/submit` in D1, so approving/rejecting before a refresh sent a mismatched ID (`404`) and left the item stuck in D1. Both places also hardcoded `"18 Dec 2026"`, and admin riddle publishing skipped `logAudit()`.
- **Fix:** `syncMemberSubmit()` now writes the D1-returned `res.item.id` back onto `qItem` and `mySub` (and surfaces errors), replaced both hardcoded dates with live dates, and added `logAudit()` before `saveState()` on admin riddle publish.

### 36. New VIP Requests Had No Local D1 `id`, Preventing Pre-Refresh Deletion from D1
- **Severity:** High (D1 Delete Sync)
- **Files:** `functions/api/[[path]].js` (`POST /api/public/vip-request`), `public/js/app.js` (`syncPublicVipRequest`)
- **Root Cause:** `POST /api/public/vip-request` didn't return `last_row_id`, so `req.id` stayed `undefined` locally; approving or dismissing before a refresh skipped `DELETE /api/admin/vip-requests/:id` and the request reappeared on the next sync.
- **Fix:** Returned `id: res.meta.last_row_id` from D1 and stored it on `req.id` in `syncPublicVipRequest()`.

### 37. `adminUndoFromLog()` `✓ Undone` Badge Never Synced to D1 `auditLog`
- **Severity:** Medium (Audit Log Sync)
- **File:** `public/js/data.js` (`adminUndoFromLog`)
- **Fix:** Added `syncKV("auditLog")` after setting `logRow.undone = true` so the undone state persists across devices.

### 38. `syncAdminAPI()` Silently Swallowed D1 Errors
- **Severity:** Medium (Admin Sync Drift)
- **File:** `public/js/app.js` (`syncAdminAPI`)
- **Fix:** On non-OK responses (e.g. `409 Conflict` / `403 Forbidden`), shows a warning toast and calls `syncAdminsFromCloud()` so local `state.admins` never drifts from D1.

---

## Pass 8 — CSS Theme Vars, Worker Resilience & Input Validation Audit (4 Bugs Fixed)

### 39. 3 Undefined CSS Variables (`--bg-1`, `--accent`, `--mint`)
- **Severity:** Medium (Visual / UI Theme)
- **File:** `public/css/app.css` (`:root`)
- **Root Cause:** Admin Board and Audit Log UI referenced `var(--bg-1)`, `var(--accent)`, and `var(--mint)` (e.g., `✓ Undone` badge and Saved Passcode panel), but none of those 3 tokens were defined in `:root`, falling back to transparent/default browser styling.
- **Fix:** Defined `--bg-1: #0c0f16`, `--accent: #34d399`, and `--mint: #34d399` in `:root`.

### 40. Hardcoded `"18 Dec 2026"` Date on Arcade Leaderboard Scores
- **Severity:** Low (Data Accuracy)
- **File:** `public/js/admin.js` (`recordArcadeScore`)
- **Fix:** Replaced hardcoded `"18 Dec 2026"` with live formatted date (`new Date().toLocaleDateString("en-GB", ...)`).

### 41. Unguarded `JSON.parse()` Calls Across Worker API Routes
- **Severity:** Medium (Backend Resilience)
- **File:** `functions/api/[[path]].js`
- **Root Cause:** 10 `JSON.parse()` calls in auth, session lookup, leaderboard, news interactions, polls, pending queue, and admin listing had no `try/catch`, so a single malformed D1 JSON row could crash the route with HTTP `500`.
- **Fix:** Added `safeJsonParse(str, fallback)` and replaced all unguarded `JSON.parse()` calls.

### 42. Missing Public Submission Validation & YouTube RSS Error Handling
- **Severity:** Medium (Backend Hygiene / Spam Guard)
- **File:** `functions/api/[[path]].js` (`GET /api/omar-videos`, `POST /api/public/vip-request`, `POST /api/public/submissions`)
- **Fix:** Required non-empty `name` and capped field lengths on VIP requests and migration submissions; checked `ytRes.ok` before parsing YouTube RSS XML and decoded `&#x27;`, `&lt;`, and `&gt;` entities.

---

## Pass 9 — Full-Repo Edge Cases, Courtroom D1 Sync & Config Merge Audit (4 Bugs Fixed)

### 43. Courtroom Jury Votes Never Persisted to Cloudflare D1
- **Severity:** High (Live Sync)
- **Files:** `public/js/arcade.js` (`window._voteCourt`), `functions/api/[[path]].js` (`POST /api/public/court-vote`)
- **Root Cause:** `window._voteCourt` only incremented `state.courtCases[i]` in `localStorage` without syncing to D1, so every player's Guilty / Not Guilty vote was overwritten on the next 30-second cloud refresh.
- **Fix:** Added `POST /api/public/court-vote` in the Worker API to persist jury votes to D1 `site_kv.courtCases` and wired `window._voteCourt` to call it (with bounds safety).

### 44. Empty Riddles Array Crash Guard in `checkRiddle()`
- **Severity:** Medium (Runtime Safety)
- **File:** `public/js/arcade.js` (`checkRiddle`)
- **Root Cause:** `state.riddles[ui.riddleIdx % state.riddles.length]` evaluated `0 % 0` (`NaN`) if an admin deleted all riddles.
- **Fix:** Added fallback to `DEFAULT_STATE.riddles` and null guard before checking `r.answer`.

### 45. Cloud Refresh Could Clobber Nested `siteConfig` Defaults or Locked `omarChannel`
- **Severity:** Medium (Cloud Sync Merge)
- **File:** `public/js/app.js` (`applyFreshCloudState`)
- **Root Cause:** `Object.assign(state, st.state)` replaced `state.siteConfig` wholesale with older D1 payloads instead of merging over `DEFAULT_STATE.siteConfig` and enforcing `LOCKED_OMAR_CHANNEL_URL` like `loadState()` does.
- **Fix:** Re-merged `state.siteConfig` with `DEFAULT_STATE.siteConfig` and `LOCKED_OMAR_CHANNEL_URL` immediately after `Object.assign(state, st.state)`.

### 46. Remaining `esc()` → `escJs()` Inline Click Handlers
- **Severity:** Low (Escaping Consistency)
- **Files:** `public/js/data.js`, `public/js/pages.js`
- **Fix:** Switched remaining single-quoted inline handlers for warden image URLs and gift codes to `escJs(...)`.

---

## Post-Audit Milestones & Fixes (`2026.12.19.18` → `2026.12.20.38`)
- **`2026.12.19.18` – `2026.12.19.24` (30-Language i18n & Auto-Translate):** Wired full UI to `t(...)` (299 keys across `I18N_EN` and 29 lazy-loaded `public/locales/*.json` files verified by `scripts/check-locales.cjs`), added RTL support (`ar`, `ur`, `fa`), and added display-only batched dynamic content auto-translation with per-post **Show Original** toggle and `.notranslate` guards.
- **`2026.12.19.25` – `2026.12.19.26` (Security Hardening, Owner Powers & Audit Logs):** Removed hardcoded Owner credentials from `public/js/data.js`, eliminated plaintext `pass_recovery` writes/reads, upgraded password hashing to Web Crypto PBKDF2 (`>= 100,000` iterations), enforced server-side `canDelete`, Owner-only `trashBin`, and R2 `posters/` prefix lock, added self-service password change, account suspend/unsuspend, live session kick, atomic Undo/Redo & dedicated D1 `snapshots` table (8 snapshots / 2 MB max), and tamper-proof `audit_logs` table (5,000-row cap, CSV/JSON export).
- **`2026.12.19.27` – `2026.12.19.28` (Mobile-First Polish & Native-App Mobile UI):** Added 5-tab frosted-glass bottom dock, `44px+` touch targets, Hub Spotlight Story Ring + Bento Live Command Card + 1-tap Gift Strip, Sticky Segmented Tabs on Alliances & Gallery, 2-col App-Store Arcade shelf, Magazine Newsroom + 3px reading-progress bar + auto-hide action pill, Native Bottom Sheets, and `scripts/check-mobile-ui.mjs` (300/300 checks across 5 phones).
- **`2026.12.19.29` (Drawer Scroll, Cross-Tab Isolation & Full E2E Click Verification):** Fixed `.topbar` `backdrop-filter` stacking-context trap blocking mobile drawer scroll on short phones, enforced `flex-wrap: nowrap` + horizontal auto-scroll across all 5 pill/tab strips, added centralized `cleanupBeforeRouteChange()` to prevent overlay/modal/kebab cross-tab bleed, fixed `ReferenceError: extractYouTubeId is not defined` on the Hub Omar TV Spotlight bubble (`public/js/pages.js`), added `scripts/check-e2e-clicks.mjs` (`npm run check:e2e`, 53/53 PASS), and cleaned up `.gitignore` + all repository docs (`squeak-poster.png` already removed; `Microsoft/` added to `.gitignore`).
- **`2026.12.20.30` – `2026.12.20.38` (VIP Combat Dossier Auto-CSV, Royal Winter Wonderland Christmas Day Theme & Mobile Tap-Target Polish):** Built the 3-step VIP Combat Dossier Form (`ROSTER_FC_LEVELS`, 38 S1–S8 + KOF XV `ROSTER_SSR_HEROES`, per-troop `Below FC 8`/`FC 8`/`FC 9`/`FC 10` + independent `T11` unlock, clickable Player Dossier modal, header-aware CSV Import/Export/Template) with zero-approval changed-fields-only auto-upsert (`POST /api/public/roster-upsert`, `401` locked to signed-in members); added the single signature Royal Winter Wonderland 3D Christmas Day theme (`public/js/christmas.js`: 6-point crystal snow, moonlit aurora, Santa sleigh, interactive 3D Glass Snow Globe + fireworks, live countdown, phone desktop-view banner) locked to Dec 25 (`XMAS_SCHEDULE_MODE = "christmas_day_only"`) with automatic midnight activation & `cleanupChristmasArtifacts()` auto-delete after Dec 25; added `Cache-Control: no-store` to `scripts/preview-server.cjs`; and fixed mobile `.news-note-link` (`17–21px` → `36px` pill), VIP form `40px` tap targets, and horizontal swipe-fade cues on `.board-channels` & `.news-pills` (`npm run check`, `npm run check:mobile` 300/300, `npm run check:e2e` 53/53 PASS).

---

## Phase 1 Full Bug Audit & Stabilization (`2026.12.20.38` — 119 Bugs Fixed Across Rounds 1–12)

### Rounds 1–4 — Core Stabilization (40 Bugs Fixed)
- **Backend API & D1 Persistence (`functions/api/[[path]].js`):** Fixed auth/session edge cases, input bounds, KV permission checks, rate limiting, and public interaction persistence across news reactions/notes, polls, courtroom votes, VIP requests, migration receipts, and roster upserts.
- **State, Undo/Redo & Cloud Sync (`public/js/store.js`, `public/js/api.js`, `public/js/data.js`, `public/js/app.js`):** Eliminated spurious undo snapshots on silent/public mutations via `mutateSilent()`, guarded cloud refresh merges, fixed 401 session teardown, and hardened route cleanup.
- **UI, Timers, Arcade, News, Quiz & Christmas (`public/js/ui.js`, `public/js/pages.js`, `public/js/arcade.js`, `public/js/news.js`, `public/js/quiz.js`, `public/js/christmas.js`, `public/js/admin.js`, `public/js/utils.js`):** Fixed timer/RAF leaks on modal close & route transitions, escaping gaps (`esc`/`escJs`), quiz/riddle edge cases, and Christmas Dec 25 schedule lock & post-Dec-25 cleanup.

### Round 5 + Closing Sweep — Security, Race Conditions & Input Hygiene (14 Bugs Fixed)
- **`functions/api/[[path]].js`:** Hardened `sanitizeImageSrc()` to allow only `https://`, `http://`, safe relative `./` or `/` (no `//`), and base64 raster `data:image/(png|jpeg|jpg|webp|gif)` (`<= 220 KB`, blocking `javascript:` and SVG); normalized `poll.votes` to exact `poll.opts.length` in `POST /api/public/poll-vote` to prevent sparse `null` holes; wrapped `request.formData()` in `try/catch` in `POST /api/admin/upload` to return `400` instead of `500`.
- **`public/js/ui.js`:** Cleared `window._wkT` and `window._memT` inside `openModal()` to prevent timer leaks when replacing an open game modal.
- **`public/js/admin.js`:** Added client-side username regex (`/^[A-Za-z0-9._-]{3,30}$/`) and password length (`8–80`) validation in `adminCreateAccount()` and `adminResetAdminPass()`; added `_auditLoadSeq` sequence guard to `loadServerAuditLogs()`; added `#active-sessions-loading` guard to `openActiveSessionsModal()`; escaped `a.color` in Site tab; guarded whitespace-only event names in `saveEventModal()`; switched `recordArcadeScore()` to `mutateSilent()`.
- **`public/js/data.js`:** Added `skipSync` flag to `pushTrash()` so `archivePastEvents()` batches a single `syncKV("trashBin")` call instead of N racing PUTs; guarded Owner's Empty Recycle Bin button with `requireEditMode()`.
- **`public/js/news.js`:** Fixed `"undefined"` false match in news search filter via `[a.title, a.excerpt, a.body, a.tag, a.author].filter(Boolean).join(" ")`.
- **`public/js/arcade.js`, `public/js/app.js`, `public/js/utils.js`:** Switched Rally Sync `state.rallyBest`, `submitMigration()`, Ducky/BOD toggles, and `toggleSiteSound()` to `mutateSilent()`; guarded whitespace-only migration name and `state.submissions`; normalized Sam poster title (`&amp;` → `&`); escaped `title` with `esc(title)` in `openFeaturedPosterModal()`.

### Round 6 — Deep Validation, Client Protocol Parity & Metadata Audit (14 Bugs Fixed)
- **Client Image Protocol Parity (`public/js/utils.js`, `public/js/admin.js`, `public/js/data.js`, `public/js/arcade.js`):** Added shared `isSafeImageUrl()` in `utils.js` (matching backend `sanitizeImageSrc()`, blocking `javascript:` and `data:image/svg+xml`) and enforced it in `isImgToken()`, `saveInlineImage()`, `saveEditGalleryPoster()`, and `submitMemberPoster()`.
- **FileReader / Image Error Handling (`public/js/admin.js`):** Added `rd.onerror` and `img.onerror` toast feedback to `compressTileImage()` so corrupt or unsupported tile uploads never fail silently.
- **Submission & Roster Null Guards + Audit Coverage (`public/js/arcade.js`):** Hardened `submitCourtCase()`, `submitTriviaQuestion()`, `addVideo()`, `vipRequest()`, `importRosterCSV()`, `addBoardPost()`, and `submitMemberPoster()` with whitespace-only validation, null-array initialization (`state.roster`, `state.courtCases`, `state.omarVideos`, `state.boardPosts`, `state.vipRequests`), `mutateSilent()` for public VIP requests, `e.target.reset()` on board submissions, and `logAudit()` on direct admin publishes.
- **Admin Edit Modal Whitespace Guards (`public/js/admin.js`):** Prevented saving blank/whitespace-only entries in `saveEditRiddle()`, `saveEditTrivia()`, `saveEditCourt()`, `saveEditBoard()`, and `saveEditVideo()`.
- **Language Count Metadata Parity (`public/index.html`, `public/manifest.json`, `public/js/data.js`):** Updated stale `18-language` references to match the live **30-language** `SUPPORTED_LANGS` catalog.

### Round 7 — Prototype Pollution, Server KV Guards, Re-entrancy & Sync Hardening (10 Bugs Fixed)
- **Backend Security & Payload Guards (`functions/api/[[path]].js`):** Blocked prototype-pollution keys (`__proto__`, `constructor`, `prototype`) and switched to `Object.prototype.hasOwnProperty.call(meta, id)` in `POST /api/public/news-interact`; added server-side `giftCodes` validation (`/^[A-Za-z0-9_-]{3,24}$/` + anti-HTML/script/URL reward checks) in `validateAndNormalizeKvValue()`; enforced `MAX_KV_PAYLOAD_BYTES` (512 KB, returning `413`) before writing `roster` in `POST /api/public/roster-upsert`; isolated `POST /api/auth/change-password` onto its own `"auth_change_pass"` rate-limit bucket (`8` per 5 min) instead of sharing `"auth_login"`.
- **Client Search, Live-Sync & Admin Guards (`public/js/app.js`):** Added whitespace-only question guard in `submitNewPoll()`; enforced `requireEditMode()` in `confirmMaintenanceMode()`; fixed `"undefined"` false matches across all 7 Quick Search sources in `runQuickSearch()` via `.filter(Boolean)`; added `_liveCheckInflight` re-entrancy guard with `finally` reset in `checkForLiveUpdates()`.
- **Null-Safe Renders & Cloud Sync Recovery (`public/js/pages.js`, `public/js/api.js`):** Added `(state.boardPosts || [])`, `(state.riddles || [])`, and `(state.solvedRiddles || [])` guards in `renderBoard()` and `openSpotlightSheet()`; URL-encoded `key` with `encodeURIComponent(key)` in `syncKV()` and added error toast + `refreshCloudStateNow()` recovery in `syncPendingDecision()`.

### Round 8 — Prototype-Key Hardening, Atomic Pending Approvals, SVG Upload Block & Newsroom Guards (10 Bugs Fixed)
- **Backend Prototype-Key & Atomic Pending Guards (`functions/api/[[path]].js`):** URL-decoded `key` via `safeDecodeParam()` and enforced `Object.prototype.hasOwnProperty.call(KEY_PERMS, key)` in `canEditKvKey()` and `PUT /api/admin/kv/:key`; blocked prototype keys (`__proto__`, `constructor`, `prototype`) and added own-property check in `POST /api/public/poll-vote`; guarded `kindToPerm[b.kind]` with `hasOwnProperty` in `POST /api/member/submit`; validated approved pending payloads via `validateAndNormalizeKvValue()` (including `MAX_KV_PAYLOAD_BYTES`) and committed `pendingQueue` + target KV atomically in `env.DB.batch()` in `POST /api/admin/pending/:id/approve`.
- **Upload & Queue Hardening (`public/js/utils.js`):** Blocked `image/svg+xml` and non-raster uploads plus added `FileReader.onerror` toast feedback in `compressImageFile()`; added null-array initialization (`|| []`) for `riddles`, `courtCases`, `boardPosts`, `omarVideos`, and `roster` in `applyPendingPayload()`.
- **Prototype-Safe Hash Routing (`public/js/quiz.js`, `public/js/app.js`):** Enforced `Object.prototype.hasOwnProperty.call(PAGES, ...)` in `applyHashRoute()` and `render()` so hashes like `#/toString` or `#/constructor` cannot invoke `Object.prototype` methods.
- **Newsroom & Cloud Hydration Guards (`public/js/news.js`, `public/js/store.js`):** Added `hasOwnProperty` check in `getNewsMeta()`, `requireEditMode()` + non-empty `body` + `isSafeImageUrl()` validation in `submitNewsEditor()`, whitespace-only `body` fix + `isSafeImageUrl()` in `submitSuggestedNews()`, server-rejection toast + `refreshCloudStateNow()` recovery in `submitNewsNote()`, and null-safe `a.username` lookup in `applyFreshCloudState()`.

### Round 9 — Admin Panel Null-Safety, Index Bounds, Color & Poster Validation (6 Bugs Fixed)
- **Admin Tab Null-Array & String Guards (`public/js/admin.js`):** Guarded `state.vipRequests`, `state.roster`, `state.riddles`, `state.omarVideos`, `state.boardPosts`, `r.clue`, and `p.text` in the VIP and Content admin tabs so missing cloud arrays or fields never throw during `renderAdmin()`.
- **Poster & Warden Validation (`public/js/admin.js`):** Enforced `isSafeImageUrl()` and trimmed non-empty title validation in `adminAddPoster()`; added trimmed non-empty `name` and `alliance` validation in `adminAddWarden()`.
- **VIP Queue, Receipt & Delete Bounds (`public/js/admin.js`):** Added array initialization and index bounds checks in `adminApproveVip()` and `adminDismissVip()`; guarded `state.submissions[code]` with `hasOwnProperty` in `adminSetReceipt()`; enforced `hasOwnProperty` on `DEL_KEY_PERM[key]` and `idx >= 0 && idx < state[key].length` bounds in `adminDelItem()` (preventing negative-index `splice(-1, 1)` deletions).
- **Alliance Color Sanitization (`public/js/admin.js`):** Restricted custom alliance colors in `adminAddAlliance()` to valid hex codes (`/^#[0-9a-f]{3,8}$/i`, fallback `#e6b85c`) to prevent CSS style injection.

### Round 10 — CSV Formula Injection, Snapshot Re-entrancy, Recycle Bin & Arcade Edge Cases (8 Bugs Fixed)
- **CSV Formula Injection Protection (`public/js/app.js`, `public/js/arcade.js`):** Neutralized spreadsheet formula triggers (`/^[=+@\t\r]|^-(?=[A-Za-z=(])/`) by prefixing a leading apostrophe before quoting in both `exportAuditCsv()` and `csvEscapeCell()` (Roster CSV export).
- **Cloud Snapshot Edit-Mode & Re-entrancy Guards (`public/js/data.js`):** Enforced `requireEditMode()` and added a `_snapshotInFlight` lock (reset in `finally`) across `createCloudSnapshot()`, `restoreCloudSnapshot()`, and `deleteCloudSnapshot()` so overlapping clicks cannot race or mutate backups while Edit Mode is off.
- **Recycle Bin & Poll Deletion Bounds (`public/js/data.js`, `public/js/app.js`):** Guarded `DEL_KEY_PERM[t.key]` with `Object.prototype.hasOwnProperty.call(...)` and initialized missing target arrays in `restoreTrashItem()`; added index bounds checking and null-safe `removed.q` handling in `adminDelPoll()`.
- **Arcade Trivia, Riddle & Omar TV Hardening (`public/js/arcade.js`):** Guarded null `state.riddles` / `state.solvedRiddles` arrays and blank-clue submissions in `pickRandomRiddle()`, `pickRandomHubRiddle()`, and `addRiddle()`; guarded empty question pools and mid-quiz deleted questions (`!cur || !Array.isArray(cur.opts)`) in `startTrivia()`; guarded null `state.omarVideos` in `syncOmarFeed()`; extended `extractYT()` for `/shorts/` and `/live/` URLs and required a valid 11-character YouTube ID in `addVideo()` to match backend `sanitizeMemberPayload("video")` validation.

### Round 11 — Deep Logic-Error Audit (8 Bugs Fixed)
- **Member Video Deletion by Omar RSS Sync (`functions/api/[[path]].js`):** Changed `sanitizeMemberPayload("video")` IDs from `"yt-" + youtubeId` to `"vid-" + Date.now()` so approved member-suggested videos are not wiped by `syncOmarFeed()` (which strips `yt-` prefixed RSS items).
- **Recycle Bin Self-Restore & Unvalidated KV Writes (`functions/api/[[path]].js`):** Blocked `t.key === "trashBin"` self-restore and enforced `validateAndNormalizeKvValue(t.key, arr)` before queueing the batch write in `POST /api/admin/trash/:id/restore`.
- **Undo Coalescing Audit Misattribution (`public/js/store.js`):** Linked `_pendingAuditEntry.undoId = top.uid` and cleared `_pendingAuditEntry = null` when coalescing rapid same-label undo snapshots within 2500 ms in `saveState()`, preventing the next unrelated action from stealing the prior audit entry.
- **Newsroom Featured-Flag Wipe on Stale Edit (`public/js/news.js`):** Checked `idx >= 0` before clearing `a.featured = false` on all stories in `submitNewsEditor()`, so editing a story deleted by another admin aborts cleanly with a toast instead of wiping featured flags across all stories.
- **Prototype-Safe Locale Resolution (`public/js/i18n.js`):** Switched `LANG_ALIASES` and `SUPPORTED_LANG_MAP` lookups in `normalizeLang()` and `detectBrowserLang()` to `Object.prototype.hasOwnProperty.call(...)` so inputs like `"constructor"` or `"toString"` safely fall back to `"en"`.
- **Event Time Overflow Guard (`public/js/app.js`, `public/js/admin.js`):** Added `0 <= h <= 23` and `0 <= m <= 59` bounds checks in `stToLocal()` and `updateServerClock()` so malformed event times return `"—"` or are skipped instead of rolling over into the next day.
- **VIP Roster `NoT11` Filter Asymmetry & `"undefined"` Search Match (`public/js/pages.js`):** Fixed `renderVIP()` so rows with blank `t11` (`""`) match `NoT11` instead of vanishing from both `AnyT11` and `NoT11`, guarded `state.roster`, and added `.filter(Boolean)` to the `hay` search string.
- **Null-Array Render Guards (`public/js/pages.js`):** Guarded `state.riddles`, `state.solvedRiddles`, and `state.omarVideos` in `renderHub()`, `renderWhoAmI()`, and `renderOmarTV()` (and replaced repeated `indexOf(v)` lookups with the map index).

### Round 12 — Full-Repo Deep Sweep & Connected Config Audit (9 Bugs Fixed)
- **Invalid TOML Syntax in Deploy Config (`wrangler.toml`):** Lines 5–7 and 12–13 contained uncommented setup instructions without `#` prefixes, which caused Wrangler CLI parsing failures. Prefixed instruction lines with `#` and aligned `[[r2_buckets]]`.
- **Backend Prototype-Lookup & Missing-Snapshot Guards (`functions/api/[[path]].js`):** Enforced `Object.prototype.hasOwnProperty.call(...)` in `can(sess, perm)` and `allowedMime` lookup in `POST /api/admin/upload`; returned `404` instead of logging a false deletion when `DELETE /api/admin/snapshots/:id` targets a missing ID.
- **Backend Parsed-KV Shape Guards & Blank Score Block (`functions/api/[[path]].js`):** Guarded `safeJsonParse()` results with `Array.isArray(...)` / plain-object checks across `POST /api/public/score`, `POST /api/public/news-interact`, `POST /api/public/poll-vote`, `POST /api/public/fun-suggest`, `POST /api/member/submit`, and `admin/pending/:id` so corrupted KV JSON cannot trigger HTTP 500 `TypeError`; rejected blank/whitespace `score` in `POST /api/public/score`.
- **Optimistic Pending-Queue Rollback on Sync Failure (`public/js/api.js`):** Rolled back optimistically added `qItem` and `mySub` entries from `state.pendingQueue` and `state.mySubmissions` (via `mutateSilent`) and re-rendered when `syncMemberSubmit()` fails or is rejected by the server.
- **Session Teardown Undo-Map Cleanup (`public/js/utils.js`):** Cleared `_auditUndoMap` and `_pendingAuditEntry` inside `clearAuthSession()` so prior-session undo snapshots and pending audit pointers do not persist in memory across sign-outs.
- **Corrupted `localStorage` Recovery (`public/js/store.js`):** Guarded `merged.omarVideos`, `merged.riddles`, `merged.boardPosts`, `merged.roster`, `merged.courtCases`, `merged.triviaQuestions`, and `merged.newsArticles` with `Array.isArray(...)` in `loadState()` so a single corrupted field falls back cleanly without wiping all saved state.
- **Admin Account Null-Array Guards (`public/js/admin.js`):** Initialized `state.admins` before `.push()` in `adminCreateAccount()` and guarded `(state.admins || [])[idx]` in `adminChangeRole()` and `adminRemoveAccount()`.
- **Recycle Bin `undefined` Guard & Restore Re-entrancy Lock (`public/js/data.js`):** Guarded `item !== undefined` before `JSON.parse(JSON.stringify(item))` in `pushTrash()` and added a `_trashRestoreInFlight` lock with `finally` reset to `restoreTrashItem()`.
- **Prototype-Safe Poll & News Reaction Lookups (`public/js/app.js`, `public/js/news.js`):** Enforced `Object.prototype.hasOwnProperty.call(...)` on `state.votedPolls[pl.id]` in `votePoll()` and on `state.myNewsReacts[id]` / `state.newsMeta[id]` in `renderNewsReactions()` and `reactNews()`.

---

## Christmas Launch, Preloader, Audio & Performance Polish (`2026.12.25.01` – `2026.12.25.07`)

### Desktop-Only Icy Christmas Theme & Dual-Mode First-Visit Loading Page
- **Desktop-Only Isolation (`public/css/christmas-desktop.css`, `public/js/features/christmas-desktop-fx.js`, `public/js/features/desktop-3d.js`):** Gated all desktop Christmas SVG outfits, snow-capped UI, 60fps 3-layer snowfall canvas (pausing during active Arcade gameplay), and dual-mode first-visit loading screen strictly to `>= 1024px` (mobile `< 1024px` 100% untouched), with Christmas Day mode locked to Dec 25 (or `?xmas=1`) and Royal Citadel mode on regular days (`?replayIntro=1` to preview).
- **Blended Royalty-Free Loading BGM (`public/assets/preloader-bgm.mp3`):** Replaced synthetic Web Audio tones with a 42s loudness-normalized (`-16 LUFS`, 657 KB) crossfaded MP3 from the StreamWaves / Pro Tunes no-copyright playlist.
- **Speed Optimization, Lower-Version Auto-Refresh & Launch Lock (`public/sw.js`, `public/js/app.js`, `public/js/features/launch-lock.js`):** Added full shell precache + Cache-First Google Fonts + SWR HTML, numeric `compareBuildVersions()` + `config.js?_vchk=` lower-version cache purge/reload, and toggleable Christmas Day Launch Lock (`25 Dec 2026 · 00:00:00 ST`).

### Confirmed Bugs Fixed During Stabilization (`2026.12.25.06` – `2026.12.25.07`)
- **Windows Touchscreen / Reduced-Motion Preloader Block (`public/js/features/desktop-3d.js`):** `shouldRunDesktopPreloader()` previously depended on `isDesktopEligible()`, silently skipping the loading screen on Windows laptops reporting `pointer: coarse` or `prefers-reduced-motion: reduce`. Updated to gate on `window.innerWidth >= 1024` and `!window.__CB201_LOCKED__`.
- **Website Audio Silent After Leaving Loading Page (`public/js/app.js`, `public/js/features/desktop-3d.js`, `public/js/core/store.js`):** Clicking **Next →** on the loading page previously consumed `#bg-anthem`'s document unlock listeners while the loader immediately paused `#bg-anthem`, leaving the site silent upon entering. Added `isSiteAudioDeferred()`, background `preloadBgAnthem()` during the loading sequence, smooth gesture-preserved `startBgAnthemFromPreloader()` crossfade on **Enter**, and dedicated `cb201_audio_pref` persistence (first-visit ON, user-toggleable anytime).
- **Backend `APP_BUILD_ID` Drift (`config/api-config.js`):** Synced `config/api-config.js` from `2026.12.20.38` to `2026.12.25.07` so `/api/health` matches frontend `BUILD_ID` and `sw.js`.
