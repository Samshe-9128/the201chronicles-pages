# Cellblock 201 — Owner & Admin Hub Guide

## 1. Access & 2-Tier Role Model

Cellblock 201 uses a clean, friends-first **2-tier staff model** (`Owner` and `Admin`) plus standard `Member` accounts:

| Role | Hub Visibility | What They Can Do |
|---|---|---|
| **Owner** | `Owner Hub` (last item in desktop topbar & mobile drawer) | Full access to all **16 sections** (`Inbox`, 11 `Content` sections, and 4 `Owner Only` sections), deleting any item (with automatic R2 media cleanup), deleting spam News reader notes, managing Alliances/Wardens/Site Branding/Banner/Accounts, and Cloud Backup/Reset. |
| **Admin** | `Admin Hub` (last item in desktop topbar & mobile drawer) | Access to **12 sections**: `Inbox` (approve/reject community submissions, migration receipts, and VIP requests) + all **11 `Content` sections** (Add & Edit items, Sync Omar TV YouTube RSS, upload R2 images). Cannot delete content or access `Owner Only` sections. |
| **Member / Guest** | Hidden everywhere | Direct visits to `#/admin` are automatically blocked and redirected to `#/hub`. Members can submit content to `Inbox` and manage their own VIP Roster Dossier. |

---

## 2. Unified 16-Section Hub (`#/admin`)

Every section uses the same direct **+ Add / Edit / Delete** workflow—no Edit Mode toggle, no 3-dot kebab menus, and no complex permission checkboxes.

### Inbox (Staff)
1. **Inbox** — Review and approve/reject pending community submissions (News, Board, Omar TV, Posters, Riddles, Trivia, Court Cases), Migration Receipts, and legacy VIP Requests.

### Content Sections (11 Sections — Owner & Admin)
2. **News** — Publish or edit Chronicles articles (with R2 image upload). Owner can delete articles and individual reader notes directly on article pages.
3. **Events** — Add or edit server/alliance events with Server Time (`UTC-02:00`) and recurrence.
4. **Gift Codes** — Add or edit active redeemable gift codes and rewards.
5. **Polls** — Create or edit community polls and toggle active status.
6. **Riddles** — Add or edit Arcade riddles.
7. **Omar TV** — Add/edit videos or click **Sync YouTube** to pull latest uploads from `@omartaw1`.
8. **Board** — Post or edit announcements across alliance/global channels.
9. **Gallery & Wardens** — Manage community posters (Owner also manages Warden profiles).
10. **Trivia** — Add or edit Arcade trivia questions.
11. **Courtroom** — Add or edit Prison Courtroom cases.
12. **VIP Roster** — Add/edit player dossiers, import/export CSV, and download the CSV template.

### Owner Only Sections (4 Sections)
13. **Alliances** — Add, edit, or delete alliances and emblems (deletes clean up R2 media).
14. **Site & Banner** — Update site name/tagline, toggle the **Breaking Announcement Banner**, and toggle **Maintenance Mode**.
15. **Accounts** — Create `admin` or `member` accounts, switch roles, reset passwords, suspend/unsuspend, or remove accounts (requires live server connection).
16. **Backup & Reset** — Force-sync live D1 state, export/import full JSON backups (`POST /api/admin/restore-batch`), or reset arcade counters.

---

## 3. Security Notes
- Sessions use **HttpOnly `SameSite=Lax` signed cookies** (`POST /api/auth/login` & `POST /api/auth/logout`).
- Signing out revokes the server session, clears local state, and broadcasts across open browser tabs via `localStorage` (`cb201_auth_sync`).
- Passwords require **8–80 characters** and are hashed server-side with PBKDF2—never stored in plaintext in the browser.
