# Cellblock 201 — Codebase Architecture & Dependency Graph

**Project:** `cellblock-201-hub` (`v2.2.0` · Build `2026.12.25.10`)  
**Stack:** Vanilla JS + CSS (No bundler) · Cloudflare Pages Functions (`/api/*`) · Cloudflare D1 (SQLite) · Cloudflare R2 (`MEDIA`) · PWA Service Worker

---

## 1. Full Folder & File Structure

```text
the201chronicles-pages/
├── package.json                      # Scripts: preview, dev, db:init:*, deploy, check, check:mobile, check:e2e
├── wrangler.toml                     # Cloudflare Pages config (output: public/, D1: DB, R2: MEDIA)
├── schema.sql                        # D1 SQLite schema (7 tables + 7 indexes)
├── OPEN-IN-CHROME.bat                # Local Windows Chrome launcher
├── README.md                         # Project documentation
├── PROJECT_GRAPH.md                  # This architecture & dependency reference
│
├── config/
│   └── api-config.js                 # Shared backend constants (BUILD_ID, RBAC perms, KV key maps, seed defaults)
│
├── functions/
│   └── api/
│       └── [[path]].js               # Thin Cloudflare Pages catch-all router (/api/*)
│
├── server/
│   ├── db.js                         # D1 KV upsert, rate limiter, D1 auth lockout, audit & JSON helpers
│   ├── auth.js                       # PBKDF2 hashing, HttpOnly cookie sessions, CSRF check, RBAC helpers
│   ├── validators.js                 # KV schema validation, image sanitization, member submission sanitizers
│   └── routes/
│       ├── public.js                 # Public reads, Omar RSS proxy, roster upsert, votes, scores, submissions
│       ├── auth.js                   # Login, register, check-username, logout, change-password
│       └── admin.js                  # Member submit, pending queue, trash restore, snapshots, KV PUT, admins, R2 upload
│
├── public/
│   ├── index.html                    # SPA shell, pre-paint launch lock, 5 CSS layers, 21 ordered <script defer> tags
│   ├── manifest.json                 # PWA manifest
│   ├── sw.js                         # Versioned PWA Service Worker (shell precache, font cache, SWR HTML)
│   ├── _headers                      # Cloudflare security & cache headers (CSP, immutable /js/* /css/*)
│   ├── _redirects                    # SPA fallback (/* -> /index.html 200)
│   ├── robots.txt                    # Crawler directives
│   │
│   ├── css/
│   │   ├── app.css                   # Base dark-luxury theme, modals, buttons, chips, RTL, mobile <=860px / <=768px / <=640px
│   │   ├── christmas.css             # Dec 25 Royal Winter Wonderland theme (lazy-loaded)
│   │   ├── mobile-native.css         # Mobile-only (<=768px) native polish, bottom sheets, 16px input zoom guard
│   │   ├── desktop-3d.css            # Desktop-only (>=1024px) 3D depth, .btn hover lift/overflow, modal pop, preloader
│   │   └── christmas-desktop.css     # Desktop-only (>=1024px) Christmas snow caps, fairy lights & outfits
│   │
│   ├── js/
│   │   ├── app.js                    # Entrypoint: PAGES router, Quick Search (member/guest), polls, render(), SW, bootstrap
│   │   ├── core/
│   │   │   ├── config.js             # Frozen APP_CONFIG, BUILD_ID, storage keys, RBAC labels, ROSTER_SSR_HEROES
│   │   │   ├── utils.js              # Pure helpers: esc, escJs, debounce, cancelPendingSearchRender, CSV, image compress
│   │   │   ├── i18n.js               # 30-language engine, lazy locale JSON loader, RTL switcher, dynamic DOM translation
│   │   │   ├── ui.js                 # toast, openModal, closeModal, uiModalHeader, uiConfirmModal, dirty-form guard
│   │   │   ├── api.js                # apiCall (AbortController, cookies, friendlyHttpError) + all /api/* wrappers
│   │   │   ├── seed-data.js          # Static DEFAULT_STATE, DEFAULT_ALLIANCES, DEFAULT_WARDENS, seed content
│   │   │   └── store.js              # safeStorage*, state init/save, mutateSilent, commitState, Undo/Redo, cloud sync
│   │   └── features/
│   │       ├── launch-lock.js        # Optional Dec 25 countdown launch lock overlay
│   │       ├── recovery.js           # Kebab menus, Recycle Bin, Cloud Snapshots, Admin Command Palette (⌘K), ui state, navigate()
│   │       ├── pages.js              # Page renderers: Hub, WhoAmI, OmarTV, VIP (+ Roster search), Board, Alliances, Gallery
│   │       ├── roster-community.js   # Migrate page, Omar RSS sync, VIP Auth/Dossier modal, CSV import/export, Board posts
│   │       ├── arcade.js             # Arcade hub, 6 mini-games, Ducky/BOD roaming sprites, SFX & particle loop
│   │       ├── admin-core.js         # Click-to-Edit inline editors, RBAC checks, entity CRUD modals, Server Time clock
│   │       ├── admin-panel.js        # Admin Board tabs (Inbox, Site, Admins, Games, VIP, Content, Audit)
│   │       ├── news.js               # Chronicles Newsroom (+ News search), Article Reader, reactions, notes, Story Editor
│   │       ├── christmas.js          # Dec 25 theme scheduler & post-Dec 25 cleanup
│   │       ├── quiz.js               # First-visit onboarding gate & 6-question Alliance Quiz
│   │       ├── mobile-ux.js          # <=768px SVG icons, sliding dock indicator, scroll header, swipe-to-dismiss sheets
│   │       ├── desktop-3d.js         # >=1024px dual-mode intro preloader, BGM/anthem handoff, 3D card tilt
│   │       └── christmas-desktop-fx.js # >=1024px Dec 25 SVG outfits, snowfall canvas, fairy lights
│   │
│   ├── locales/                      # 29 lazy-loaded JSON dictionaries (ar, bn, de, ..., zh; 299 keys each)
│   └── assets/                       # 13 active media assets (avatars, posters, hero-bg, favicon, BGM/anthem mp3)
│
├── scripts/
│   ├── preview-server.cjs            # Local static preview server
│   ├── check-locales.cjs             # Verifies 299-key parity across all 29 locale files
│   ├── check-mobile-ui.mjs           # Automated mobile layout & 0px overflow suite (300 checks across 5 viewports)
│   └── check-e2e-clicks.mjs          # End-to-end desktop + mobile interaction & console-error suite (53 checks)
│
└── docs/
    ├── PROJECT_MAP.md                # High-level technical reference
    ├── ADMIN_GUIDE.md                # Admin & RBAC operations guide
    ├── DEPLOY_CHECKLIST.md           # Cloudflare Pages / D1 / R2 deploy checklist
    └── BUG_AUDIT_LOG.md              # Historical QA & bug fix log
```

---

## 2. System & Module Dependency Graph

```mermaid
flowchart TD
    HTML[public/index.html] --> CSS_BASE[css/app.css]
    HTML --> CSS_XMAS[css/christmas.css]
    HTML --> CSS_MOB["css/mobile-native.css (<=768px)"]
    HTML --> CSS_D3D["css/desktop-3d.css (>=1024px)"]
    HTML --> CSS_XD["css/christmas-desktop.css (>=1024px)"]

    HTML --> CORE_CFG[js/core/config.js]
    CORE_CFG --> CORE_UTILS[js/core/utils.js]
    CORE_UTILS --> CORE_I18N[js/core/i18n.js]
    CORE_I18N --> CORE_UI[js/core/ui.js]
    CORE_UI --> CORE_API[js/core/api.js]
    CORE_API --> CORE_SEED[js/core/seed-data.js]
    CORE_SEED --> CORE_STORE[js/core/store.js]

    CORE_STORE --> FEAT_REC[features/recovery.js]
    CORE_STORE --> FEAT_PAGES[features/pages.js]
    CORE_STORE --> FEAT_ROSTER[features/roster-community.js]
    CORE_STORE --> FEAT_ARCADE[features/arcade.js]
    CORE_STORE --> FEAT_ADMCORE[features/admin-core.js]
    CORE_STORE --> FEAT_ADMPNL[features/admin-panel.js]
    CORE_STORE --> FEAT_NEWS[features/news.js]
    CORE_STORE --> FEAT_UX[features/mobile-ux.js & desktop-3d.js & christmas*.js & quiz.js]

    FEAT_REC --> APP[public/js/app.js]
    FEAT_PAGES --> APP
    FEAT_ROSTER --> APP
    FEAT_ARCADE --> APP
    FEAT_ADMCORE --> APP
    FEAT_ADMPNL --> APP
    FEAT_NEWS --> APP
    FEAT_UX --> APP

    APP --> SW[public/sw.js]
    CORE_API -->|HTTP /api/*| FN["functions/api/[[path]].js"]

    FN --> S_AUTH[server/auth.js]
    FN --> S_DB[server/db.js]
    FN --> R_PUB[server/routes/public.js]
    FN --> R_AUTH[server/routes/auth.js]
    FN --> R_ADM[server/routes/admin.js]

    R_PUB --> S_VAL[server/validators.js]
    R_ADM --> S_VAL
    S_DB --> API_CFG[config/api-config.js]
    S_AUTH --> API_CFG
    S_VAL --> API_CFG

    R_PUB --> D1[(Cloudflare D1)]
    R_AUTH --> D1
    R_ADM --> D1
    R_PUB --> R2[(Cloudflare R2)]
    R_ADM --> R2
```

### Script Execution & Global State Contract
All frontend scripts are classic `<script defer>` files sharing the global `window` scope in strict load order (`public/index.html` lines 50–70):
1. **Core Layer (`core/*`)**: Defines frozen constants (`APP_CONFIG`), pure helpers (`esc`, `debounce`), i18n (`t()`, `I18N_EN`), modal/toast primitives (`openModal`, `closeModal`, `uiModalHeader`), HTTP client (`apiCall`), default seed data (`DEFAULT_STATE`), and reactive persistence (`state`, `saveState`, `mutateSilent`, `commitState`).
2. **Feature Layer (`features/*`)**: Defines `ui` view-state and `navigate()` (`recovery.js`), all route renderers (`pages.js`, `news.js`, `arcade.js`, `roster-community.js`, `admin-panel.js`), RBAC/edit helpers (`admin-core.js`), and viewport/seasonal layers (`mobile-ux.js`, `desktop-3d.js`, `christmas*.js`).
3. **Entrypoint (`public/js/app.js`)**: Wires `PAGES` map, header/drawer/bottom-dock shell in `render()`, **Member Quick Search** (`openQuickSearch` / `runQuickSearch`), polls, keyboard shortcuts (`Escape`, `Ctrl+K`, `Ctrl+Z/Y`), cloud auto-refresh, Service Worker registration, and `_bootApp()`.

---

## 3. Member-Side Search Box: Exact Locations & Architecture

### Primary Member-Side Search Box — Quick Search Modal (`🔍` / `Ctrl+K`)
This is the dedicated search modal shown to **all non-admin members and guests** (admins receive `openCommandPalette()` in `public/js/features/recovery.js` lines 465–513 instead).

| Concern | File | Lines | Details |
|---|---|---|---|
| **Topbar Trigger** | `public/js/app.js` | `275` | `<button class="btn" onclick="${isSamAdmin() ? "openCommandPalette()" : "openQuickSearch()"}" ...>` |
| **Keyboard Shortcut** | `public/js/app.js` | `395` | `Ctrl+K` / `Cmd+K` calls `openQuickSearch()` when `!isSamAdmin()` |
| **Modal Markup** | `public/js/app.js` | `192–201` | `openQuickSearch()` mounts `uiModalHeader`, `<input id="qs-input" class="input">`, `<div id="qs-results">`, and `.modal-actions` Close button via `openModal()` |
| **Debounce & Filtering** | `public/js/app.js` | `202–239` | `scheduleQuickSearch(raw)` (120ms timer `window._qsDebounceTimer`, cancelled by `cancelPendingSearchRender()` in `utils.js:41`) → `runQuickSearch(raw)` searches 7 sources (News, Gift Codes, Events, Board Posts, Omar TV, Alliances, Wardens), slices top 12 hits, renders result rows |
| **Modal Container & Dirty Guard** | `public/js/core/ui.js` | `139–210, 231–237` | `openModal()` wraps content in `.modal-bg > .modal-card`; `uiModalHeader()` renders `.modal-header-bar`; lines `198` & `207` guard search inputs from triggering dirty-form confirmation |
| **Base & Mobile Styles** | `public/css/app.css` | `169–199, 213–219, 356–359, 486, 540–560, 954–969` | `.btn`, `.chip`, `.input`, `.modal-bg`, `.modal-card`, `.modal-header-bar`, `.modal-actions`, and `.qs-*` Quick Search layout rules |
| **Desktop 3D Overrides** | `public/css/desktop-3d.css` | `293–307, 363–373` | `.btn { position: relative; overflow: hidden; }` and `.btn:hover { transform: translateY(-2px); }` apply to generic `.btn` elements |
| **Mobile Native Overrides** | `public/css/mobile-native.css` | `645–676, 734–746` | Bottom-sheet `.modal-card` padding & 16px input font-size floor |
| **i18n Strings** | `public/js/core/i18n.js` & `public/locales/*.json` | `common.quickSearchTitle`, `common.searchPlaceholder`, `common.close` | Localized title, input placeholder, and close button label across 30 languages |

### Other Member-Side Inline Search Inputs (Secondary)
- **VIP Roster Filter & Search Bar:** `public/js/features/pages.js` lines `1013–1025` (`#roster-search-inp`, paired with 2 `<select>` dropdowns in a wrapping flex row).
- **Newsroom Search Bar:** `public/js/features/news.js` lines `170–179` (`#news-search-inp` inside `.news-filter-bar`, styled in `public/css/app.css` lines `723` & `754`).

---

## 4. Root-Cause Analysis of Member Quick Search Layout Issues

1. **Flex-Column Vertical Collapse & Overlapping Items (`app.js:196, 238`)**  
   `#qs-results` used `display: flex; flex-direction: column; max-height: 52dvh; overflow-y: auto; gap: 0.45rem;`, while its child `<button class="btn">` elements had **no `flex-shrink: 0`** and **no `width: 100%`**. When 12 results populated the container, default `flex-shrink: 1` compressed each button vertically below its content height, causing labels, chips, and neighboring rows to overflow and overlap onto each other.
2. **Broken Internal Row Alignment, Double Gap & Text Overflow (`app.js:238` + `app.css:170, 486`)**  
   - Each result button used generic `.btn` (`display: inline-flex; gap: 0.42rem;`) while the tag `<span class="chip">` also had inline `margin-right: 0.45rem` (creating uneven spacing).
   - The title `<span>` only had `overflow: hidden; text-overflow: ellipsis;` without `flex: 1 1 auto; min-width: 0;` or clean line wrapping/clamping.
   - On mobile (`<= 860px`), `.btn` forced `text-align: center; white-space: normal; overflow-wrap: anywhere;`, clashing with the row layout.
3. **Desktop Hover Lift Clipping (`desktop-3d.css:293–303`)**  
   Reusing `.btn` caused `transform: translateY(-2px)` on hover inside an `overflow-y: auto` container, clipping rows at the top scroll edge or visually bumping into adjacent rows.
4. **Cramped Modal Form Spacing & Sticky Footer Crowding (`app.js:194–198` + `app.css:554`)**  
   Missing dedicated `.qs-*` layout classes for search input spacing, scrollable list padding, and bottom clearance above the sticky `.modal-actions` bar on mobile bottom sheets.
5. **Minor Dirty-State ID Mismatch (`core/ui.js:198, 207`)**  
   The modal dirty-form filter checked `qs-inp` and `cmd-inp` instead of the actual IDs `qs-input` (`app.js:195`) and `cmd-pal-in` (`recovery.js:472`).
