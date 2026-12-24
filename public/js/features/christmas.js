// ---------------------------------------------------------------------------
// CELLBLOCK 201 · ROYAL WINTER WONDERLAND (SINGLE SIGNATURE 3D CHRISTMAS THEME)
// Real-time 3D crystalline snowfall, moonlit Northern Lights aurora, animated
// Santa sleigh & reindeer, interactive 3D glass Snow Globe with rotating pine
// tree + 3D gift boxes + fireworks, swaying desktop ornaments, draped fairy
// lights, live countdown tiles, and 1-line Christmas Day schedule lock.
// ---------------------------------------------------------------------------

// Production schedule: active strictly on Christmas Day (Dec 25 in local or Server Time UTC-02:00)
// and automatically cleans up all Christmas DOM & storage artifacts once Dec 25 ends.

const XMAS_STORAGE_KEY = "cb201_xmas_theme_v1";
const XMAS_TIP_DISMISS_KEY = "cb201_xmas_mob_tip_v1";
const XMAS_LEGACY_KEYS = ["cb201_xmas_theme_v1", "cb201_xmas_preset_v1", "cb201_xmas_autocycle_v1"];

let _xmasSkyRaf = 0;
let _xmasSkyResizeFn = null;
let _xmasTreeRaf = 0;
let _xmasCountdownTimer = 0;
let _xmasMidnightTimer = 0;
let _xmasLastWindowOpen = null;
let _xmasTiltBound = false;
let _xmasMouseWind = 0;

/** Check whether today is strictly Christmas Day (Dec 25 in Server Time UTC-02:00, anchored to Cloudflare serverNow). */
function isChristmasDayNow() {
  const nowMs = typeof cb201Now === "function" ? cb201Now() : Date.now();
  const stNow = new Date(nowMs - 2 * 3600 * 1000);
  return stNow.getUTCMonth() === 11 && stNow.getUTCDate() === 25;
}

/** Check whether we are currently inside the allowed Christmas activation window. */
function isChristmasWindowOpen() {
  return isChristmasDayNow();
}

/** Check whether the Christmas 3D theme is currently active. */
function isChristmasThemeActive() {
  if (!isChristmasWindowOpen()) return false;
  try {
    const saved = localStorage.getItem(XMAS_STORAGE_KEY);
    if (saved === "off") return false;
  } catch (e) {}
  return true;
}

function clearXmasCardTiltStyles() {
  _xmasMouseWind = 0;
  document.querySelectorAll(".xmas-tilting").forEach(el => {
    el.classList.remove("xmas-tilting");
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
    el.style.removeProperty("--mx");
    el.style.removeProperty("--my");
  });
}

/** Remove all lightweight mobile-injected Christmas SVG decorations cleanly. */
function clearMobileChristmasDecorations() {
  document.querySelectorAll(".xmas-mob-deco").forEach(el => el.remove());
  document.querySelectorAll(".xmas-mob-rank-1, .xmas-mob-rank-2, .xmas-mob-rank-3").forEach(el => {
    el.classList.remove("xmas-mob-rank-1", "xmas-mob-rank-2", "xmas-mob-rank-3");
  });
}

/** Purge all Christmas DOM nodes, canvases, timers, and stored flags once Christmas Day ends. */
function cleanupChristmasArtifacts() {
  stopXmas3DSky();
  stopXmas3DTree();
  clearXmasCardTiltStyles();
  clearMobileChristmasDecorations();
  if (_xmasCountdownTimer) { clearInterval(_xmasCountdownTimer); _xmasCountdownTimer = 0; }
  document.body.classList.remove("theme-christmas");
  document.body.removeAttribute("data-xmas-preset");
  document.querySelectorAll("#xmas-3d-sky, .xmas-garland, .xmas-hanging-ornaments, #xmas-mobile-desktop-tip, .xmas-3d-hero-wrap, .xmas-mob-hero-card, .xmas-page-banner").forEach(el => el.remove());
  if (typeof applyLiveSpriteImages === "function") applyLiveSpriteImages();
  try {
    XMAS_LEGACY_KEYS.forEach(k => localStorage.removeItem(k));
    sessionStorage.removeItem(XMAS_TIP_DISMISS_KEY);
  } catch (e) {}
}

/** Re-evaluate Christmas window when Cloudflare server time syncs or midnight crosses. */
function reconcileChristmasWindow() {
  const openNow = isChristmasWindowOpen();
  if (_xmasLastWindowOpen === null) {
    _xmasLastWindowOpen = openNow;
    if (!openNow) cleanupChristmasArtifacts();
    return;
  }
  if (openNow !== _xmasLastWindowOpen) {
    _xmasLastWindowOpen = openNow;
    if (!openNow) cleanupChristmasArtifacts();
    if (typeof render === "function") render();
  }
}

if (typeof window !== "undefined") {
  window.cb201OnServerTimeSynced = function () {
    reconcileChristmasWindow();
  };
}

/** Watch for midnight transition into Dec 25 (auto-activate) and into Dec 26 (auto-delete). */
function startXmasMidnightWatcher() {
  if (_xmasMidnightTimer) return;
  _xmasLastWindowOpen = isChristmasWindowOpen();
  _xmasMidnightTimer = setInterval(reconcileChristmasWindow, 60000);
}

/** Toggle between Royal Winter Wonderland Christmas Theme and Classic Cellblock 201 theme (Christmas Day only). */
function toggleChristmasTheme() {
  if (!isChristmasWindowOpen()) {
    cleanupChristmasArtifacts();
    return;
  }
  const next = !isChristmasThemeActive();
  try { localStorage.setItem(XMAS_STORAGE_KEY, next ? "on" : "off"); } catch (e) {}
  syncChristmasTheme(typeof ui !== "undefined" ? ui.route : "hub");
  if (typeof toast === "function") {
    toast(next ? "🎄 Royal Winter Wonderland Christmas Theme ON!" : "✨ Switched to Classic Cellblock 201 theme.");
  }
  if (typeof render === "function") render();
}

/** Check if the mobile desktop-recommendation banner was dismissed this session. */
function isXmasMobileTipDismissed() {
  try { return sessionStorage.getItem(XMAS_TIP_DISMISS_KEY) === "1"; } catch (e) { return false; }
}

function dismissXmasMobileTip() {
  try { sessionStorage.setItem(XMAS_TIP_DISMISS_KEY, "1"); } catch (e) {}
  const el = document.getElementById("xmas-mobile-desktop-tip");
  if (el) el.remove();
}

/** Return the draped fairy lights garland + subtle desktop corner hanging ornaments under the topbar. */
function renderXmasFairyLightsHtml() {
  if (!isChristmasThemeActive()) return "";
  const colors = ["ruby", "gold", "emerald", "ice"];
  const bulbs = [];
  for (let i = 0; i < 20; i++) {
    const c = colors[i % colors.length];
    const drop = Math.round(Math.sin((i / 19) * Math.PI * 4) * 2.5);
    bulbs.push(`<span class="xmas-bulb ${c}" style="--d:${(i % 6) * 0.28}s;--drop:${drop}px;"></span>`);
  }
  return `
    <div class="xmas-garland" aria-hidden="true">${bulbs.join("")}</div>
    <div class="xmas-hanging-ornaments" aria-hidden="true">
      <div class="xmas-bauble-wrap left-1"><span class="xmas-thread"></span><span class="xmas-bauble ruby"></span></div>
      <div class="xmas-bauble-wrap left-2"><span class="xmas-thread"></span><span class="xmas-bauble gold"></span></div>
      <div class="xmas-bauble-wrap right-1"><span class="xmas-thread"></span><span class="xmas-bauble gold"></span></div>
      <div class="xmas-bauble-wrap right-2"><span class="xmas-thread"></span><span class="xmas-bauble emerald"></span></div>
    </div>`;
}

/** Mobile now renders a native phone-first Christmas theme — no desktop-redirect banner needed. */
function renderXmasMobileDesktopTipHtml() {
  return "";
}

/** Compute live Christmas countdown parts anchored to Cloudflare server time (Server Time UTC-02:00). */
function getChristmasCountdownParts() {
  if (isChristmasDayNow()) return { isDay: true, d: "00", h: "00", m: "00", s: "00" };
  const nowMs = typeof cb201Now === "function" ? cb201Now() : Date.now();
  const stNow = new Date(nowMs - 2 * 3600 * 1000);
  const stYear = stNow.getUTCFullYear();
  let targetMs = Date.UTC(stYear, 11, 25, 2, 0, 0);
  if (nowMs >= targetMs) targetMs = Date.UTC(stYear + 1, 11, 25, 2, 0, 0);
  const diff = Math.max(0, targetMs - nowMs);
  const pad = (n) => String(Math.floor(n)).padStart(2, "0");
  return {
    isDay: false,
    d: pad(diff / 86400000),
    h: pad((diff % 86400000) / 3600000),
    m: pad((diff % 3600000) / 60000),
    s: pad((diff % 60000) / 1000)
  };
}

function updateXmasCountdownDom() {
  const cd = getChristmasCountdownParts();
  ["xmas-countdown-grid", "xmas-mob-countdown-grid"].forEach((id) => {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    if (cd.isDay) {
      wrap.innerHTML = `<div class="xmas-cd-celebrate">🎅 MERRY CHRISTMAS DAY · SERVER 201!</div>`;
      return;
    }
    const elD = wrap.querySelector("[data-cd='d']");
    const elH = wrap.querySelector("[data-cd='h']");
    const elM = wrap.querySelector("[data-cd='m']");
    const elS = wrap.querySelector("[data-cd='s']");
    if (elD) elD.textContent = cd.d;
    if (elH) elH.textContent = cd.h;
    if (elM) elM.textContent = cd.m;
    if (elS) elS.textContent = cd.s;
  });
}

/** Render the Hub's Christmas Showcase: Desktop 3D Snow Globe + Phone-Native Holiday Card. */
function renderXmasHubStageHtml() {
  if (!isChristmasThemeActive()) return "";
  const cd = getChristmasCountdownParts();
  const cdTiles = cd.isDay
    ? `<div class="xmas-cd-celebrate">🎅 MERRY CHRISTMAS DAY · SERVER 201!</div>`
    : `
      <div class="xmas-cd-tile"><strong data-cd="d">${cd.d}</strong><span>Days</span></div>
      <div class="xmas-cd-tile"><strong data-cd="h">${cd.h}</strong><span>Hours</span></div>
      <div class="xmas-cd-tile"><strong data-cd="m">${cd.m}</strong><span>Mins</span></div>
      <div class="xmas-cd-tile"><strong data-cd="s">${cd.s}</strong><span>Secs</span></div>
    `;
  return `
    <section class="xmas-mob-hero-card" aria-label="Christmas Winter Wonderland">
      <div class="xmas-mob-hero-top">
        <span class="xmas-festive-pill">❄️ Royal Winter Wonderland · 201</span>
        <span class="xmas-mob-hero-icon" aria-hidden="true">🎄</span>
      </div>
      <h2 class="xmas-mob-hero-title">Merry Christmas, Cellblock 201</h2>
      <div id="xmas-mob-countdown-grid" class="xmas-cd-grid xmas-mob-cd-grid" aria-label="Countdown to Christmas">${cdTiles}</div>
      <div class="xmas-mob-hero-actions">
        <button type="button" class="btn gold" onclick="navigate('vip')">🎁 VIP Roster</button>
        <button type="button" class="btn" onclick="toggleChristmasTheme()">✨ Classic Mode</button>
      </div>
    </section>
    <section class="xmas-3d-hero-wrap desk-only-grid" aria-label="Christmas 3D Winter Wonderland">
      <div class="xmas-3d-hero-copy">
        <div class="xmas-pill-row">
          <span class="xmas-festive-pill">❄️ Royal Winter Wonderland · Server 201</span>
          <span class="xmas-festive-pill ruby">✨ Christmas 3D Edition</span>
        </div>
        <h2 class="xmas-hero-headline">Merry Christmas, Cellblock 201</h2>
        <p class="xmas-hero-sub">Welcome to the Server 201 Holiday Gala. Hover across the 3D Glass Snow Globe to orbit the pine tree &amp; gifts, or click inside the dome to launch golden &amp; ruby starlight fireworks.</p>
        <div id="xmas-countdown-grid" class="xmas-cd-grid" aria-label="Countdown to Christmas">${cdTiles}</div>
        <div class="xmas-hero-actions">
          <button type="button" class="btn xmas-btn-ruby" onclick="triggerXmasTreeBurst()">🎆 Launch Fireworks</button>
          <button type="button" class="btn gold" onclick="navigate('vip')">🎁 Open VIP Roster</button>
          <button type="button" class="btn" onclick="toggleChristmasTheme()">✨ Classic Mode</button>
        </div>
      </div>
      <div class="xmas-3d-stage-card" id="xmas-tree-card" title="Hover to orbit 3D Snow Globe · Click for festive fireworks!">
        <canvas id="xmas-3d-tree-canvas" width="460" height="340"></canvas>
        <div class="xmas-stage-caption">❄️ Hover to Orbit 3D Snow Globe · Click Dome for Fireworks</div>
      </div>
    </section>`;
}

/** Render a rich, custom-styled Christmas Winter Gala header banner for each sub-page. */
function renderXmasPageAccentHtml(route) {
  if (!isChristmasThemeActive() || route === "hub") return "";
  const map = {
    news:      { ic: "📰", kicker: "Holiday Press", tag: "Christmas Special Edition", desc: "Festive Server 201 headlines, winter dispatches & alliance chronicles" },
    recent:    { ic: "✨", kicker: "Winter Feed", tag: "Holiday Recent Posts & Moments", desc: "Latest member profile photos, festive posters & live community board updates" },
    vip:       { ic: "👑", kicker: "Winter Gala", tag: "VIP Winter Roster & Combat Dossier", desc: "Tension's live T11 & 4★+ SSR roster under the Northern Lights" },
    alliances: { ic: "⚔️", kicker: "Frost Season", tag: "Winter War Room & Event Calendar", desc: "Server 201 alliance schedules, holiday timers & SvS preparation" },
    events:    { ic: "⚔️", kicker: "Frost Season", tag: "Winter War Room & Event Calendar", desc: "Server 201 alliance schedules, holiday timers & SvS preparation" },
    gallery:   { ic: "🖼️", kicker: "Hall of Legends", tag: "Winter Hall of Fame & Our People", desc: "Server 201 Wardens, commanders & festive community posters" },
    profile:   { ic: "🌟", kicker: "Winter Dossier", tag: "Member Profile · Holiday Edition", desc: "Alliance badge, bio, gallery highlights & Server 201 commendations" },
    arcade:    { ic: "🎮", kicker: "Holiday Carnival", tag: "Christmas Arcade & Courtroom", desc: "5 winter mini-games, Server 201 trivia & holiday challenges" },
    whoami:    { ic: "🎭", kicker: "Fireside Lounge", tag: "Christmas Riddle Lounge", desc: "Solve one-word riddles beneath the twinkling fairy lights" },
    board:     { ic: "📜", kicker: "Warm Hearth", tag: "Fireside Community Board", desc: "Server 201 rules, battle strategies & global multilingual chat" },
    omar:      { ic: "📺", kicker: "Holiday Theater", tag: "Omar TV Winter Showcase", desc: "Featured Server 201 battle replays, tips & community highlights" },
    migrate:   { ic: "🧳", kicker: "Winter Gate", tag: "Server 201 Holiday Migration", desc: "Join HAV, SoA, ROF & NBD for the new winter season" },
    inbox:     { ic: "🔔", kicker: "Holiday Mail", tag: "Personal Inbox & Alerts", desc: "Direct notices, submission updates & Server 201 seasonal dispatches" },
    help:      { ic: "❓", kicker: "Winter Concierge", tag: "Cellblock 201 Help Center", desc: "Guides, FAQs & quick answers for every Server 201 feature" },
    report:    { ic: "🛠️", kicker: "Warden Desk", tag: "Report an Issue · Holiday Support", desc: "Flag bugs or community concerns directly to Server 201 staff" },
    privacy:   { ic: "🔒", kicker: "Winter Charter", tag: "Privacy & Community Guidelines", desc: "How Cellblock 201 keeps member accounts, rosters & data safe" },
    admin:     { ic: "🛡️", kicker: "North Pole Desk", tag: "Server 201 Command Studio", desc: "Live site controls, announcements & holiday roster management" },
    notfound:  { ic: "🧭", kicker: "Snowbound Trail", tag: "Lost in the Winter Storm", desc: "This page wasn't found — head back to the Cellblock 201 Hub" }
  };
  const info = map[route];
  if (!info) return "";
  return `
    <div class="xmas-page-banner" data-xmas-page="${esc(route)}">
      <div class="xmas-pb-emblem" aria-hidden="true">${info.ic}</div>
      <div class="xmas-pb-body">
        <div class="xmas-pb-kicker">❄️ ${esc(info.kicker)} · Christmas Edition</div>
        <div class="xmas-pb-title">${esc(info.tag)}</div>
        <div class="xmas-pb-desc">${esc(info.desc)}</div>
      </div>
      <div class="xmas-pb-sparkle" aria-hidden="true">🎄</div>
    </div>`;
}

const _XMAS_MOB_SANTA_HAT = `<svg viewBox="0 0 64 50" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M10 34 C14 14, 34 4, 52 14 C46 18, 44 24, 48 34 Z" fill="#e11d48"/><path d="M12 32 C18 16, 33 9, 47 15" stroke="rgba(255,255,255,0.3)" stroke-width="2.2" stroke-linecap="round"/><rect x="6" y="31" width="44" height="11" rx="5.5" fill="#f8fafc"/><circle cx="53" cy="17" r="6.5" fill="#ffffff"/></svg>`;
const _XMAS_MOB_SNOW_CAP = `<svg viewBox="0 0 360 16" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M0 2.5 C28 0, 56 8, 92 4.5 C128 1, 162 9, 204 4.5 C244 0.5, 282 8, 318 4 C338 2, 350 5.5, 360 2.5 L360 0 L0 0 Z" fill="rgba(248,252,255,0.92)"/><path d="M0 3.2 C30 1, 58 8.8, 94 5.2 C130 1.8, 164 9.5, 206 5.2 C246 1.2, 284 8.6, 320 4.6 C340 2.6, 351 6, 360 3.2" stroke="rgba(186,230,253,0.75)" stroke-width="1.2" fill="none"/></svg>`;
const _XMAS_MOB_HOLLY = `<svg viewBox="0 0 48 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M24 20 C16 10, 6 12, 4 20 C10 24, 16 26, 24 22 Z" fill="#10b981" stroke="#a7f3d0" stroke-width="1"/><path d="M24 20 C32 10, 42 12, 44 20 C38 24, 32 26, 24 22 Z" fill="#059669" stroke="#a7f3d0" stroke-width="1"/><path d="M16 16 L24 4 L32 16 Z" fill="#f5c451" stroke="#fef08a" stroke-width="1"/><circle cx="24" cy="21" r="4" fill="#e11d48"/><circle cx="19" cy="23" r="3" fill="#f43f5e"/><circle cx="29" cy="23" r="3" fill="#f43f5e"/></svg>`;

let _xmasMobModalObs = null;

function _addMobXmasDeco(parent, cls, html) {
  if (!parent || parent.querySelector(":scope > ." + cls)) return;
  const span = document.createElement("span");
  span.className = "xmas-mob-deco " + cls;
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = html;
  parent.appendChild(span);
}

/** Inject lightweight, non-blocking Christmas SVG accents specifically for mobile/tablet (< 1024px). */
function decorateMobileChristmasDom() {
  if (!isChristmasThemeActive() || window.innerWidth >= 1024) {
    clearMobileChristmasDecorations();
    return;
  }
  const badge = document.querySelector(".topbar .brand-badge");
  if (badge) _addMobXmasDeco(badge, "xmas-mob-logo-hat", _XMAS_MOB_SANTA_HAT);

  document.querySelectorAll(".xmas-mob-hero-card, .mob-bento-hero, main .arcade-stage, #modal-root .modal-card, #confirm-root .confirm-card, .mob-sheet-card").forEach((el) => {
    if (el.offsetWidth > 0) _addMobXmasDeco(el, "xmas-mob-snow-cap", _XMAS_MOB_SNOW_CAP);
  });

  document.querySelectorAll("main .leader-card").forEach((el) => {
    _addMobXmasDeco(el, "xmas-mob-leader-crown", _XMAS_MOB_HOLLY);
  });

  document.querySelectorAll(".lb-row, .leaderboard-row, .rank-row").forEach((row, idx) => {
    if (idx === 0) row.classList.add("xmas-mob-rank-1");
    else if (idx === 1) row.classList.add("xmas-mob-rank-2");
    else if (idx === 2) row.classList.add("xmas-mob-rank-3");
  });

  if (!_xmasMobModalObs && typeof MutationObserver !== "undefined") {
    _xmasMobModalObs = new MutationObserver(() => {
      if (!isChristmasThemeActive() || window.innerWidth >= 1024) return;
      document.querySelectorAll("#modal-root .modal-card, #confirm-root .confirm-card, .mob-sheet-card").forEach((el) => {
        _addMobXmasDeco(el, "xmas-mob-snow-cap", _XMAS_MOB_SNOW_CAP);
      });
    });
    const modalRoot = document.getElementById("modal-root");
    const confirmRoot = document.getElementById("confirm-root");
    if (modalRoot) _xmasMobModalObs.observe(modalRoot, { childList: true, subtree: true });
    if (confirmRoot) _xmasMobModalObs.observe(confirmRoot, { childList: true, subtree: true });
  }
}

/** Sync body classes, route attribute, 3D sky, 3D snow globe, live countdown, and mobile/desktop decorations. */
function syncChristmasTheme(route) {
  startXmasMidnightWatcher();
  document.body.setAttribute("data-route", String(route || "hub"));
  if (!isChristmasWindowOpen()) {
    cleanupChristmasArtifacts();
    return;
  }
  const active = isChristmasThemeActive();
  document.body.classList.toggle("theme-christmas", active);
  document.body.removeAttribute("data-xmas-preset");

  if (!active) {
    stopXmas3DSky();
    stopXmas3DTree();
    clearXmasCardTiltStyles();
    clearMobileChristmasDecorations();
    if (_xmasCountdownTimer) { clearInterval(_xmasCountdownTimer); _xmasCountdownTimer = 0; }
    if (typeof applyLiveSpriteImages === "function") applyLiveSpriteImages();
    return;
  }
  if (typeof applyLiveSpriteImages === "function") applyLiveSpriteImages();
  startXmas3DSky();
  startXmas3DTree();
  bindXmasCard3DTilt();
  decorateMobileChristmasDom();
  if (!_xmasCountdownTimer) {
    _xmasCountdownTimer = setInterval(updateXmasCountdownDom, 1000);
  }
  updateXmasCountdownDom();
}

// ---------------------------------------------------------------------------
// 1. FULL-SCREEN 3D WINTER NIGHT SKY: MOON, AURORA, CRYSTAL SNOW & SANTA SLEIGH
// ---------------------------------------------------------------------------
function ensureXmasSkyCanvas() {
  let cv = document.getElementById("xmas-3d-sky");
  if (!cv) {
    cv = document.createElement("canvas");
    cv.id = "xmas-3d-sky";
    cv.setAttribute("aria-hidden", "true");
    document.body.insertBefore(cv, document.body.firstChild);
  }
  return cv;
}

function stopXmas3DSky() {
  if (_xmasSkyRaf) { cancelAnimationFrame(_xmasSkyRaf); _xmasSkyRaf = 0; }
  if (_xmasSkyResizeFn) { window.removeEventListener("resize", _xmasSkyResizeFn); _xmasSkyResizeFn = null; }
  _xmasMouseWind = 0;
  const cv = document.getElementById("xmas-3d-sky");
  if (cv) cv.remove();
}

function drawCrystallineSnowflake(ctx, x, y, r, rot, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = `rgba(238, 248, 255, ${alpha.toFixed(2)})`;
  ctx.lineWidth = Math.max(0.75, r * 0.14);
  ctx.lineCap = "round";
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    const b1 = -r * 0.5;
    const b2 = -r * 0.78;
    const bl = r * 0.3;
    ctx.moveTo(0, b1); ctx.lineTo(-bl, b1 - bl * 0.72);
    ctx.moveTo(0, b1); ctx.lineTo(bl, b1 - bl * 0.72);
    ctx.moveTo(0, b2); ctx.lineTo(-bl * 0.65, b2 - bl * 0.5);
    ctx.moveTo(0, b2); ctx.lineTo(bl * 0.65, b2 - bl * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function startXmas3DSky() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = ensureXmasSkyCanvas();
  if (_xmasSkyRaf) return;
  const ctx = cv.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, flakes = [], stars = [], bokeh = [], sleighTrail = [], t = 0, lastFrame = 0;
  let sleigh = { x: -160, y: 105, active: false, cooldown: 110 };

  function resize() {
    w = cv.width = window.innerWidth;
    h = cv.height = window.innerHeight;
    const isSmallMob = w <= 360;
    const isMob = w <= 768;
    const flakeCount = isSmallMob ? 12 : isMob ? 18 : 62;
    const starCount = isSmallMob ? 12 : isMob ? 18 : 54;
    const bokehCount = isSmallMob ? 3 : isMob ? 5 : 14;
    flakes = Array.from({ length: flakeCount }, (_, idx) => ({
      x: (Math.random() - 0.5) * w * 1.65,
      y: (Math.random() - 0.5) * h * 1.65,
      z: Math.random() * 920 + 85,
      vy: (isMob ? 0.28 : 0.34) + Math.random() * (isMob ? 0.65 : 0.85),
      sway: Math.random() * Math.PI * 2,
      swaySpd: 0.007 + Math.random() * 0.014,
      rot: Math.random() * Math.PI * 2,
      rotSpd: (Math.random() - 0.5) * 0.022,
      crystal: Math.random() < (isMob ? 0.16 : 0.18),
      gold: idx % 10 === 0
    }));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.48,
      r: 0.6 + Math.random() * (isMob ? 1.15 : 1.35),
      phase: Math.random() * Math.PI * 2,
      spd: 0.015 + Math.random() * 0.03
    }));
    const bokehPalette = ["rgba(245,211,135,", "rgba(225,29,72,", "rgba(52,211,153,", "rgba(186,230,253,"];
    bokeh = Array.from({ length: bokehCount }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 14 + Math.random() * (isMob ? 20 : 52),
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.05 - Math.random() * 0.12,
      phase: Math.random() * Math.PI * 2,
      col: bokehPalette[i % bokehPalette.length]
    }));
    if (typeof decorateMobileChristmasDom === "function") decorateMobileChristmasDom();
  }
  resize();
  if (_xmasSkyResizeFn) window.removeEventListener("resize", _xmasSkyResizeFn);
  _xmasSkyResizeFn = resize;
  window.addEventListener("resize", resize);

  function isMobileArcadePlaying() {
    if (typeof ui !== "undefined" && ui.route === "arcade" && document.querySelector("main .arcade-stage canvas, main .mem-board, main .whack-grid")) {
      return true;
    }
    const modal = document.getElementById("modal-root");
    return Boolean(modal && modal.querySelector("canvas, .mem-board, .whack-grid"));
  }

  function frame(now) {
    if (!document.body.classList.contains("theme-christmas")) {
      if (_xmasSkyResizeFn === resize) { window.removeEventListener("resize", resize); _xmasSkyResizeFn = null; }
      _xmasSkyRaf = 0;
      return;
    }
    _xmasSkyRaf = requestAnimationFrame(frame);
    const minGap = w <= 768 ? 44 : 26;
    if (document.hidden || (now - lastFrame) < minGap) return;
    lastFrame = now;
    if (isMobileArcadePlaying()) {
      ctx.clearRect(0, 0, w, h);
      return;
    }
    t += 0.012;

    ctx.clearRect(0, 0, w, h);

    // 1. Twinkling polar starfield
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      st.phase += st.spd;
      const a = 0.16 + 0.42 * (0.5 + 0.5 * Math.sin(st.phase));
      ctx.fillStyle = `rgba(255, 249, 232, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Luminous Winter Moon (scaled down delicately on phones)
    const isMobSky = w <= 768;
    const mx = isMobSky ? w - 46 : w - 125;
    const my = isMobSky ? 88 : 128;
    const haloR = isMobSky ? 56 : 130;
    const moonR = isMobSky ? 11 : 24;
    const moonHalo = ctx.createRadialGradient(mx, my, isMobSky ? 5 : 12, mx, my, haloR);
    moonHalo.addColorStop(0, isMobSky ? "rgba(255, 248, 224, 0.18)" : "rgba(255, 248, 224, 0.24)");
    moonHalo.addColorStop(0.45, "rgba(245, 211, 135, 0.08)");
    moonHalo.addColorStop(1, "rgba(9, 11, 16, 0)");
    ctx.fillStyle = moonHalo;
    ctx.beginPath(); ctx.arc(mx, my, haloR, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = isMobSky ? "rgba(255, 250, 235, 0.26)" : "rgba(255, 250, 235, 0.38)";
    ctx.beginPath(); ctx.arc(mx, my, moonR, 0, Math.PI * 2); ctx.fill();

    // 3. Flowing Northern Lights Aurora curtains (full on desktop, gentle top veil on mobile)
    if (w > 768) {
      const a1 = ctx.createRadialGradient(w * (0.22 + 0.09 * Math.sin(t * 0.45)), h * 0.11, 20, w * 0.22, h * 0.11, w * 0.55);
      a1.addColorStop(0, "rgba(16, 185, 129, 0.13)");
      a1.addColorStop(0.55, "rgba(52, 211, 153, 0.05)");
      a1.addColorStop(1, "rgba(5, 10, 20, 0)");
      ctx.fillStyle = a1;
      ctx.fillRect(0, 0, w, h);

      const a2 = ctx.createRadialGradient(w * (0.78 + 0.07 * Math.cos(t * 0.38)), h * 0.16, 20, w * 0.78, h * 0.16, w * 0.5);
      a2.addColorStop(0, "rgba(230, 184, 92, 0.11)");
      a2.addColorStop(0.5, "rgba(225, 29, 72, 0.05)");
      a2.addColorStop(1, "rgba(5, 10, 20, 0)");
      ctx.fillStyle = a2;
      ctx.fillRect(0, 0, w, h);
    } else {
      const mobAurora = ctx.createLinearGradient(0, 0, w, h * 0.22);
      const shift = 0.5 + 0.14 * Math.sin(t * 0.5);
      mobAurora.addColorStop(0, "rgba(16, 185, 129, 0.07)");
      mobAurora.addColorStop(shift, "rgba(125, 211, 252, 0.065)");
      mobAurora.addColorStop(1, "rgba(225, 29, 72, 0.055)");
      ctx.fillStyle = mobAurora;
      ctx.fillRect(0, 0, w, h * 0.22);
    }

    // 4. Soft warm bokeh lights drifting upward
    for (let i = 0; i < bokeh.length; i++) {
      const b = bokeh[i];
      b.x += b.vx; b.y += b.vy; b.phase += 0.02;
      if (b.y < -b.r * 2) { b.y = h + b.r * 2; b.x = Math.random() * w; }
      if (b.x < -b.r * 2) b.x = w + b.r;
      if (b.x > w + b.r * 2) b.x = -b.r;
      const a = 0.04 + 0.045 * Math.sin(b.phase);
      const rg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      rg.addColorStop(0, b.col + (a * 1.4).toFixed(3) + ")");
      rg.addColorStop(1, b.col + "0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }

    // 5. Santa's Sleigh & 4 Reindeer gliding across the moonlit sky (desktop)
    if (w > 860) {
      if (!sleigh.active) {
        sleigh.cooldown--;
        if (sleigh.cooldown <= 0) {
          sleigh.active = true;
          sleigh.x = -140;
          sleigh.y = 82 + Math.random() * Math.min(130, h * 0.15);
        }
      } else {
        sleigh.x += 2.3;
        const sy = sleigh.y + Math.sin(sleigh.x * 0.013) * 14;
        if (Math.random() < 0.78) {
          sleighTrail.push({
            x: sleigh.x - 14 + (Math.random() - 0.5) * 8,
            y: sy + (Math.random() - 0.5) * 6,
            vx: -0.6 - Math.random() * 0.75,
            vy: 0.14 + Math.random() * 0.42,
            r: 1.2 + Math.random() * 2.0,
            life: 1
          });
        }
        ctx.save();
        ctx.translate(sleigh.x, sy);
        ctx.fillStyle = "#fde68a";
        ctx.shadowColor = "#fde68a";
        ctx.shadowBlur = 14;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(-20, 4); ctx.quadraticCurveTo(-8, 9, 8, 4); ctx.lineTo(11, -3); ctx.lineTo(-16, -3); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(54, -3); ctx.stroke();
        for (let r = 0; r < 4; r++) {
          const rx = 18 + r * 12;
          const ry = -2 + Math.sin(t * 14 + r * 1.4) * 2.3;
          ctx.beginPath(); ctx.ellipse(rx, ry, 4.3, 2.2, -0.15, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#ff4d6d";
        ctx.shadowColor = "#ff4d6d";
        ctx.beginPath(); ctx.arc(59, -3, 2.0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (sleigh.x > w + 160) {
          sleigh.active = false;
          sleigh.cooldown = 340 + Math.floor(Math.random() * 220);
        }
      }
      for (let i = sleighTrail.length - 1; i >= 0; i--) {
        const p = sleighTrail[i];
        p.x += p.vx; p.y += p.vy; p.life -= 0.022;
        if (p.life <= 0) { sleighTrail.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = p.life * 0.72;
        ctx.fillStyle = "#fef08a";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 6. 3D perspective snowfall (with branched 6-point crystal flakes + gentle mouse wind)
    const cx = w * 0.5, cy = h * 0.5, fov = 420;
    const wind = Math.sin(t * 0.6) * 0.58 + _xmasMouseWind * 0.85;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.sway += f.swaySpd;
      f.rot += f.rotSpd;
      f.y += f.vy * (1.2 + (1000 - f.z) / 860);
      f.x += Math.sin(f.sway) * 0.48 + wind;
      f.z -= 0.74;
      if (f.z < 70 || f.y > h * 0.96) {
        f.z = 850 + Math.random() * 250;
        f.x = (Math.random() - 0.5) * w * 1.65;
        f.y = -h * 0.85 - Math.random() * 140;
      }
      const scale = fov / f.z;
      const sx = cx + f.x * scale;
      const sy = cy + f.y * scale;
      if (sx < -26 || sx > w + 26 || sy < -26 || sy > h + 26) continue;
      const radius = Math.max(0.75, Math.min(3.8, 1.85 * scale));
      const alpha = Math.max(0.14, Math.min(0.62, scale * 0.68));

      if (f.crystal && radius > 2.1) {
        drawCrystallineSnowflake(ctx, sx, sy, radius * 1.65, f.rot, alpha * 0.78);
      } else if (f.gold) {
        ctx.fillStyle = `rgba(254, 240, 138, ${(alpha * 0.82).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, radius * 0.88, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(246, 251, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  _xmasSkyRaf = requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// 2. INTERACTIVE 3D GLASS SNOW GLOBE: ROTATING TREE, 3D GIFTS & FIREWORKS
// ---------------------------------------------------------------------------
let _xmasTreeBurst = [];
let _xmasTreePointer = { tx: 0, ty: 0, rx: 0, ry: 0 };

function triggerXmasTreeBurst() {
  const colors = ["#fde047", "#ff4d6d", "#34d399", "#7dd3fc", "#fff7d6", "#fb7185"];
  for (let i = 0; i < 64; i++) {
    const ang = Math.random() * Math.PI * 2;
    const elev = (Math.random() - 0.5) * Math.PI;
    const spd = 1.6 + Math.random() * 3.8;
    _xmasTreeBurst.push({
      x: 0, y: -38 + (Math.random() - 0.5) * 44, z: 0,
      vx: Math.cos(ang) * Math.cos(elev) * spd,
      vy: Math.sin(elev) * spd - 0.7,
      vz: Math.sin(ang) * Math.cos(elev) * spd,
      life: 1,
      col: colors[i % colors.length]
    });
  }
}

function stopXmas3DTree() {
  if (_xmasTreeRaf) { cancelAnimationFrame(_xmasTreeRaf); _xmasTreeRaf = 0; }
  _xmasTreeBurst = [];
}

function startXmas3DTree() {
  stopXmas3DTree();
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.getElementById("xmas-3d-tree-canvas");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = 460, cssH = 340;
  cv.width = cssW * dpr;
  cv.height = cssH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const points = [];
  const treeHeight = 185;
  const baseY = 76;

  // 1. Lush 340-point Alpine Pine Tree (with frosted snow-dusted outer tips)
  for (let i = 0; i < 340; i++) {
    const p = i / 339;
    const angle = p * Math.PI * 26;
    const wave = 0.84 + 0.16 * Math.sin(p * 38);
    const r = p * 74 * wave;
    points.push({
      x: Math.cos(angle) * r,
      y: baseY - (1 - p) * treeHeight,
      z: Math.sin(angle) * r,
      kind: (i % 7 === 0 && p > 0.18) ? "frost" : "pine",
      size: 1.8 + p * 2.1,
      phase: i * 0.23
    });
  }
  // 2. Dual-helix Champagne Gold Tinsel Ribbons (120 nodes)
  for (let helix = 0; helix < 2; helix++) {
    for (let i = 0; i < 60; i++) {
      const p = i / 59;
      const angle = p * Math.PI * 10 + helix * Math.PI;
      const r = p * 78 + 2.5;
      points.push({
        x: Math.cos(angle) * r,
        y: baseY - (1 - p) * treeHeight + 2,
        z: Math.sin(angle) * r,
        kind: "ribbon",
        size: 2.2,
        phase: i * 0.35 + helix
      });
    }
  }
  // 3. 60 Luminous 3D Glass Ornaments (Ruby, Gold, Emerald, Crystal Ice)
  const ornCols = ["#ff4d6d", "#ffd166", "#34d399", "#7dd3fc", "#fb7185", "#fde047"];
  for (let i = 0; i < 60; i++) {
    const p = 0.12 + (i / 60) * 0.84;
    const angle = i * 2.39996;
    const r = p * 73 + 3.5;
    points.push({
      x: Math.cos(angle) * r,
      y: baseY - (1 - p) * treeHeight,
      z: Math.sin(angle) * r,
      kind: "ornament",
      col: ornCols[i % ornCols.length],
      size: 4.1,
      phase: i * 0.65
    });
  }
  // 4. 5 Miniature 3D Wrapped Christmas Gift Boxes around the snowy base
  const giftColors = [
    { box: "#e11d48", bow: "#fde047" },
    { box: "#059669", bow: "#fff4cc" },
    { box: "#d97706", bow: "#ff4d6d" },
    { box: "#2563eb", bow: "#fde047" },
    { box: "#9f1239", bow: "#f5d387" }
  ];
  for (let g = 0; g < 5; g++) {
    const ang = (g / 5) * Math.PI * 2 + 0.4;
    const rad = 46 + (g % 2) * 14;
    points.push({
      x: Math.cos(ang) * rad,
      y: baseY + 6,
      z: Math.sin(ang) * rad,
      kind: "gift",
      box: giftColors[g].box,
      bow: giftColors[g].bow,
      size: 9.5 + (g % 2) * 2.5
    });
  }
  // 5. Swirling Snow inside the Glass Dome
  const globeSnow = Array.from({ length: 58 }, () => ({
    x: (Math.random() - 0.5) * 230,
    y: (Math.random() - 0.5) * 220,
    z: (Math.random() - 0.5) * 180,
    vy: 0.35 + Math.random() * 0.65
  }));

  const card = document.getElementById("xmas-tree-card");
  if (card && !card.dataset.bound) {
    card.dataset.bound = "1";
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      _xmasTreePointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 1.05;
      _xmasTreePointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.45;
    });
    card.addEventListener("mouseleave", () => {
      _xmasTreePointer.tx = 0; _xmasTreePointer.ty = 0;
    });
    card.addEventListener("click", () => {
      triggerXmasTreeBurst();
    });
  }

  let spin = 0, lastTs = 0;
  const domeCx = cssW * 0.5, domeCy = cssH * 0.48, domeR = 138;

  function project(x, y, z, rotY, rotX) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const fov = 360;
    const scale = fov / (fov + z2 + 120);
    return { sx: domeCx + x1 * scale, sy: domeCy + 14 + y2 * scale, z: z2, scale };
  }

  function drawStar(cx, cy, r, glow, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    // Rotating golden starlight rays
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = `rgba(255, 240, 160, ${(0.42 * glow).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(-r * 2.4, 0); ctx.lineTo(r * 2.4, 0); ctx.stroke();
    }
    ctx.restore();

    const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 3.5);
    halo.addColorStop(0, `rgba(255, 248, 180, ${(0.92 * glow).toFixed(2)})`);
    halo.addColorStop(0.5, `rgba(230, 184, 92, ${(0.4 * glow).toFixed(2)})`);
    halo.addColorStop(1, "rgba(230, 184, 92, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, r * 3.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#fff9d2";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.44;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function loop(now) {
    if (!cv.isConnected || !document.body.classList.contains("theme-christmas")) {
      _xmasTreeRaf = 0;
      return;
    }
    _xmasTreeRaf = requestAnimationFrame(loop);
    if (document.hidden || (now - lastTs) < 24) return;
    lastTs = now;
    spin += 0.011;
    _xmasTreePointer.rx += (_xmasTreePointer.tx - _xmasTreePointer.rx) * 0.08;
    _xmasTreePointer.ry += (_xmasTreePointer.ty - _xmasTreePointer.ry) * 0.08;

    const rotY = spin + _xmasTreePointer.rx;
    const rotX = -0.14 + _xmasTreePointer.ry;

    ctx.clearRect(0, 0, cssW, cssH);

    // 1. Snow Globe Inner Night Backdrop (clipped to spherical glass dome)
    ctx.save();
    ctx.beginPath();
    ctx.arc(domeCx, domeCy, domeR, 0, Math.PI * 2);
    ctx.clip();

    const domeBg = ctx.createRadialGradient(domeCx, domeCy - 20, 16, domeCx, domeCy, domeR);
    domeBg.addColorStop(0, "rgba(18, 52, 62, 0.72)");
    domeBg.addColorStop(0.55, "rgba(10, 22, 38, 0.84)");
    domeBg.addColorStop(1, "rgba(5, 10, 20, 0.95)");
    ctx.fillStyle = domeBg;
    ctx.fillRect(domeCx - domeR, domeCy - domeR, domeR * 2, domeR * 2);

    // Snowy floor mound inside the dome
    const snowMound = ctx.createRadialGradient(domeCx, domeCy + 98, 12, domeCx, domeCy + 115, 130);
    snowMound.addColorStop(0, "rgba(248, 252, 255, 0.85)");
    snowMound.addColorStop(0.55, "rgba(186, 224, 245, 0.42)");
    snowMound.addColorStop(1, "rgba(14, 30, 50, 0)");
    ctx.fillStyle = snowMound;
    ctx.beginPath();
    ctx.ellipse(domeCx, domeCy + 98, 122, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Project and depth-sort all 3D tree, ornament, ribbon, and gift nodes
    const renderList = [];
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const pr = project(pt.x, pt.y, pt.z, rotY, rotX);
      renderList.push({ pt, pr });
    }
    renderList.sort((a, b) => b.pr.z - a.pr.z);

    for (let i = 0; i < renderList.length; i++) {
      const { pt, pr } = renderList[i];
      const r = Math.max(0.8, pt.size * pr.scale);
      const depthAlpha = Math.max(0.28, Math.min(1, (165 - pr.z) / 245));
      if (pt.kind === "pine") {
        const gShade = Math.round(132 + 82 * depthAlpha);
        ctx.fillStyle = `rgba(26, ${gShade}, 102, ${(depthAlpha * 0.92).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === "frost") {
        ctx.fillStyle = `rgba(226, 244, 255, ${(depthAlpha * 0.88).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(pr.sx, pr.sy, r * 0.95, 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === "ribbon") {
        const tw = 0.65 + 0.35 * Math.sin(spin * 5 + pt.phase);
        ctx.fillStyle = `rgba(250, 224, 152, ${(depthAlpha * tw).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === "gift") {
        const s = Math.max(5, pt.size * pr.scale);
        ctx.save();
        ctx.globalAlpha = Math.min(1, depthAlpha + 0.15);
        ctx.fillStyle = pt.box;
        ctx.fillRect(pr.sx - s * 0.5, pr.sy - s * 0.5, s, s * 0.82);
        // Gold ribbon cross on gift box
        ctx.fillStyle = pt.bow;
        ctx.fillRect(pr.sx - s * 0.11, pr.sy - s * 0.5, s * 0.22, s * 0.82);
        ctx.fillRect(pr.sx - s * 0.5, pr.sy - s * 0.18, s, s * 0.2);
        ctx.restore();
      } else {
        const tw = 0.72 + 0.28 * Math.sin(spin * 6 + pt.phase);
        ctx.save();
        ctx.globalAlpha = depthAlpha * tw;
        ctx.fillStyle = pt.col;
        ctx.shadowColor = pt.col;
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.beginPath(); ctx.arc(pr.sx - r * 0.3, pr.sy - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 3D Bethlehem Star Topper
    const starPos = project(0, baseY - treeHeight - 10, 0, rotY, rotX);
    drawStar(starPos.sx, starPos.sy, 11.5 * starPos.scale, 0.85 + 0.15 * Math.sin(spin * 6), spin * 1.4);

    // Swirling snow inside the dome
    for (let i = 0; i < globeSnow.length; i++) {
      const s = globeSnow[i];
      s.y += s.vy;
      if (s.y > 110) { s.y = -125; s.x = (Math.random() - 0.5) * 230; }
      const pr = project(s.x, s.y, s.z, rotY * 0.45, rotX);
      ctx.fillStyle = `rgba(244, 250, 255, ${(0.38 + 0.48 * pr.scale).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(pr.sx, pr.sy, Math.max(0.8, 1.85 * pr.scale), 0, Math.PI * 2); ctx.fill();
    }

    // Firework burst particles inside the dome
    for (let i = _xmasTreeBurst.length - 1; i >= 0; i--) {
      const b = _xmasTreeBurst[i];
      b.x += b.vx; b.y += b.vy; b.z += b.vz;
      b.vy += 0.048;
      b.life -= 0.019;
      if (b.life <= 0) { _xmasTreeBurst.splice(i, 1); continue; }
      const pr = project(b.x, b.y, b.z, rotY, rotX);
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.col;
      ctx.shadowColor = b.col;
      ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(pr.sx, pr.sy, Math.max(1, 3.3 * b.life * pr.scale), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore(); // End dome clip

    // 2. Realistic Curved Glass Dome Rim & Specular Reflection Arc
    ctx.save();
    ctx.strokeStyle = "rgba(220, 240, 255, 0.34)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(domeCx, domeCy, domeR, 0, Math.PI * 2); ctx.stroke();

    // Left glass highlight crescent
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(domeCx, domeCy, domeR - 9, Math.PI * 1.08, Math.PI * 1.42);
    ctx.stroke();

    // 3. Royal Gilded Snow Globe Pedestal Base
    const pedY = domeCy + domeR - 18;
    const pedGrad = ctx.createLinearGradient(domeCx - 96, pedY, domeCx + 96, pedY);
    pedGrad.addColorStop(0, "#4a1525");
    pedGrad.addColorStop(0.22, "#9f1239");
    pedGrad.addColorStop(0.5, "#72162e");
    pedGrad.addColorStop(0.78, "#9f1239");
    pedGrad.addColorStop(1, "#3b0f1c");
    ctx.fillStyle = pedGrad;
    ctx.beginPath();
    ctx.moveTo(domeCx - 82, pedY);
    ctx.lineTo(domeCx + 82, pedY);
    ctx.lineTo(domeCx + 98, pedY + 34);
    ctx.lineTo(domeCx - 98, pedY + 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 211, 135, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Engraved Gold Plaque on pedestal
    ctx.fillStyle = "#f5d387";
    ctx.font = "700 10px 'Cinzel', Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SERVER 201 · CHRISTMAS", domeCx, pedY + 21);
    ctx.restore();
  }
  _xmasTreeRaf = requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// 3. DESKTOP CSS 3D PERSPECTIVE CARD TILT + GENTLE SNOW WIND (DELEGATED)
// ---------------------------------------------------------------------------
function bindXmasCard3DTilt() {
  if (_xmasTiltBound) return;
  _xmasTiltBound = true;
  const SEL = ".card, .news-card, .alliance-card, .warden-card, .game-card";
  let activeCard = null;

  document.addEventListener("mousemove", (e) => {
    if (!document.body.classList.contains("theme-christmas") || window.innerWidth <= 900) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    _xmasMouseWind = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 1.4;
    const target = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (activeCard && activeCard !== target) {
      activeCard.classList.remove("xmas-tilting");
      activeCard.style.removeProperty("--rx");
      activeCard.style.removeProperty("--ry");
      activeCard = null;
    }
    if (!target || target.closest(".modal-bg, .modal-card, .hub-layout")) return;
    activeCard = target;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = ((0.5 - py) * 7.5).toFixed(2);
    const ry = ((px - 0.5) * 9.0).toFixed(2);
    target.classList.add("xmas-tilting");
    target.style.setProperty("--rx", `${rx}deg`);
    target.style.setProperty("--ry", `${ry}deg`);
    target.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    target.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  }, { passive: true });

  document.addEventListener("mouseleave", () => {
    _xmasMouseWind = 0;
    if (activeCard) {
      activeCard.classList.remove("xmas-tilting");
      activeCard = null;
    }
  });
}
