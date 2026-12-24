# Cellblock 201 — Project Map (`the201chronicles-pages`)

A Cloudflare Pages + D1 + R2 community hub for **Server 201 (Cellblock 201)** featuring a zero-build Vanilla JS SPA, 29 localized languages (with RTL support), 6 Arcade mini-games, Omar TV YouTube RSS sync, VIP Roster Dossier, and a unified 16-section Owner/Admin Hub.

---

## Directory Layout

| Path | Responsibility |
|---|---|
| `public/index.html` | SPA shell, preloader, versioned CSS/JS tags |
| `public/sw.js` | Service Worker precaching (29 assets, cache-busted by `SW_VER`) |
| `public/css/` | `app.css` (core + Hub + Quick Search + RTL), `mobile-native.css`, `desktop-3d.css`, `christmas.css`, `christmas-desktop.css` |
| `public/js/core/` | `config.js`, `seed-data.js`, `store.js`, `i18n.js`, `utils.js`, `ui.js`, `api.js` |
| `public/js/features/` | `app.js` (router, topbar, Quick Search), `pages.js`, `news.js`, `arcade.js`, `quiz.js`, `roster-community.js`, `admin-core.js`, `admin-panel.js`, `recovery.js`, `mobile-ux.js`, `desktop-3d.js`, `christmas.js`, `christmas-desktop-fx.js`, `launch-lock.js` |
| `public/locales/` | 29 locale JSON files (`299` keys each, 100% parity with `I18N_EN`) |
| `public/assets/` | Static images, favicon SVG, and audio assets |
| `config/api-config.js` | Shared `APP_BUILD_ID`, `LOCKED_OMAR_CHANNEL_ID`, 2-tier `KEY_PERMS`, `ROLE_RANKS` |
| `functions/api/[[path]].js` | Cloudflare Pages Functions catch-all API dispatcher |
| `server/` | `auth.js`, `db.js`, `validators.js`, `routes/public.js`, `routes/auth.js`, `routes/admin.js` |
| `schema.sql` | Cloudflare D1 SQLite schema (10 tables + indexes) |
| `scripts/` | `check-locales.cjs`, `check-mobile-ui.mjs`, `check-e2e-clicks.mjs` |

---

## Frontend Routes

- `#/hub` — Main server dashboard (Gift Codes, Polls, Upcoming Events, Featured News & Wardens)
- `#/news` & `#/news/:id` — Chronicles editorial grid, article reader, reactions, reader notes
- `#/whoami` — "Who Am I?" personality quiz
- `#/omar` & `#/omar/:slug` — Omar TV YouTube gallery & dedicated watch page
- `#/vip` — Member Sign In / Sign Up, Profile, Password Change, VIP Roster Dossier
- `#/board` — Community & Alliance message channels
- `#/alliances` — Alliance cards & Server Time event schedule
- `#/gallery` — Wardens showcase & Community Poster Gallery
- `#/arcade` — 6 Games (Riddles, Trivia, Prison Courtroom, Ducky Clicker, Warden Slap, Who Am I)
- `#/migrate` — Server 201 migration application & receipt tracker
- `#/admin` — Unified 16-section Owner/Admin Hub (staff-only; guests/members redirected to `#/hub`)

---

## Verification & QA Scripts

```bash
npm run check         # JS syntax check (34 files) + 29-locale 100% key parity
npm run check:mobile  # 300 automated mobile viewport/overflow checks (5 phones)
npm run check:e2e     # 53 desktop + mobile Playwright E2E click & flow tests
```

For the full file-by-file dependency graph and component audit, see [`FULL_PROJECT_AUDIT_GRAPH.md`](../FULL_PROJECT_AUDIT_GRAPH.md).
