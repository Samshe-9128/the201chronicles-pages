// ---------------------------------------------------------------------------
// CELLBLOCK 201 · DESKTOP-ONLY CHRISTMAS & ICY WINTER FX (>= 1024px)
// Strict desktop isolation via matchMedia('(min-width: 1024px)'), toggleable
// via body.christmas-theme & window.toggleDesktopChristmasTheme(force).
// Mobile (< 1024px) is 100% untouched.
// ---------------------------------------------------------------------------
(function () {
  "use strict";

  const DESK_MQ = window.matchMedia("(min-width: 1024px)");
  const REDUCED_MQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const STORAGE_KEY = "cb201_desk_xmas_v1";

  // Global kill-switch: set window.CB201_DESKTOP_XMAS = false after the season
  if (typeof window.CB201_DESKTOP_XMAS === "undefined") {
    window.CB201_DESKTOP_XMAS = true;
  }

  let active = false;
  let snowCanvas = null;
  let snowCtx = null;
  let snowRaf = 0;
  let flakes = [];
  let windTarget = 0;
  let windCurrent = 0;
  let domObserver = null;
  let modalObserver = null;
  let decorateScheduled = false;

  // --- Handcrafted Inline SVG Assets (Crisp at any DPI, pointer-events: none) ---
  const SVG_SANTA_HAT = `
    <svg viewBox="0 0 64 50" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M10 34 C14 14, 34 4, 52 14 C46 18, 44 24, 48 34 Z" fill="url(#xHatRed)"/>
      <path d="M12 32 C18 16, 33 9, 47 15" stroke="rgba(255,255,255,0.28)" stroke-width="2" stroke-linecap="round"/>
      <rect x="6" y="31" width="44" height="11" rx="5.5" fill="url(#xHatFur)"/>
      <circle cx="53" cy="17" r="6.5" fill="#f8fafc"/>
      <circle cx="51.5" cy="15.5" r="2.2" fill="#e0f2fe"/>
      <defs>
        <linearGradient id="xHatRed" x1="10" y1="8" x2="50" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="45%" stop-color="#e11d48"/>
          <stop offset="100%" stop-color="#9f1239"/>
        </linearGradient>
        <linearGradient id="xHatFur" x1="6" y1="31" x2="6" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#dbeafe"/>
        </linearGradient>
      </defs>
    </svg>`;

  // Unused mascot SVG overlays removed — Ducky and BOD now use native Christmas artwork (ducky-xmas.png / bod-xmas.jpg)

  const SVG_HOLLY_CROWN = `
    <svg viewBox="0 0 48 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M24 20 C16 10, 6 12, 4 20 C10 24, 16 26, 24 22 Z" fill="#10b981" stroke="#a7f3d0" stroke-width="1"/>
      <path d="M24 20 C32 10, 42 12, 44 20 C38 24, 32 26, 24 22 Z" fill="#059669" stroke="#a7f3d0" stroke-width="1"/>
      <path d="M16 16 L24 4 L32 16 Z" fill="#f5c451" stroke="#fef08a" stroke-width="1"/>
      <circle cx="24" cy="21" r="4" fill="#e11d48"/>
      <circle cx="19" cy="23" r="3.2" fill="#f43f5e"/>
      <circle cx="29" cy="23" r="3.2" fill="#f43f5e"/>
      <circle cx="23" cy="19.5" r="1.2" fill="#fff"/>
    </svg>`;

  const SVG_RANK_1 = `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 17 L6 8 L12 12 L18 8 L20 17 Z" fill="#f5c451" stroke="#fef08a" stroke-width="1.2"/>
      <circle cx="12" cy="6" r="2.2" fill="#e11d48"/>
      <rect x="4" y="17" width="16" height="3" rx="1.5" fill="#f8fafc"/>
    </svg>`;

  const SVG_RANK_2 = `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 3 V21 M3 12 H21 M5.6 5.6 L18.4 18.4 M18.4 5.6 L5.6 18.4" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
      <circle cx="12" cy="12" r="2.5" fill="#7dd3fc"/>
    </svg>`;

  const SVG_RANK_3 = `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 3 L14.6 9.2 L21 10 L16.2 14.3 L17.6 20.8 L12 17.4 L6.4 20.8 L7.8 14.3 L3 10 L9.4 9.2 Z" fill="#7dd3fc" stroke="#e0f2fe" stroke-width="1.1"/>
    </svg>`;

  function buildSnowCapSvg(withIcicles) {
    const icicles = withIcicles
      ? `<path d="M36 9 L39 20 L42 9 M118 8 L120.5 17 L123 8 M210 9 L213 21 L216 9 M312 8 L314.5 16 L317 8 M364 9 L366.5 18 L369 9" fill="rgba(224,242,254,0.86)"/><path d="M38.5 9.5 L39 17 M212.5 9.5 L213 18 M366 9.5 L366.5 15.5" stroke="rgba(255,255,255,0.92)" stroke-width="0.9" stroke-linecap="round"/>`
      : "";
    return `
      <svg viewBox="0 0 400 22" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M0 3 C28 0, 58 10, 96 6 C132 2, 168 11, 212 6 C256 1, 294 10, 336 5 C364 2, 384 7, 400 3 L400 0 L0 0 Z" fill="rgba(248,252,255,0.94)"/>
        <path d="M0 2 C34 0, 66 7, 104 4 C142 1, 178 8, 222 4 C264 0, 302 7, 344 3 C368 1, 386 5, 400 2" stroke="rgba(255,255,255,0.95)" stroke-width="1.1" fill="none"/>
        <path d="M0 4.2 C32 2, 62 11, 100 7 C138 3, 174 12, 218 7 C260 2, 298 11, 340 6 C366 3, 384 8, 400 4.2" stroke="rgba(186,230,253,0.78)" stroke-width="1.3" fill="none"/>
        ${icicles}
      </svg>`;
  }

  function isChristmasDayWindow() {
    if (typeof isChristmasWindowOpen === "function") return isChristmasWindowOpen();
    const nowMs = typeof window.cb201Now === "function" ? window.cb201Now() : Date.now();
    const stNow = new Date(nowMs - 2 * 3600 * 1000);
    return stNow.getUTCMonth() === 11 && stNow.getUTCDate() === 25;
  }

  function isUserEnabled() {
    if (window.CB201_DESKTOP_XMAS === false) return false;
    try {
      if (localStorage.getItem(STORAGE_KEY) === "off") return false;
      if (localStorage.getItem("cb201_xmas_theme_v1") === "off") return false;
    } catch {}
    return true;
  }

  function shouldBeActive() {
    if (window.__CB201_LOCKED__) return false;
    return DESK_MQ.matches && isChristmasDayWindow() && isUserEnabled();
  }

  function isArcadeGameplayActive() {
    if (!document.body.classList.contains("modal-open")) return false;
    const modal = document.getElementById("modal-root");
    if (!modal || !modal.firstElementChild) return false;
    // Pause snowfall during any active Arcade game modal (canvas, duck-hunt, memory, trivia, court)
    if (typeof ui !== "undefined" && ui.route === "arcade") return true;
    return Boolean(modal.querySelector("canvas, .whack-grid, .mem-board, .mem-grid"));
  }

  // --- 60fps Multi-Depth Snowfall Canvas ---
  function initFlakes(w, h) {
    const count = Math.min(92, Math.max(52, Math.round(w / 18)));
    flakes = Array.from({ length: count }, (_, i) => {
      const layer = i % 3; // 0: distant soft, 1: mid bokeh, 2: crystalline foreground
      const isGold = i % 9 === 0;
      const isCrystal = layer === 2 && !isGold && i % 2 === 0;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: layer === 0 ? 1.1 + Math.random() * 0.9 : layer === 1 ? 1.8 + Math.random() * 1.4 : isCrystal ? 3.8 + Math.random() * 2.2 : 2.4 + Math.random() * 1.6,
        vy: layer === 0 ? 0.3 + Math.random() * 0.24 : layer === 1 ? 0.58 + Math.random() * 0.38 : 0.92 + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * (0.26 + layer * 0.14),
        phase: Math.random() * Math.PI * 2,
        freq: 0.008 + Math.random() * 0.012,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.022,
        alpha: layer === 0 ? 0.26 + Math.random() * 0.18 : layer === 1 ? 0.48 + Math.random() * 0.24 : 0.7 + Math.random() * 0.24,
        iceTint: !isGold && i % 4 === 0,
        isGold,
        isCrystal
      };
    });
  }

  function drawCrystalFlake(ctx, x, y, r, rot, alpha, isIce) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = isIce
      ? `rgba(186, 230, 253, ${alpha.toFixed(2)})`
      : `rgba(248, 252, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = Math.max(0.85, r * 0.19);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let a = 0; a < 3; a++) {
      const ang = (a * Math.PI) / 3;
      const dx = Math.cos(ang) * r;
      const dy = Math.sin(ang) * r;
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function resizeSnowCanvas() {
    if (!snowCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    snowCanvas.width = Math.round(w * dpr);
    snowCanvas.height = Math.round(h * dpr);
    if (snowCtx) snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initFlakes(w, h);
  }

  function startSnowfall() {
    // Avoid running a duplicate 60fps snow canvas when christmas.js #xmas-3d-sky is already active
    if (REDUCED_MQ.matches || document.getElementById("xmas-3d-sky") || (typeof isChristmasThemeActive === "function" && isChristmasThemeActive())) {
      stopSnowfall();
      return;
    }
    if (!snowCanvas) {
      snowCanvas = document.createElement("canvas");
      snowCanvas.id = "xmas-desk-snow-canvas";
      snowCanvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(snowCanvas);
      snowCtx = snowCanvas.getContext("2d");
      resizeSnowCanvas();
    }
    if (snowRaf || document.hidden) return;
    let last = performance.now();

    function tick(now) {
      if (!active || !snowCanvas || !snowCtx || document.hidden) {
        snowRaf = 0;
        return;
      }
      const paused = isArcadeGameplayActive();
      snowCanvas.classList.toggle("is-paused", paused);
      if (paused) {
        last = now;
        snowRaf = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(32, now - last) / 16.667;
      last = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      windCurrent += (windTarget - windCurrent) * 0.04;

      snowCtx.clearRect(0, 0, w, h);

      // Subtle Northern Lights winter aurora mist along the top sky
      const tSec = now * 0.00038;
      const auroraGrad = snowCtx.createLinearGradient(0, 0, w, h * 0.16);
      const shift = 0.5 + 0.16 * Math.sin(tSec);
      auroraGrad.addColorStop(0, "rgba(16, 185, 129, 0.055)");
      auroraGrad.addColorStop(Math.max(0.18, Math.min(0.82, shift)), "rgba(125, 211, 252, 0.065)");
      auroraGrad.addColorStop(0.78, "rgba(253, 224, 71, 0.045)");
      auroraGrad.addColorStop(1, "rgba(225, 29, 72, 0.045)");
      snowCtx.fillStyle = auroraGrad;
      snowCtx.fillRect(0, 0, w, h * 0.16);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.freq * dt;
        f.rot += f.vrot * dt;
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(f.phase) * 0.42 + windCurrent * (0.35 + f.r * 0.14)) * dt;

        if (f.y > h + 10) {
          f.y = -10;
          f.x = Math.random() * w;
        }
        if (f.x > w + 10) f.x = -10;
        else if (f.x < -10) f.x = w + 10;

        if (f.isCrystal) {
          drawCrystalFlake(snowCtx, f.x, f.y, f.r, f.rot, f.alpha, f.iceTint);
        } else {
          const twinkle = f.isGold ? (0.55 + 0.45 * Math.sin(f.phase * 2.4)) : 1;
          const a = Math.min(1, f.alpha * twinkle);
          if (f.isGold) {
            snowCtx.beginPath();
            snowCtx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
            snowCtx.fillStyle = `rgba(253, 224, 71, ${(a * 0.18).toFixed(2)})`;
            snowCtx.fill();
          }
          snowCtx.beginPath();
          snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          snowCtx.fillStyle = f.isGold
            ? `rgba(254, 240, 138, ${a.toFixed(2)})`
            : f.iceTint
              ? `rgba(186, 230, 253, ${a.toFixed(2)})`
              : `rgba(248, 252, 255, ${a.toFixed(2)})`;
          snowCtx.fill();
        }
      }
      snowRaf = requestAnimationFrame(tick);
    }

    snowRaf = requestAnimationFrame(tick);
  }

  function stopSnowfall() {
    if (snowRaf) {
      cancelAnimationFrame(snowRaf);
      snowRaf = 0;
    }
    if (snowCanvas && snowCanvas.parentNode) {
      snowCanvas.parentNode.removeChild(snowCanvas);
    }
    snowCanvas = null;
    snowCtx = null;
  }

  // --- DOM Festive Decoration Injection (Idempotent & Cleanly Reversible) ---
  function addDecoOnce(parent, cls, html) {
    if (!parent) return;
    const primaryCls = cls.trim().split(/\s+/)[0];
    if (parent.querySelector(":scope > ." + primaryCls)) return;
    const wrap = document.createElement("span");
    wrap.className = "xmas-desk-deco " + cls;
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = html;
    parent.appendChild(wrap);
  }

  function decorateDesktopDom() {
    if (!active) return;
    // Ducky and BOD now use dedicated festive artwork (ducky-xmas.png / bod-xmas.jpg), so no SVG hat/scarf overlays needed

    // 3. Header Logo Santa Hat + Twinkling Fairy Lights (only if legacy garland isn't already present)
    const topbar = document.querySelector(".topbar");
    if (topbar) {
      const badge = topbar.querySelector(".brand-badge");
      if (badge) addDecoOnce(badge, "xmas-logo-hat", SVG_SANTA_HAT);

      if (!topbar.querySelector(".xmas-garland") && !topbar.querySelector(".xmas-desk-fairy-bar")) {
        const bar = document.createElement("div");
        bar.className = "xmas-desk-deco xmas-desk-fairy-bar";
        bar.setAttribute("aria-hidden", "true");
        const cols = ["warm", "ice", "ruby", "emerald"];
        bar.innerHTML = Array.from({ length: 22 }, (_, i) => {
          const drop = Math.round(Math.sin((i / 21) * Math.PI * 5) * 2.5 + 2) + "px";
          const d = ((i % 6) * 0.32).toFixed(2) + "s";
          return `<span class="xmas-desk-bulb ${cols[i % cols.length]}" style="--drop:${drop};--d:${d}"></span>`;
        }).join("");
        topbar.appendChild(bar);
      }
    }

    // 4. Snow Caps on Hero, Cards, Sidebars & Active Modals
    const hero = document.querySelector("main .hero");
    if (hero) addDecoOnce(hero, "xmas-snow-cap is-hero", buildSnowCapSvg(true));

    document.querySelectorAll("main .card, main .news-card, main .arcade-game-card, main .arcade-stage, main .omar-upnext-panel, main .hub-sidebar").forEach((el) => {
      if (el.closest(".hub-layout") && !el.classList.contains("hub-sidebar")) return;
      if (el.offsetWidth > 0 && el.offsetHeight > 40) {
        addDecoOnce(el, "xmas-snow-cap", buildSnowCapSvg(el.classList.contains("leader-card") || el.classList.contains("gold") || el.classList.contains("arcade-stage")));
      }
    });

    const modalCard = document.querySelector("#modal-root .modal-card");
    if (modalCard && !modalCard.querySelector(".qs-shell")) {
      addDecoOnce(modalCard, "xmas-snow-cap is-modal", buildSnowCapSvg(true));
    }
    const confirmCard = document.querySelector("#confirm-root .confirm-card");
    if (confirmCard) {
      addDecoOnce(confirmCard, "xmas-snow-cap is-modal", buildSnowCapSvg(false));
    }

    // 5. Leaders & Alliance Cards: Holly Crown / Santa Hat badge
    document.querySelectorAll("main .leader-card").forEach((card, idx) => {
      addDecoOnce(card, "xmas-leader-crown", idx === 0 ? SVG_SANTA_HAT : SVG_HOLLY_CROWN);
    });

    // 6. Arcade Leaderboard #1–#3 Festive Ranks
    const lbTable = document.querySelector("main .table-wrap.desk-only-block table tbody");
    if (lbTable && typeof ui !== "undefined" && ui.route === "arcade") {
      const rows = lbTable.querySelectorAll("tr");
      const icons = [SVG_RANK_1, SVG_RANK_2, SVG_RANK_3];
      for (let i = 0; i < Math.min(3, rows.length); i++) {
        const row = rows[i];
        row.classList.add("xmas-rank-row-" + (i + 1));
        const firstCell = row.querySelector("td");
        if (firstCell && !firstCell.querySelector(".xmas-rank-ornament")) {
          const sp = document.createElement("span");
          sp.className = "xmas-desk-deco xmas-rank-ornament";
          sp.setAttribute("aria-hidden", "true");
          sp.innerHTML = icons[i];
          firstCell.insertBefore(sp, firstCell.firstChild);
        }
      }
    }
  }

  function scheduleDecorate() {
    if (!active || decorateScheduled) return;
    decorateScheduled = true;
    requestAnimationFrame(() => {
      decorateScheduled = false;
      decorateDesktopDom();
    });
  }

  function cleanupDecorations() {
    document.querySelectorAll(".xmas-desk-deco").forEach((el) => el.remove());
    document.querySelectorAll(".xmas-rank-row-1, .xmas-rank-row-2, .xmas-rank-row-3").forEach((el) => {
      el.classList.remove("xmas-rank-row-1", "xmas-rank-row-2", "xmas-rank-row-3");
    });
  }

  function startObservers() {
    const appEl = document.getElementById("app");
    const modalRoot = document.getElementById("modal-root");
    if (appEl && !domObserver) {
      domObserver = new MutationObserver(scheduleDecorate);
      domObserver.observe(appEl, { childList: true, subtree: true });
    }
    if (modalRoot && !modalObserver) {
      modalObserver = new MutationObserver(scheduleDecorate);
      modalObserver.observe(modalRoot, { childList: true, subtree: true });
    }
  }

  function stopObservers() {
    if (domObserver) { domObserver.disconnect(); domObserver = null; }
    if (modalObserver) { modalObserver.disconnect(); modalObserver = null; }
  }

  function syncTheme() {
    const want = shouldBeActive();
    if (want && !active) {
      active = true;
      document.body.classList.add("christmas-theme");
      startSnowfall();
      decorateDesktopDom();
      startObservers();
    } else if (!want && active) {
      active = false;
      document.body.classList.remove("christmas-theme");
      stopObservers();
      stopSnowfall();
      cleanupDecorations();
    } else if (want && active) {
      scheduleDecorate();
    }
  }

  // Public toggle helper so the desktop theme can be switched off cleanly any time
  window.toggleDesktopChristmasTheme = function toggleDesktopChristmasTheme(force) {
    const next = typeof force === "boolean" ? force : !isUserEnabled();
    window.CB201_DESKTOP_XMAS = next;
    try { localStorage.setItem(STORAGE_KEY, next ? "on" : "off"); } catch {}
    syncTheme();
    return next;
  };

  window.addEventListener("mousemove", (e) => {
    if (!active) return;
    windTarget = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 1.15;
  }, { passive: true });

  let _xmasResizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(_xmasResizeTimer);
    _xmasResizeTimer = setTimeout(() => {
      syncTheme();
      if (active && snowCanvas) resizeSnowCanvas();
    }, 160);
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && active && snowCanvas && !snowRaf) startSnowfall();
  });

  if (DESK_MQ.addEventListener) DESK_MQ.addEventListener("change", syncTheme);
  if (REDUCED_MQ.addEventListener) {
    REDUCED_MQ.addEventListener("change", () => {
      if (REDUCED_MQ.matches) stopSnowfall();
      else if (active) startSnowfall();
    });
  }
  // Auto-sync across midnight into/out of Dec 25
  setInterval(syncTheme, 60000);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncTheme, { once: true });
  } else {
    syncTheme();
  }
})();
