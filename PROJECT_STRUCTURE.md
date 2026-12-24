# The 201 Chronicles — Project Structure & Architecture Guide

**Application:** Cellblock 201 (`cellblock-201-hub@2.2.0`)  
**Coordinated Build ID:** `2026.12.25.27`  
**Stack:** Zero-build vanilla HTML/CSS/JS SPA + Cloudflare Pages Functions + D1 + R2  
**Frontend Inventory:** 37 JS modules, 6 CSS stylesheets, 29 locale JSON files (`299` keys each), 1 PWA Service Worker (`public/sw.js` with 53 precached assets).

---

## 1. Repository Layout

```text
the201chronicles-pages/
├── config/
│   └── api-config.js           # Backend APP_BUILD_ID (must match frontend BUILD_ID)
├── docs/
│   ├── ADMIN_GUIDE.md          # Owner/Admin Hub operational guide
│   ├── BUG_AUDIT_LOG.md        # Historical bug audit log
│   ├── DEPLOY_CHECKLIST.md     # Production deployment & Build ID parity checklist
│   ├── PROJECT_MAP.md          # High-level project map
│   └── graphs/                 # Archived dependency & architecture graphs
│       ├── ADMIN_GRAPH.md
│       ├── FULL_PROJECT_AUDIT_GRAPH.md
│       ├── OWNER_GRAPH.md
│       └── PROJECT_GRAPH.md
├── functions/api/[[path]].js   # Cloudflare Pages Functions catch-all API entry
├── public/
│   ├── index.html              # SPA shell, stylesheet links & ordered <script defer> loader
│   ├── manifest.json           # PWA manifest
│   ├── sw.js                   # Versioned PWA Service Worker (SW_VER = 2026.12.25.27)
│   ├── assets/                 # Images, SVG icons, preloader BGM, anthem audio
│   ├── css/                    # 5 core/responsive/theme stylesheets
│   ├── games/                  # Isolated Arcade shell, 5 games & arcade.css
│   ├── js/
│   │   ├── core/               # 9 foundational infrastructure modules
│   │   ├── pages/              # 9 page & feature view modules
│   │   ├── admin/              # Admin Hub & admin edit modals
│   │   ├── fx/                 # Visual effects, mascots, quiz & viewport enhancers
│   │   ├── features/           # Launch lock, archive recovery, RBAC core, news & seasonal FX
│   │   └── app.js              # Bootstrap, PAGES registry, routing, sync & SW registration
│   └── locales/                # 29 non-English locale JSON files (100% parity with I18N_EN)
├── scripts/
│   ├── check-locales.cjs       # Validates all 29 locale files against I18N_EN
│   ├── check-e2e-clicks.mjs    # 53-test headless Chrome E2E suite across 4 viewports
│   └── check-mobile-ui.mjs     # 300-test mobile layout & 0px overflow suite across 5 viewports
├── server/                     # Cloudflare Worker DB, auth, validators & route handlers
├── PROJECT_STRUCTURE.md        # This architecture guide
├── package.json                # npm scripts (dev, deploy, check, check:e2e, check:mobile)
├── schema.sql                  # Cloudflare D1 database schema
└── wrangler.toml               # Cloudflare Pages + D1 + R2 bindings
```

---

## 2. Frontend Modules & Responsibilities

### 2.1 Stylesheets (6 files, loaded in exact order in `public/index.html`)
| Order | File | Media / Loading | Responsibility |
| ---: | --- | --- | --- |
| 1 | `public/css/app.css` | Blocking (`all`) | Core Obsidian Gold Citadel theme, layout grid, cards, modals, navigation |
| 2 | `public/games/arcade.css` | Blocking (`all`) | Shared Arcade hub, game cards, timers, Who Am I, Duck Hunt, Memory, Trivia, Courtroom styles |
| 3 | `public/css/christmas.css` | Async (`print` -> `all`) | Seasonal Christmas overlay styles |
| 4 | `public/css/mobile-native.css` | `(max-width: 768px)` | Native-feel mobile bottom nav, drawer, story ring, segmented tabs & sheets |
| 5 | `public/css/desktop-3d.css` | `(min-width: 1024px)` | Desktop 3D canvas, tilt cards, cinematic preloader & desktop layout polish |
| 6 | `public/css/christmas-desktop.css` | `(min-width: 1024px)` | Desktop seasonal snow & ornament FX |

### 2.2 Core Infrastructure (`public/js/core/` + early `features/`)
| Module | Lines | Responsibility |
| --- | ---: | --- |
| `js/core/config.js` | 173 | Immutable `APP_CONFIG`, `BUILD_ID`, storage keys, Server Time (`UTC-02:00`) & anti-tamper server clock (`cb201Now`) |
| `js/features/launch-lock.js` | 533 | Server-time-anchored pre-launch countdown & lock gate |
| `js/core/utils.js` | 571 | HTML escaping (`esc`), date/time formatting, clipboard, media/image compression & shared helpers |
| `js/core/i18n.js` | 816 | `I18N_EN` source dictionary (299 keys), dynamic locale loader, RTL handling & `t()` translator |
| `js/core/ui.js` | 393 | Global modal (`openModal`/`closeModal`), confirm dialog, toast notifications, focus management & shared UI chrome |
| `js/core/api.js` | 425 | Backend `/api/*` HTTP client, auth token headers, state sync, uploads & error handling |
| `js/core/seed-data.js` | 488 | Static default content seeds (alliances, wardens, riddles, trivia, polls, initial state schema) |
| `js/core/store.js` | 197 | Client `state` store, `localStorage` persistence, state hydration & cloud merge |
| `js/core/router.js` | 53 | Shared `ui` route/UI state object, `navigate()`, and `cleanupBeforeRouteChange()` |
| `js/core/content-tokens.js` | 19 | Public content token helpers (`eText`, `eImg`, `gEmoji`, `isImgToken`, `renderGameToken`) used by public pages & games |
| `js/features/recovery.js` | 47 | Audit type inference (`inferAuditType`) and past-dated event archiving (`archivePastEvents`) |

### 2.3 Pages (`public/js/pages/` & `js/features/news.js`)
| Module | Lines | Responsibility |
| --- | ---: | --- |
| `js/pages/hub.js` | 790 | Home Hub (`renderHub`), Recent Posts (`renderRecentPostsPage`), Spotlight Story Ring, Gift Codes, Hero CTAs |
| `js/pages/polls.js` | 147 | Community poll timer (`getPollTimeStatus`), voting (`votePoll`) & poll CRUD modals |
| `js/pages/board.js` | 86 | Multilingual Community Board (`renderBoard`), channel switching & post submission |
| `js/pages/gallery.js` | 1,082 | Gallery, Wardens directory (`renderGallery`), Poster detail sheets & full Warden/Player profiles (`renderProfilePage`) |
| `js/pages/alliances.js` | 123 | Alliances directory, Events schedule & Archives (`renderAlliances`) |
| `js/pages/utility.js` | 906 | Personal Inbox (`renderPersonalInboxPage`), Help (`renderHelpPage`), Quick Search, Report Issue (`renderReportIssuePage`), Privacy Guidelines (`renderPrivacyGuidelinesPage`) |
| `js/pages/omar.js` | 333 | Omar TV (`renderOmarTV`), YouTube feed sync, video upload & playback |
| `js/pages/vip-auth.js` | 913 | VIP portal (`renderVIP`), login/register/session auth flows & Migration page (`renderMigrate`) |
| `js/pages/roster.js` | 607 | Alliance VIP Roster & troop power/tier calculations |
| `js/features/news.js` | 582 | Newsroom (`renderNews`), category filters, Article Reader, scroll progress & news publishing |

### 2.4 Arcade & Games (`public/games/`)
| Module | Lines | Responsibility |
| --- | ---: | --- |
| `games/shell.js` | 360 | Arcade hub (`renderArcade`), game launch wrappers, Back navigation, score submission, global game cleanup (`stopActiveArcadeGames`) |
| `games/duck-hunt.js` | 234 | Duck Hunt arcade game |
| `games/memory.js` | 275 | Hero Memory Match game (3×3 Easy, 4×4 Medium, 5×5 Hard with 4s preview) |
| `games/trivia.js` | 133 | Server 201 Trivia game |
| `games/court.js` | 107 | Server 201 Courtroom game |
| `games/whoami.js` | 268 | Who Am I one-word riddle engine (Easy/Medium/Hard) & renderer (`renderWhoAmI`) |

### 2.5 Visual Effects & Interactive Enhancers (`public/js/fx/` & seasonal `features/`)
| Module | Lines | Responsibility |
| --- | ---: | --- |
| `js/fx/mascots.js` | 201 | Roaming Ducky (`#roaming-duck`) & BOD (`#bod-flyby`) sprites and interactive animations (decoupled from Arcade) |
| `js/fx/quiz.js` | 206 | 6-question Alliance Personality Quiz modal & scoring |
| `js/fx/mobile-ux.js` | 287 | Mobile bottom sheets, story ring gestures, drawer polish & touch helpers |
| `js/fx/desktop-3d.js` | 1,426 | Desktop WebGL/Canvas 3D backdrop, tilt physics & cinematic preloader |
| `js/features/christmas.js` | 949 | Seasonal Christmas mode toggles, countdown & festive UI overlays |
| `js/features/christmas-desktop-fx.js` | 428 | Desktop snow canvas & seasonal particle effects |

### 2.6 Admin Layer (`public/js/features/admin-core.js` & `public/js/admin/`)
| Module | Lines | Responsibility |
| --- | ---: | --- |
| `js/features/admin-core.js` | 614 | 2-tier RBAC (`getActiveAdmin`, `isSamAdmin`, `isOwner`, `hasPerm`), live sprite/alliance/warden overrides, approval queue, audit log & core admin helpers |
| `js/admin/admin-modals.js` | 480 | Admin CRUD & delete-confirmation modals for riddles, news, events, gallery, posters, gifts & arcade resets |
| `js/admin/admin-hub.js` | 1,665 | Unified 16-section Owner/Admin Hub (`renderAdmin`, `HUB_SECTIONS`) |

### 2.7 Application Bootstrap (`public/js/app.js`)
| Module | Lines | Responsibility |
| --- | ---: | --- |
| `js/app.js` | 902 | `PAGES` route registry (18 routes), `render()`, mobile drawer toggle, SEO meta sync, ambient canvas, cloud auto-refresh, global error net, BG anthem, SW registration, hash routing & `_bootApp()` |

---

## 3. Script Loading Order & Why It Matters

All 37 scripts in `public/index.html` use `<script defer>`, which guarantees parallel download and **strict document-order execution** before `DOMContentLoaded`.

1. **Layer 1 — Config & Lock (`config.js`, `launch-lock.js`):** Must execute first so `APP_CONFIG`, `BUILD_ID`, and server-time helpers exist before any other script evaluates.
2. **Layer 2 — Core Primitives (`utils.js`, `i18n.js`, `ui.js`, `api.js`, `seed-data.js`, `store.js`, `router.js`, `content-tokens.js`, `recovery.js`):** Establishes escaping, translation, modals, API client, initial `state`, `ui` state, `navigate()`, and public content tokens (`eText`/`eImg`). Every downstream page, game, and admin module depends on these globals.
3. **Layer 3 — Page Modules (`hub.js` -> `polls.js` -> `board.js` -> `gallery.js` -> `alliances.js` -> `utility.js` -> `omar.js` -> `vip-auth.js` -> `roster.js`):** Declares top-level page renderer functions (`renderHub`, `renderBoard`, etc.) referenced by `PAGES` in `app.js`.
4. **Layer 4 — Arcade & Games (`games/shell.js` -> 5 game files):** `shell.js` defines shared arcade state, audio helpers, and cleanup hooks before individual games load.
5. **Layer 5 — Mascots (`fx/mascots.js`):** Queries `#roaming-duck` and `#bod-flyby` after core/content tokens are ready, completely independent of Arcade game state.
6. **Layer 6 — Admin & Remaining Features (`admin-core.js` -> `admin-modals.js` -> `admin-hub.js` -> `news.js` -> `christmas.js` -> `fx/quiz.js` -> `fx/mobile-ux.js` -> `fx/desktop-3d.js` -> `christmas-desktop-fx.js`):** `admin-core.js` must precede `admin-modals.js` and `admin-hub.js` because both depend on `isSamAdmin()`, `isOwner()`, and `hasPerm()`.
7. **Layer 7 — Bootstrap (`app.js`, strictly last):** Evaluates `const PAGES = { ... }` at top level, referencing every `render*` function declared across Layers 3, 4, and 6, then registers the Service Worker and executes `_bootApp()`.

> **Invariant:** Never load `app.js` before any module that defines a `PAGES` renderer, and never load `admin-modals.js` or `admin-hub.js` before `admin-core.js`.

---

## 4. Global Dependencies & Shared Contracts

Because the app uses zero-build global scripts rather than ES modules:
- **Mutable Shared State:** `state` (`core/store.js`) and `ui` (`core/router.js`) are the single source of truth across all modules.
- **Navigation Contract:** All route changes go through `navigate(page)` (`core/router.js`), which invokes `cleanupBeforeRouteChange()` (stopping active arcade timers/listeners via `stopActiveArcadeGames()`) before calling `render()` (`app.js`).
- **Public Token Contract:** Public pages and games call `eText`, `eImg`, `gEmoji`, `isImgToken`, and `renderGameToken` from `core/content-tokens.js`—never importing admin internals.
- **Static Verification:** Run `npm run check` (syntax + 29-locale parity) and the dependency map check after any new global symbol to keep duplicates at `0`.

---

## 5. Page-to-Module Mapping (`PAGES` in `public/js/app.js`)

| Route Key | Renderer Function | Owning Module |
| --- | --- | --- |
| `hub` | `renderHub` | `public/js/pages/hub.js` |
| `recent` | `renderRecentPostsPage` | `public/js/pages/hub.js` |
| `inbox` | `renderPersonalInboxPage` | `public/js/pages/utility.js` |
| `help` | `renderHelpPage` | `public/js/pages/utility.js` |
| `report` | `renderReportIssuePage` | `public/js/pages/utility.js` |
| `privacy` | `renderPrivacyGuidelinesPage` | `public/js/pages/utility.js` |
| `news` | `renderNews` | `public/js/features/news.js` |
| `whoami` | `renderWhoAmI` | `public/games/whoami.js` |
| `omar` | `renderOmarTV` | `public/js/pages/omar.js` |
| `vip` | `renderVIP` | `public/js/pages/vip-auth.js` |
| `migrate` | `renderMigrate` | `public/js/pages/vip-auth.js` |
| `board` | `renderBoard` | `public/js/pages/board.js` |
| `events` | `renderAlliances` | `public/js/pages/alliances.js` |
| `alliances` | `renderAlliances` | `public/js/pages/alliances.js` |
| `gallery` | `renderGallery` | `public/js/pages/gallery.js` |
| `profile` | `renderProfilePage` | `public/js/pages/gallery.js` |
| `arcade` | `renderArcade` | `public/games/shell.js` |
| `admin` | `renderAdmin` | `public/js/admin/admin-hub.js` |

---

## 6. Game Module Mapping (`public/games/`)

- **Shell (`public/games/shell.js`):** Owns `renderArcade()`, game selection cards, Back button navigation, leaderboard/score helpers, shared Web Audio cues, and `stopActiveArcadeGames()`.
- **Games:** Each game lives in its own isolated file under `public/games/`:
  - `duck-hunt.js` (Duck Hunt)
  - `memory.js` (Hero Memory Match)
  - `trivia.js` (Server 201 Trivia)
  - `court.js` (Server 201 Courtroom)
  - `whoami.js` (Who Am I — both riddle logic and `renderWhoAmI`)
- **Styles:** All shared game CSS lives in `public/games/arcade.css`.
- **Mascots Isolation:** Roaming Ducky & BOD (`public/js/fx/mascots.js`) are completely decoupled from `public/games/` so mascots operate on every page without loading game logic.

---

## 7. Admin Boundaries & 2-Tier RBAC

- **Public vs. Admin Split:** Shared public helpers (`eText`, `eImg`, `gEmoji`) live in `js/core/content-tokens.js`. Admin-only logic never leaks into `core/`.
- **Permission Core (`js/features/admin-core.js`):** Defines `getActiveAdmin()`, `getAdminTier()`, `isSamAdmin()`, `isOwner()`, and `hasPerm()`.
  - **Guest:** Blocked from `admin` route and all admin modals.
  - **Admin (Tier 2):** Access to 12 content/queue sections in `HUB_SECTIONS`; blocked from destructive deletes and Owner-only sections (`alliances`, `site`, `accounts`, `backup`).
  - **Owner (Tier 1):** Full access to all 16 sections in `HUB_SECTIONS` and destructive/system actions.
- **Modals (`js/admin/admin-modals.js`):** Every modal entry point checks `isSamAdmin()` / `hasPerm()` before calling `openModal(...)`.
- **Hub (`js/admin/admin-hub.js`):** Renders the unified 16-section Owner/Admin Hub and delegates mutations to `core/api.js` and `admin/admin-modals.js`.

---

## 8. Service Worker Cache Strategy (`public/sw.js`)

- **Coordinated Build ID (`2026.12.25.27`):** Must always be updated atomically across all four locations:
  1. `public/js/core/config.js` (`APP_CONFIG.BUILD_ID`)
  2. `config/api-config.js` (`APP_BUILD_ID`)
  3. `public/sw.js` (`SW_VER` and `PRECACHE_URLS`)
  4. `public/index.html` (all 43 `?v=` query strings on stylesheets and scripts)
- **Precache Inventory (53 URLs):** `./`, all 6 versioned CSS files, all 37 versioned JS files, and 9 key media/icon assets (`hero-bg.jpg`, `favicon.svg`, `preloader-bgm.mp3`, squad & desktop banners).
- **Caching Rules:**
  - **Cache-First:** Versioned `/js/*?v=`, `/css/*?v=`, `/games/*?v=`, `/locales/*?v=`, `/assets/*`, and Google Fonts (`cb201-fonts-v1`).
  - **Network-First (Offline Fallback):** HTML navigations (`cache: "no-store"` with fallback to `cb201-shell-v<SW_VER>` when offline).
  - **Never Cached:** `/api/*`, cross-origin requests (except Google Fonts), `_vchk` version probes, and `server201-anthem.mp3`.
- **Safe Cache Cleanup:** On `activate`, `sw.js` deletes only keys matching `k.startsWith("cb201-") && k !== SW_CACHE && k !== SW_FONT_CACHE`, guaranteeing unrelated caches on the same origin are never touched.

---

## 9. How to Add a New Page or Game Safely

### Adding a New Page
1. Create `public/js/pages/<feature>.js` with a single top-level renderer `function render<Feature>() { ... }`.
2. Read only from `state`, `ui`, `core/utils.js`, `core/ui.js`, `core/api.js`, `core/i18n.js`, and `core/content-tokens.js`—never reach into another page's private helpers.
3. Add `<script defer src="./js/pages/<feature>.js?v=<BUILD_ID>"></script>` in `public/index.html` inside Layer 3 (before `app.js`).
4. Register the route key in `PAGES` in `public/js/app.js`.
5. Add the file to `package.json` (`check` script) and `PRECACHE_URLS` in `public/sw.js`, then bump the coordinated `BUILD_ID` across all 4 locations.
6. Run `npm run check`, `npm run check:e2e`, and `npm run check:mobile`.

### Adding a New Arcade Game
1. Create `public/games/<game>.js` containing its renderer, game loop, and cleanup hook.
2. Add game-specific styles to `public/games/arcade.css` (do not pollute `public/css/app.css`).
3. Register the game card and cleanup teardown inside `public/games/shell.js` (`stopActiveArcadeGames()` must clear any intervals, timeouts, RAF handles, or key listeners created by the game).
4. Add `<script defer src="./games/<game>.js?v=<BUILD_ID>"></script>` immediately after `games/shell.js` in `public/index.html`.
5. Add the file to `package.json` (`check` script) and `PRECACHE_URLS` in `public/sw.js`, bump the coordinated `BUILD_ID`, and run all verification suites.

---

## 10. Retired Monolith Files & Replacements

| Retired File | Replaced By |
| --- | --- |
| `public/js/features/pages.js` | `pages/hub.js`, `pages/board.js`, `pages/gallery.js`, `pages/alliances.js`, `pages/utility.js`, `pages/omar.js`, `pages/vip-auth.js`, `games/whoami.js` |
| `public/js/features/roster-community.js` | `pages/omar.js`, `pages/vip-auth.js`, `pages/roster.js` |
| `public/js/features/arcade.js` | `games/shell.js`, `games/rally.js`, `games/duck-hunt.js`, `games/memory.js`, `games/trivia.js`, `games/court.js`, `games/whoami.js`, `games/arcade.css`, `fx/mascots.js` |
| `public/js/features/admin-panel.js` | `admin/admin-hub.js` |
| `public/js/features/quiz.js` | `fx/quiz.js` |
| `public/js/features/mobile-ux.js` | `fx/mobile-ux.js` |
| `public/js/features/desktop-3d.js` | `fx/desktop-3d.js` |
| *(Extracted from `features/recovery.js` & `admin-core.js`)* | `core/router.js`, `core/content-tokens.js`, `admin/admin-modals.js` |
| *(Extracted from `app.js`)* | `pages/polls.js`, Quick Search / Report Issue / Privacy in `pages/utility.js` |
