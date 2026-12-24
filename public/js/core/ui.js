// ---------------------------------------------------------------------------
// CELLBLOCK 201 · REUSABLE UI PRIMITIVES & SAFE FEEDBACK HELPERS
// Zero top-level execution depending on later scripts.
// ---------------------------------------------------------------------------

const _savedForms = {}, _btnCooldowns = {};

/** Display a brief floating toast notification (auto-hides after 2.6s). */
function toast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = String(msg || "");
  el.style.display = "block";
  clearTimeout(window._tt);
  window._tt = setTimeout(() => { el.style.display = "none"; }, 2600);
}

let _modalDirty = false;
let _confirmResolve = null;
let _confirmReturnFocus = null;

/** Return visible focusable controls inside a dialog container. */
function _getFocusableNodes(container) {
  if (!container) return [];
  const sel = "a[href], button:not([disabled]), input:not([disabled]):not([type='hidden']), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
  return Array.from(container.querySelectorAll(sel)).filter((el) => {
    if (el.hidden || el.getAttribute("aria-hidden") === "true") return false;
    return Boolean(el.offsetParent !== null || (el.getClientRects && el.getClientRects().length > 0));
  });
}

/** Mark the active modal form as clean (saved / no unsaved edits). */
function markModalClean() {
  _modalDirty = false;
}

/** Check if the top-layer confirmation dialog is currently open. */
function isConfirmModalOpen() {
  return Boolean(_confirmResolve);
}

/** Close the top-layer confirmation dialog with the given boolean result. */
function closeConfirmModal(result) {
  const root = document.getElementById("confirm-root");
  if (root) root.innerHTML = "";
  const resolve = _confirmResolve;
  _confirmResolve = null;
  const prevFocus = _confirmReturnFocus;
  _confirmReturnFocus = null;
  if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === "function") {
    try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  if (typeof resolve === "function") resolve(Boolean(result));
}

/**
 * Show a styled in-app confirmation modal on a dedicated top z-index layer (z-index: 120),
 * stacking cleanly over any open #modal-root modal without closing the parent on Cancel.
 */
function uiConfirmModal(opts) {
  const cfg = typeof opts === "string" ? { message: opts } : (opts || {});
  const title = cfg.title || "Confirm Action";
  const message = cfg.message || "Are you sure you want to continue?";
  const confirmText = cfg.confirmText || "Confirm";
  const cancelText = cfg.cancelText || "Cancel";
  const danger = Boolean(cfg.danger);

  if (_confirmResolve) closeConfirmModal(false);
  if (document.activeElement && document.activeElement !== document.body) {
    _confirmReturnFocus = document.activeElement;
  }

  return new Promise((resolve) => {
    let root = document.getElementById("confirm-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "confirm-root";
      document.body.appendChild(root);
    }
    _confirmResolve = resolve;
    root.innerHTML = `
      <div class="confirm-bg" role="alertdialog" aria-modal="true" aria-labelledby="confirm-modal-title" onclick="if(event.target===this)closeConfirmModal(false)">
        <div class="confirm-card${danger ? " is-danger" : ""}" onclick="event.stopPropagation()">
          <h3 id="confirm-modal-title" class="confirm-title">${danger ? "⚠️" : "🛡️"} ${esc(title)}</h3>
          <p class="confirm-msg">${esc(message)}</p>
          <div class="confirm-actions">
            <button type="button" class="btn" id="confirm-cancel-btn" onclick="closeConfirmModal(false)">${esc(cancelText)}</button>
            <button type="button" class="btn ${danger ? "confirm-btn-danger" : "primary"}" id="confirm-ok-btn" onclick="closeConfirmModal(true)">${esc(confirmText)}</button>
          </div>
        </div>
      </div>
    `;
    const focusBtn = document.getElementById(danger ? "confirm-cancel-btn" : "confirm-ok-btn");
    if (focusBtn) setTimeout(() => { try { focusBtn.focus(); } catch (e) {} }, 20);
  });
}

/**
 * Disable a button (or form's submit button) with an inline spinner during an async action,
 * preventing double-submits and always restoring state in finally {}.
 */
async function withButtonBusy(btnOrForm, busyLabel, asyncFn) {
  const btn = btnOrForm && btnOrForm.tagName === "FORM"
    ? btnOrForm.querySelector("button[type='submit'], button:not([type]):not([onclick])")
    : btnOrForm;
  if (btn && btn.dataset.busy === "1") return undefined;
  let origHtml = "";
  let wasDisabled = false;
  if (btn) {
    origHtml = btn.innerHTML;
    wasDisabled = btn.disabled;
    btn.dataset.busy = "1";
    btn.disabled = true;
    btn.classList.add("is-busy");
    btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span>${esc(busyLabel || "Working...")}`;
  }
  try {
    return await asyncFn();
  } finally {
    if (btn && btn.isConnected) {
      delete btn.dataset.busy;
      btn.disabled = wasDisabled;
      btn.classList.remove("is-busy");
      btn.innerHTML = origHtml;
    }
  }
}

let _wasOffline = false;
let _onlineBannerTimer = null;
/** Show or hide the non-intrusive top offline/reconnected banner. */
function setOfflineBanner(isOffline) {
  const el = document.getElementById("offline-banner");
  if (!el) return;
  clearTimeout(_onlineBannerTimer);
  if (isOffline) {
    _wasOffline = true;
    el.classList.remove("is-online");
    el.textContent = "📡 You're offline — changes can't sync to the cloud until you reconnect.";
    el.hidden = false;
  } else if (_wasOffline) {
    _wasOffline = false;
    el.classList.add("is-online");
    el.textContent = "✅ Back online — syncing latest Server 201 data...";
    el.hidden = false;
    _onlineBannerTimer = setTimeout(() => {
      el.hidden = true;
      el.classList.remove("is-online");
    }, 3000);
  } else {
    el.hidden = true;
  }
}

let _modalReturnFocus = null;

/** Mount HTML content inside the shared modal backdrop. */
function openModal(html) {
  if (typeof stopActiveArcadeGames === "function") stopActiveArcadeGames();
  else {
    clearInterval(window._wkT);
    clearTimeout(window._dhPopT);
    clearTimeout(window._memT);
    if (window._rsRaf) { cancelAnimationFrame(window._rsRaf); window._rsRaf = 0; }
    if (window._gameKeyHandler) { document.removeEventListener("keydown", window._gameKeyHandler); window._gameKeyHandler = null; }
  }
  _modalDirty = false;
  const root = document.getElementById("modal-root");
  if (!root) return;
  if (!root.innerHTML.trim() && document.activeElement && document.activeElement !== document.body) {
    _modalReturnFocus = document.activeElement;
  }
  document.documentElement.classList.add("modal-open");
  document.body.classList.add("modal-open");
  root.innerHTML = `<div class="modal-bg" role="dialog" aria-modal="true"><div class="modal-card" tabindex="-1">${html}</div></div>`;
  const bg = root.querySelector(".modal-bg");
  if (bg) bg.scrollTop = 0;
  const card = root.querySelector(".modal-card");
  if (card) {
    const firstFocus = card.querySelector("input:not([type='hidden']):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])");
    setTimeout(() => {
      try { (firstFocus || card).focus({ preventScroll: true }); } catch (e) {}
    }, 20);
  }
  if (typeof scheduleAutoTranslateDom === "function") scheduleAutoTranslateDom();
}

/** Close the active modal (guarding unsaved form edits unless force=true) and clear active timers. */
function closeModal(force) {
  const root = document.getElementById("modal-root");
  if (!force && _modalDirty && root && root.innerHTML.trim() && !isConfirmModalOpen()) {
    uiConfirmModal({
      title: "Discard unsaved changes?",
      message: "You have unsaved edits in this form. Close anyway and lose your changes?",
      confirmText: "Discard Changes",
      cancelText: "Keep Editing",
      danger: true
    }).then((ok) => {
      if (ok) closeModal(true);
    });
    return;
  }
  _modalDirty = false;
  if (typeof stopActiveArcadeGames === "function") stopActiveArcadeGames();
  else {
    clearInterval(window._wkT);
    clearTimeout(window._dhPopT);
    clearTimeout(window._memT);
    if (window._rsRaf) { cancelAnimationFrame(window._rsRaf); window._rsRaf = 0; }
    if (window._gameKeyHandler) { document.removeEventListener("keydown", window._gameKeyHandler); window._gameKeyHandler = null; }
  }
  if (typeof cancelPendingSearchRender === "function") cancelPendingSearchRender();
  document.documentElement.classList.remove("modal-open");
  document.body.classList.remove("modal-open");
  if (root) root.innerHTML = "";
  if (typeof syncBgAnthemAutoPause === "function") syncBgAnthemAutoPause();
  const prevFocus = _modalReturnFocus;
  _modalReturnFocus = null;
  if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === "function") {
    try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  if (typeof _pendingLiveRefresh !== "undefined" && _pendingLiveRefresh) {
    _pendingLiveRefresh = false;
    setTimeout(() => { if (typeof render === "function") render(); }, 30);
  }
}

document.addEventListener("input", (e) => {
  const target = e.target;
  if (!target || !target.closest) return;
  const root = document.getElementById("modal-root");
  if (!root || !root.contains(target)) return;
  if (target.id === "qs-input" || target.type === "search" || target.hasAttribute("data-no-dirty")) return;
  if (target.closest("form")) _modalDirty = true;
}, true);

document.addEventListener("change", (e) => {
  const target = e.target;
  if (!target || !target.closest) return;
  const root = document.getElementById("modal-root");
  if (!root || !root.contains(target)) return;
  if (target.id === "qs-input" || target.type === "search" || target.hasAttribute("data-no-dirty")) return;
  if (target.closest("form")) _modalDirty = true;
}, true);

document.addEventListener("submit", (e) => {
  const form = e.target;
  const root = document.getElementById("modal-root");
  if (form && form.tagName === "FORM" && root && root.contains(form)) {
    _modalDirty = false;
  }
}, true);

// WCAG 2.2 AA keyboard focus trap for active modals & confirmation dialogs
document.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const confirmRoot = document.getElementById("confirm-root");
  const confirmCard = confirmRoot && confirmRoot.querySelector(".confirm-card");
  const modalRoot = document.getElementById("modal-root");
  const modalCard = modalRoot && modalRoot.querySelector(".modal-card");
  const activeDialog = confirmCard || modalCard;
  if (!activeDialog) return;
  const nodes = _getFocusableNodes(activeDialog);
  if (!nodes.length) {
    e.preventDefault();
    try { activeDialog.focus({ preventScroll: true }); } catch (err) {}
    return;
  }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const cur = document.activeElement;
  if (e.shiftKey) {
    if (cur === first || !activeDialog.contains(cur)) {
      e.preventDefault();
      try { last.focus(); } catch (err) {}
    }
  } else if (cur === last || !activeDialog.contains(cur)) {
    e.preventDefault();
    try { first.focus(); } catch (err) {}
  }
}, true);

// Keep focused form fields visible above mobile virtual keyboards (iOS Safari / Android)
document.addEventListener("focusin", (e) => {
  const el = e.target;
  if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  if (typeof window === "undefined" || window.innerWidth > 768) return;
  if (!el.closest || (!el.closest(".modal-card") && !el.closest(".auth-form-card"))) return;
  setTimeout(() => {
    try { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (err) {}
  }, 240);
}, true);

/** Render a consistent sticky modal header row with a 44px+ close button. */
function uiModalHeader(title) {
  const closeLbl = typeof t === "function" ? t("common.close", "Close") : "Close";
  const closeIcon = typeof mobIconSvg === "function"
    ? `<span class="mob-only mob-ic-wrap">${mobIconSvg("close", false, "mob-ic-svg")}</span><span class="desk-only">✕</span>`
    : "✕";
  return `<div class="modal-header-bar"><h3 style="margin:0;min-width:0;overflow-wrap:anywhere;">${title}</h3><button type="button" class="btn modal-close-btn" aria-label="${esc(closeLbl)}" onclick="closeModal()">${closeIcon}</button></div>`;
}

/** Render a recoverable error card with Try Again, Return to Hub, and Reload actions. */
function uiErrorCard(title, message, retryAction) {
  const _tr = (k, fb) => typeof t === "function" ? t(k, fb) : fb;
  return `<div class="card gold" style="max-width:620px;margin:2.5rem auto;text-align:center;padding:2rem 1.5rem;"><div style="font-size:2.1rem;margin-bottom:0.45rem;">⚠️</div><h2 style="margin:0 0 0.5rem;">${esc(title || _tr("common.errorTitle", "Something went wrong"))}</h2><p style="color:var(--text-dim);margin:0 0 1.2rem;font-size:0.9rem;">${esc(message || _tr("common.errorDesc", "An unexpected error occurred while rendering this section. Your saved data is safe."))}</p><div style="display:flex;flex-wrap:wrap;gap:0.55rem;justify-content:center;">${retryAction ? `<button type="button" class="btn primary" onclick="${retryAction}">${esc(_tr("common.tryAgain", "🔄 Try Again"))}</button>` : ""}<button type="button" class="btn gold" onclick="if(typeof navigate==='function')navigate('hub');else window.location.hash='#/hub';">${esc(_tr("common.returnHub", "🏠 Return to Hub"))}</button><button type="button" class="btn" onclick="window.location.reload()">${esc(_tr("common.reload", "↻ Reload"))}</button></div></div>`;
}

function uiBanner(variant, html) {
  const styles = {
    update: "background:linear-gradient(90deg,rgba(54,214,160,0.22),rgba(230,184,92,0.2));border-bottom:1px solid rgba(54,214,160,0.45);padding:0.45rem 1rem;text-align:center;font-size:0.82rem;color:#d8fff0;font-weight:700;",
    maintenance: "background:rgba(232,122,140,0.22);border-bottom:1px solid var(--rose);padding:0.42rem 1rem;text-align:center;font-size:0.82rem;color:#ffd0d8;font-weight:700;",
    announcement: "background:linear-gradient(90deg,rgba(230,184,92,0.22),rgba(230,184,92,0.1));border-bottom:1px solid var(--border-accent);padding:0.5rem 1rem;text-align:center;font-size:0.86rem;color:var(--gold-soft);font-weight:600;"
  };
  return `<div style="${styles[variant] || styles.announcement}">${html}</div>`;
}

function markSavedButtons() {
  const now = Date.now();
  document.querySelectorAll("form[onsubmit]").forEach(f => {
    const key = f.getAttribute("onsubmit") || "";
    const exp = _savedForms[key];
    const btn = f.querySelector("button[type='submit'], button:not([type]):not([onclick])");
    if (!btn) return;
    if (exp && exp > now) {
      if (!btn.dataset.origText) btn.dataset.origText = btn.textContent;
      btn.textContent = "✓ Saved";
      btn.disabled = true;
      btn.style.opacity = "0.78";
      setTimeout(() => {
        if ((_savedForms[key] || 0) <= Date.now() && btn.isConnected) {
          btn.textContent = btn.dataset.origText || "Save";
          btn.disabled = false;
          btn.style.opacity = "";
        }
      }, Math.max(80, exp - now + 30));
    }
  });
}

document.addEventListener("submit", (e) => {
  const f = e.target;
  if (!f || f.tagName !== "FORM") return;
  const key = f.getAttribute("onsubmit") || "";
  if (!key || !/admin|save|submit|add/i.test(key)) return;
  if (/ChangePassword|ResetAdminPass|CreateAccount|Migration|VipDossier|addRosterRow/i.test(key)) return;
  const now = Date.now();
  if ((_savedForms[key] || 0) > now) {
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  _savedForms[key] = now + 1500;
  const btn = f.querySelector("button[type='submit'], button:not([type]):not([onclick])");
  if (btn) {
    if (!btn.dataset.origText) btn.dataset.origText = btn.textContent;
    btn.textContent = "✓ Saved";
    btn.disabled = true;
    btn.style.opacity = "0.78";
    clearTimeout(btn._resetT);
    btn._resetT = setTimeout(() => {
      if (btn.isConnected && btn.disabled) {
        btn.textContent = btn.dataset.origText || "Save";
        btn.disabled = false;
        btn.style.opacity = "";
      }
    }, 1550);
  }
}, true);

document.addEventListener("input", (e) => {
  const f = e.target && e.target.closest ? e.target.closest("form[onsubmit]") : null;
  if (!f) return;
  const key = f.getAttribute("onsubmit") || "";
  if (_savedForms[key]) {
    delete _savedForms[key];
    const btn = f.querySelector("button[type='submit'], button:not([type]):not([onclick])");
    if (btn && btn.disabled) { clearTimeout(btn._resetT); btn.textContent = btn.dataset.origText || "Save"; btn.disabled = false; btn.style.opacity = ""; }
  }
}, true);

document.addEventListener("click", (e) => {
  const btn = e.target && e.target.closest ? e.target.closest("button[onclick]") : null;
  if (!btn) return;
  const oc = btn.getAttribute("onclick") || "";
  if (!/admin(Del|Remove|Undo|Redo|Approve|Reject|Restore|Dismiss)|approveAll/i.test(oc)) return;
  const now = Date.now();
  if ((_btnCooldowns[oc] || 0) > now) {
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  _btnCooldowns[oc] = now + 600;
}, true);
