// ---------------------------------------------------------------------------
// CELLBLOCK 201 · CHRISTMAS LAUNCH LOCK SCREEN
// Seals the website until 25 Dec 2026 · 00:00:00 ST (UTC-02:00 = 02:00:00Z).
// Shows live Server Time (ST), live Local Date & Time, local opening time,
// and a real-time countdown. Automatically unlocks at 25 Dec 00:00 ST.
// Authenticated Owner/Admin sessions bypass the lock automatically.
// ---------------------------------------------------------------------------
(function initLaunchLock() {
  "use strict";
  if (typeof window === "undefined") return;

  const cfg = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.LAUNCH_LOCK) || {
    ENABLED: true,
    UNLOCK_UTC_ISO: "2026-12-25T02:00:00Z",
    LABEL_ST: "25 Dec · 00:00 ST"
  };

  const unlockMs = Date.parse(cfg.UNLOCK_UTC_ISO || "2026-12-25T02:00:00Z");

  let _lockServerBaseMs = 0;
  let _lockPerfBaseMs = 0;
  let _lockServerSynced = false;
  let _lockEngaged = false;
  let _lockUnlockedByStaff = false;
  let _lockTimer = 0;
  let _lockObserver = null;

  function isBypassed() {
    return !cfg.ENABLED || _lockUnlockedByStaff;
  }

  function syncPrivateLockClock(serverNowMs) {
    const ms = Number(serverNowMs);
    if (!Number.isFinite(ms) || ms < 1700000000000) return;
    _lockServerBaseMs = ms;
    _lockPerfBaseMs = (typeof performance !== "undefined" && typeof performance.now === "function") ? performance.now() : 0;
    _lockServerSynced = true;
  }

  function getTrustedNow() {
    if (_lockServerSynced) {
      const elapsed = (typeof performance !== "undefined" && typeof performance.now === "function")
        ? Math.max(0, performance.now() - _lockPerfBaseMs)
        : 0;
      return Math.floor(_lockServerBaseMs + elapsed);
    }
    return typeof window.cb201Now === "function" ? window.cb201Now() : Date.now();
  }

  function isLockedNow() {
    if (isBypassed()) return false;
    return getTrustedNow() < unlockMs;
  }

  function pad2(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, "0");
  }

  function formatServerTime(nowMs) {
    // Server Time = UTC-02:00
    const st = new Date(nowMs - 2 * 3600 * 1000);
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dateStr = `${days[st.getUTCDay()]}, ${pad2(st.getUTCDate())} ${months[st.getUTCMonth()]} ${st.getUTCFullYear()}`;
    const timeStr = `${pad2(st.getUTCHours())}:${pad2(st.getUTCMinutes())}:${pad2(st.getUTCSeconds())} ST`;
    return { dateStr, timeStr };
  }

  function formatLocalNow(nowMs) {
    const d = new Date(nowMs);
    try {
      const dateStr = d.toLocaleDateString(undefined, { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
      const timeStr = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      return { dateStr, timeStr };
    } catch {
      return { dateStr: d.toDateString(), timeStr: d.toTimeString().slice(0, 8) };
    }
  }

  function formatLocalUnlock() {
    const d = new Date(unlockMs);
    try {
      return d.toLocaleString(undefined, {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return d.toString();
    }
  }

  let _lockRestoring = false;
  let _lockResyncTimer = 0;
  let _lockVisBound = false;

  function stopLockGuard() {
    if (_lockObserver) {
      try { _lockObserver.disconnect(); } catch (e) {}
      _lockObserver = null;
    }
    if (_lockResyncTimer) {
      clearInterval(_lockResyncTimer);
      _lockResyncTimer = 0;
    }
  }

  function startLockGuard() {
    if (!_lockVisBound && typeof document !== "undefined") {
      _lockVisBound = true;
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !isBypassed()) verifyLockWithServer(false);
      });
    }
    if (!_lockResyncTimer) {
      _lockResyncTimer = setInterval(() => {
        if (_lockEngaged && !isBypassed() && !document.hidden) verifyLockWithServer(false);
      }, 60000);
    }
    if (_lockObserver || typeof MutationObserver !== "function") return;
    _lockObserver = new MutationObserver(() => {
      if (_lockRestoring || !_lockEngaged || isBypassed()) return;
      _lockRestoring = true;
      try {
        if (!document.documentElement.classList.contains("cb201-launch-locked")) {
          document.documentElement.classList.add("cb201-launch-locked");
        }
        const styleEl = document.getElementById("cb201-launch-lock-style");
        if (styleEl && styleEl.disabled) styleEl.disabled = false;
        const wrapEl = document.getElementById("cb201-launch-lock");
        if (wrapEl) {
          if (wrapEl.hasAttribute("hidden")) wrapEl.removeAttribute("hidden");
          if (wrapEl.hasAttribute("style")) wrapEl.removeAttribute("style");
        }
        const appEl = document.getElementById("app");
        if (appEl && appEl.hasAttribute("style")) appEl.removeAttribute("style");
        if (document.body && (!wrapEl || !styleEl)) {
          mountLockScreen();
        }
      } finally {
        _lockRestoring = false;
      }
    });
    _lockObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "hidden"],
      childList: true,
      subtree: true
    });
  }

  function dismissLaunchLock() {
    _lockEngaged = false;
    stopLockGuard();
    if (_lockTimer) { clearInterval(_lockTimer); _lockTimer = 0; }
    window.__CB201_LOCKED__ = false;
    document.documentElement.classList.remove("cb201-launch-locked");
    const wrap = document.getElementById("cb201-launch-lock");
    const style = document.getElementById("cb201-launch-lock-style");
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    if (style && style.parentNode) style.parentNode.removeChild(style);
  }

  function engageLockScreen() {
    _lockEngaged = true;
    window.__CB201_LOCKED__ = true;
    document.documentElement.classList.add("cb201-launch-locked");
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountLockScreen, { once: true });
    } else {
      mountLockScreen();
    }
  }

  function verifyLockWithServer(failClosedIfUnreachable) {
    if (isBypassed()) return;
    if (typeof fetch !== "function" || location.protocol === "file:") return;
    const bust = Date.now();
    fetch("/api/state?_lockchk=" + bust, { credentials: "same-origin", cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
      .then(data => {
        if (data && typeof data.serverNow === "number") return data;
        return fetch("/api/health?_lockchk=" + bust, { credentials: "same-origin", cache: "no-store" })
          .then(r => (r.ok ? r.json() : null))
          .catch(() => null);
      })
      .then(data => {
        if (!data || typeof data.serverNow !== "number") {
          // Offline / Airplane Mode / DevTools network-block trick while lock is enabled -> fail closed
          if (failClosedIfUnreachable && !_lockEngaged) {
            engageLockScreen();
          }
          return;
        }
        syncPrivateLockClock(data.serverNow);
        if (typeof window.cb201SyncServerTime === "function") {
          window.cb201SyncServerTime(data.serverNow);
        }
        const sess = data.session;
        const isStaff = Boolean(sess && (sess.isOwner || Number(sess.rank || 0) >= 40));
        if (isStaff) {
          _lockUnlockedByStaff = true;
          dismissLaunchLock();
          if (typeof render === "function") render();
          return;
        }
        if (data.serverNow < unlockMs) {
          if (!_lockEngaged) {
            engageLockScreen();
          }
        } else if (_lockEngaged) {
          dismissLaunchLock();
          window.location.reload();
        }
      })
      .catch(() => {
        if (failClosedIfUnreachable && !_lockEngaged) {
          engageLockScreen();
        }
      });
  }

  if (isBypassed()) {
    window.__CB201_LOCKED__ = false;
    document.documentElement.classList.remove("cb201-launch-locked");
    return;
  }

  if (!isLockedNow()) {
    // Local device clock claims unlock time has passed — still verify against Cloudflare serverNow
    // (and fail closed if offline/blocked) so clock + Airplane Mode cannot bypass the Launch Lock.
    window.__CB201_LOCKED__ = false;
    document.documentElement.classList.remove("cb201-launch-locked");
    verifyLockWithServer(true);
    return;
  }

  _lockEngaged = true;
  window.__CB201_LOCKED__ = true;
  document.documentElement.classList.add("cb201-launch-locked");

  function mountLockScreen() {
    if (document.getElementById("cb201-launch-lock")) return;

    const style = document.createElement("style");
    style.id = "cb201-launch-lock-style";
    style.textContent = `
      html.cb201-launch-locked,
      html.cb201-launch-locked body {
        margin: 0;
        padding: 0;
        min-height: 100dvh;
        overflow-x: hidden;
        background: #060913;
        color: #f4f7ff;
      }
      html.cb201-launch-locked #app,
      html.cb201-launch-locked #roaming-duck,
      html.cb201-launch-locked #bod-flyby,
      html.cb201-launch-locked #ambient-canvas,
      html.cb201-launch-locked #desktop-3d-canvas,
      html.cb201-launch-locked #desktop-preloader,
      html.cb201-launch-locked #xmas-desk-snow-canvas,
      html.cb201-launch-locked #back-top-btn {
        display: none !important;
      }
      #cb201-launch-lock {
        position: fixed;
        inset: 0;
        z-index: 2147483000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(20px, env(safe-area-inset-top)) 16px max(24px, env(safe-area-inset-bottom));
        overflow-y: auto;
        background:
          radial-gradient(ellipse 85% 60% at 20% 12%, rgba(225, 29, 72, 0.22), transparent 62%),
          radial-gradient(ellipse 80% 58% at 82% 16%, rgba(16, 185, 129, 0.20), transparent 60%),
          radial-gradient(ellipse 90% 65% at 50% 92%, rgba(56, 189, 248, 0.16), transparent 65%),
          linear-gradient(180deg, #070d1c 0%, #0b1124 52%, #060a14 100%);
        font-family: "Outfit", system-ui, -apple-system, sans-serif;
      }
      .cb-lock-card {
        width: min(640px, 100%);
        padding: clamp(24px, 4.5vw, 42px) clamp(18px, 4vw, 38px);
        border-radius: 26px;
        text-align: center;
        background: linear-gradient(160deg, rgba(16, 24, 46, 0.92) 0%, rgba(9, 14, 28, 0.96) 100%);
        border: 1.5px solid rgba(186, 230, 253, 0.30);
        box-shadow:
          0 28px 72px rgba(0, 0, 0, 0.65),
          0 0 42px rgba(245, 196, 81, 0.14),
          inset 0 1px 0 rgba(255, 255, 255, 0.22);
      }
      .cb-lock-badge {
        width: 70px;
        height: 70px;
        margin: 0 auto 14px;
        border-radius: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: "Cinzel", Georgia, serif;
        font-size: 1.7rem;
        font-weight: 900;
        color: #0b0e17;
        background: linear-gradient(135deg, #fff6c2 0%, #f5c451 50%, #d97706 100%);
        box-shadow: 0 10px 30px rgba(245, 196, 81, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.8);
      }
      .cb-lock-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 14px;
        border-radius: 999px;
        font-family: "JetBrains Mono", monospace;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #fef08a;
        background: rgba(225, 29, 72, 0.22);
        border: 1px solid rgba(253, 224, 71, 0.42);
        margin-bottom: 14px;
      }
      .cb-lock-title {
        margin: 0 0 10px;
        font-family: "Cinzel", "Outfit", serif;
        font-size: clamp(1.42rem, 4.4vw, 2.22rem);
        font-weight: 900;
        line-height: 1.2;
        background: linear-gradient(115deg, #fff8de 0%, #fde047 34%, #ff7a96 68%, #6ee7b7 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }
      .cb-lock-sub {
        margin: 0 auto 22px;
        max-width: 500px;
        font-size: clamp(0.88rem, 2.4vw, 0.98rem);
        line-height: 1.55;
        color: rgba(226, 240, 255, 0.86);
      }
      .cb-lock-open-banner {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 10px 18px;
        border-radius: 14px;
        margin-bottom: 20px;
        background: linear-gradient(120deg, rgba(245, 196, 81, 0.16), rgba(52, 211, 153, 0.14));
        border: 1px solid rgba(253, 224, 71, 0.45);
        font-family: "JetBrains Mono", monospace;
        font-size: clamp(0.82rem, 2.4vw, 0.96rem);
        font-weight: 700;
        color: #fff8de;
      }
      .cb-lock-cd {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: clamp(8px, 2vw, 12px);
        margin-bottom: 20px;
      }
      .cb-lock-unit {
        padding: 12px 6px;
        border-radius: 16px;
        background: rgba(15, 23, 42, 0.78);
        border: 1px solid rgba(186, 230, 253, 0.24);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
      }
      .cb-lock-num {
        display: block;
        font-family: "JetBrains Mono", monospace;
        font-size: clamp(1.35rem, 4.6vw, 2.05rem);
        font-weight: 800;
        line-height: 1.1;
        color: #fde047;
        text-shadow: 0 0 18px rgba(253, 224, 71, 0.35);
      }
      .cb-lock-lbl {
        display: block;
        margin-top: 4px;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: rgba(186, 230, 253, 0.82);
      }
      .cb-lock-clocks {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 14px;
        text-align: left;
      }
      .cb-lock-clock-box {
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.10);
      }
      .cb-lock-clock-k {
        font-family: "JetBrains Mono", monospace;
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: #6ee7b7;
        margin-bottom: 4px;
      }
      .cb-lock-clock-date {
        font-size: 0.84rem;
        font-weight: 600;
        color: rgba(226, 240, 255, 0.92);
      }
      .cb-lock-clock-time {
        font-family: "JetBrains Mono", monospace;
        font-size: 0.96rem;
        font-weight: 800;
        color: #ffffff;
        margin-top: 2px;
      }
      .cb-lock-local-open {
        font-size: 0.8rem;
        color: rgba(186, 230, 253, 0.85);
        margin-top: 4px;
      }
      .cb-lock-local-open strong {
        color: #fef08a;
      }
      @media (max-width: 520px) {
        .cb-lock-clocks { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement("div");
    wrap.id = "cb201-launch-lock";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Cellblock 201 Christmas Launch Lock");
    wrap.innerHTML = `
      <div class="cb-lock-card">
        <div class="cb-lock-badge" aria-hidden="true">201</div>
        <div class="cb-lock-pill">🔒 Christmas Day Launch Lock</div>
        <h1 class="cb-lock-title">Cellblock 201 Opens on Christmas Day</h1>
        <p class="cb-lock-sub">Our gates are sealed for the grand Christmas Launch. The website will automatically open at <strong>25 Dec · 00:00 ST</strong>.</p>
        <div class="cb-lock-open-banner">🎄 Opens at: <span>25 Dec 2026 · 00:00 ST (UTC-02:00)</span></div>
        <div class="cb-lock-cd" aria-live="polite">
          <div class="cb-lock-unit"><span class="cb-lock-num" id="cb-cd-d">00</span><span class="cb-lock-lbl">Days</span></div>
          <div class="cb-lock-unit"><span class="cb-lock-num" id="cb-cd-h">00</span><span class="cb-lock-lbl">Hours</span></div>
          <div class="cb-lock-unit"><span class="cb-lock-num" id="cb-cd-m">00</span><span class="cb-lock-lbl">Mins</span></div>
          <div class="cb-lock-unit"><span class="cb-lock-num" id="cb-cd-s">00</span><span class="cb-lock-lbl">Secs</span></div>
        </div>
        <div class="cb-lock-clocks">
          <div class="cb-lock-clock-box">
            <div class="cb-lock-clock-k">Server Time (ST · UTC-02:00)</div>
            <div class="cb-lock-clock-date" id="cb-st-date">--</div>
            <div class="cb-lock-clock-time" id="cb-st-time">--:--:-- ST</div>
          </div>
          <div class="cb-lock-clock-box">
            <div class="cb-lock-clock-k">Your Local Date &amp; Time</div>
            <div class="cb-lock-clock-date" id="cb-loc-date">--</div>
            <div class="cb-lock-clock-time" id="cb-loc-time">--:--:--</div>
          </div>
        </div>
        <div class="cb-lock-local-open">Opens in your local time: <strong id="cb-loc-open">${formatLocalUnlock()}</strong></div>
      </div>
    `;
    document.body.appendChild(wrap);

    const dEl = wrap.querySelector("#cb-cd-d");
    const hEl = wrap.querySelector("#cb-cd-h");
    const mEl = wrap.querySelector("#cb-cd-m");
    const sEl = wrap.querySelector("#cb-cd-s");
    const stDateEl = wrap.querySelector("#cb-st-date");
    const stTimeEl = wrap.querySelector("#cb-st-time");
    const locDateEl = wrap.querySelector("#cb-loc-date");
    const locTimeEl = wrap.querySelector("#cb-loc-time");

    function tick() {
      const now = getTrustedNow();
      const diff = unlockMs - now;
      if (diff <= 0) {
        if (!_lockServerSynced && typeof fetch === "function" && location.protocol !== "file:") {
          verifyLockWithServer();
          return;
        }
        dismissLaunchLock();
        window.location.reload();
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      if (dEl) dEl.textContent = pad2(days);
      if (hEl) hEl.textContent = pad2(hours);
      if (mEl) mEl.textContent = pad2(mins);
      if (sEl) sEl.textContent = pad2(secs);

      const st = formatServerTime(now);
      if (stDateEl) stDateEl.textContent = st.dateStr;
      if (stTimeEl) stTimeEl.textContent = st.timeStr;

      const loc = formatLocalNow(now);
      if (locDateEl) locDateEl.textContent = loc.dateStr;
      if (locTimeEl) locTimeEl.textContent = loc.timeStr;
    }

    tick();
    if (_lockTimer) clearInterval(_lockTimer);
    _lockTimer = setInterval(tick, 1000);
    startLockGuard();

    // Verify authoritative Cloudflare server time & allow authenticated Owner/Admin bypass
    verifyLockWithServer();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountLockScreen, { once: true });
  } else {
    mountLockScreen();
  }
})();
