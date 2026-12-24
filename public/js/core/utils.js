// ---------------------------------------------------------------------------
// CELLBLOCK 201 · SHARED PURE UTILITIES & DEDUPLICATED HELPERS
// Function declarations ONLY — zero top-level execution depending on later scripts.
// ---------------------------------------------------------------------------

// --- Escaping, Formatting & Debounce Utilities ---
/** Escape HTML special characters for safe template interpolation. */
function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Escape a string for safe single-quoted JS inline handler interpolation. */
function escJs(s) {
  return esc(String(s || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\r?\n/g, " "));
}

/** Format a Date (or trusted server now) as a compact readable date, e.g. "19 Dec 2026". */
function formatShortDate(dateObj) {
  const d = dateObj || new Date(typeof cb201Now === "function" ? cb201Now() : Date.now());
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Return today's ISO date (YYYY-MM-DD) in Server Time (UTC-02:00) using trusted server clock. */
function getServerTodayIso() {
  const nowMs = typeof cb201Now === "function" ? cb201Now() : Date.now();
  const st = new Date(nowMs - APP_CONFIG.SERVER_TZ_OFFSET_MS);
  return st.toISOString().slice(0, 10);
}

/** Cancel any pending debounced search or filter render timers. */
function cancelPendingSearchRender() {
  clearTimeout(window._searchRenderTimer);
  window._searchRenderTimer = null;
  clearTimeout(window._qsDebounceTimer);
  window._qsDebounceTimer = null;
  clearTimeout(window._cmdDebounceTimer);
  window._cmdDebounceTimer = null;
}

/** Debounce renderKeepFocus() while preserving the live input's cursor position. */
function renderKeepFocusDebounced(inp, delayMs) {
  const id = inp && inp.id ? inp.id : "";
  clearTimeout(window._searchRenderTimer);
  window._searchRenderTimer = setTimeout(() => {
    window._searchRenderTimer = null;
    const live = (id && document.getElementById(id)) || (inp && inp.isConnected ? inp : null);
    if (live && typeof renderKeepFocus === "function") renderKeepFocus(live);
  }, delayMs || 150);
}

// --- RFC-4180 CSV Line Parser ---
function parseCsvLine(line) {
  const out = [];
  let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') { inQ = false; }
      else { cur += ch; }
    } else {
      if (ch === '"') { inQ = true; }
      else if (ch === ",") { out.push(cur.trim()); cur = ""; }
      else { cur += ch; }
    }
  }
  out.push(cur.trim());
  return out;
}

// --- Clipboard Helper ---
function copyTextValue(txt, okMsg) {
  const val = String(txt == null ? "" : txt);
  const fallbackCopy = () => {
    const ta = document.createElement("textarea");
    ta.value = val;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, val.length); } catch (e) {}
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    toast(ok ? (okMsg || "Copied!") : `Code: ${val}`);
  };
  if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
    navigator.clipboard.writeText(val).then(() => toast(okMsg || "Copied!")).catch(fallbackCopy);
  } else {
    fallbackCopy();
  }
}

/** Safely parse a JSON string, returning fallback on empty or malformed input. */
function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined || raw === "") return fallback;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

/** Strip internal role suffixes like "(Owner)" or "(Admin)" from public display names. */
function cleanPublicDisplayName(raw) {
  return String(raw || "")
    .replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
}

/** Resolve a user's alliance code directly from their saved profile / session. */
function getUserProfileAlliance(username) {
  const uKey = String(username || "").trim().toLowerCase();
  const prof = (uKey && typeof state !== "undefined" && state.accountProfiles && state.accountProfiles[uKey])
    ? state.accountProfiles[uKey]
    : null;
  if (prof && prof.alliance && String(prof.alliance).trim()) {
    return String(prof.alliance).trim();
  }
  if (typeof state !== "undefined" && state.vipUser) {
    const curKey = String(state.vipUser.username || "").trim().toLowerCase();
    if ((!uKey || uKey === curKey) && state.vipUser.alliance && String(state.vipUser.alliance).trim()) {
      return String(state.vipUser.alliance).trim();
    }
  }
  if (prof && prof.wardenId && typeof getWardens === "function") {
    const w = getWardens().find(x => x && x.id === prof.wardenId);
    if (w && w.alliance) return String(w.alliance).trim();
  }
  return "";
}

/** Format public comment/post author as "[ALLIANCE] Name" with zero role titles like "(Owner)". */
function formatCommentAuthorTag(rawName, explicitAlliance, username) {
  const clean = cleanPublicDisplayName(rawName) || cleanPublicDisplayName(username) || "Member";
  if (/^\[[^\]]+\]\s+/.test(clean)) return clean;
  const al = String(explicitAlliance || getUserProfileAlliance(username) || "").trim();
  return al ? `[${al}] ${clean}` : clean;
}

/** Detect if an author/profile belongs to Sam for signature styling. */
function isSamIdentity(rawName, username) {
  const u = String(username || "").trim().toLowerCase();
  if (u === "sam" || u === "mdsam" || u === "owner") return true;
  if (typeof state !== "undefined" && state.vipUser && typeof isOwner === "function" && isOwner()) {
    const ownU = String(state.vipUser.username || "").trim().toLowerCase();
    if (u && ownU && u === ownU) return true;
  }
  const stripped = cleanPublicDisplayName(rawName).replace(/^\[[^\]]+\]\s*/, "").trim().toLowerCase();
  return stripped === "sam";
}

/** Render a safely escaped author/profile name with Sam's unique colorful signature font when matched. */
function renderStyledAuthorHtml(displayText, username) {
  const txt = String(displayText || "Member");
  if (!isSamIdentity(txt, username)) return esc(txt);
  const m = txt.match(/^(\[[^\]]+\]\s*)(.+)$/);
  if (m) {
    return `<span class="sam-sig-al">${esc(m[1])}</span><span class="sam-sig-name">${esc(m[2])}</span>`;
  }
  return `<span class="sam-sig-name">${esc(txt)}</span>`;
}

// --- Client-Side Image Compression (D1-safe raster validation & size budget) ---
const MAX_D1_IMAGE_DATA_CHARS = 185000; // ~138 KB binary, safely under 220k server cap & 512 KB site_kv limit
const MAX_RAW_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB pre-compression safety cap

function compressImageFile(file, maxDim, quality, cb, opts) {
  if (!file) return;
  const squarePng = Boolean(opts && opts.squarePng);
  const mime = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  if (mime === "image/svg+xml" || name.endsWith(".svg") || (mime && !/^image\/(png|jpeg|jpg|webp|gif)$/.test(mime))) {
    if (typeof toast === "function") toast("⚠️ Only PNG, JPG, WebP, or GIF images are allowed.");
    return;
  }
  if ((file.size || 0) > MAX_RAW_UPLOAD_BYTES) {
    if (typeof toast === "function") toast("⚠️ Image is too large. Please choose a smaller photo.");
    return;
  }
  const origKB = Math.max(1, Math.round((file.size || 0) / 1024));
  const rd = new FileReader();
  rd.onerror = () => { if (typeof toast === "function") toast("⚠️ Couldn't read that photo. Please try another image."); };
  rd.onload = () => {
    const raw = String(rd.result || "");
    if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(raw)) {
      if (typeof toast === "function") toast("⚠️ Only PNG, JPG, WebP, or GIF images are allowed.");
      return;
    }
    if (!squarePng && origKB <= 120 && raw.length <= MAX_D1_IMAGE_DATA_CHARS) {
      cb(raw, origKB + " KB");
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        const encodeCanvas = (canvas, preferWebp, q) => {
          if (preferWebp) {
            const webp = canvas.toDataURL("image/webp", q);
            if (webp.startsWith("data:image/webp;base64,")) return webp;
          }
          return canvas.toDataURL("image/jpeg", q);
        };
        if (squarePng) {
          let sz = maxDim || 128;
          cv.width = sz; cv.height = sz;
          const ctx = cv.getContext("2d");
          const scale = Math.min(sz / (img.width || 1), sz / (img.height || 1));
          const w = (img.width || 1) * scale, h = (img.height || 1) * scale;
          ctx.drawImage(img, (sz - w) / 2, (sz - h) / 2, w, h);
          let out = cv.toDataURL("image/png");
          if (out.length > MAX_D1_IMAGE_DATA_CHARS) out = encodeCanvas(cv, true, 0.82);
          if (out.length > MAX_D1_IMAGE_DATA_CHARS) {
            if (typeof toast === "function") toast("⚠️ Image is too large for database storage. Please choose a smaller image.");
            return;
          }
          const newKB = Math.max(1, Math.round((out.length * 0.75) / 1024));
          cb(out, newKB < origKB ? `${origKB} KB → ${newKB} KB` : newKB + " KB");
          return;
        }
        const baseMax = maxDim || 960;
        const baseScale = Math.min(1, baseMax / Math.max(img.width || 1, img.height || 1));
        const scaleSteps = [1, 0.8, 0.64, 0.48];
        const qSteps = [quality || 0.82, 0.72, 0.6, 0.48];
        let best = "";
        for (const sf of scaleSteps) {
          const w = Math.max(1, Math.round((img.width || 1) * baseScale * sf));
          const h = Math.max(1, Math.round((img.height || 1) * baseScale * sf));
          cv.width = w; cv.height = h;
          const ctx = cv.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          for (const q of qSteps) {
            const candidate = encodeCanvas(cv, true, q);
            if (!best || candidate.length < best.length) best = candidate;
            if (candidate.length <= MAX_D1_IMAGE_DATA_CHARS) {
              best = candidate;
              break;
            }
          }
          if (best && best.length <= MAX_D1_IMAGE_DATA_CHARS) break;
        }
        const chosen = (raw.length <= MAX_D1_IMAGE_DATA_CHARS && (!best || raw.length <= best.length)) ? raw : best;
        if (!chosen || chosen.length > MAX_D1_IMAGE_DATA_CHARS) {
          if (typeof toast === "function") toast("⚠️ Image is too large for database storage even after compression. Try a smaller image.");
          return;
        }
        const newKB = Math.max(1, Math.round((chosen.length * 0.75) / 1024));
        cb(chosen, newKB < origKB ? `${origKB} KB → ${newKB} KB` : origKB + " KB");
      } catch (err) {
        if (raw.length <= MAX_D1_IMAGE_DATA_CHARS) cb(raw, origKB + " KB");
        else if (typeof toast === "function") toast("⚠️ Could not compress image under the database size limit.");
      }
    };
    img.onerror = () => {
      if (typeof toast === "function") toast("⚠️ Invalid or unsupported image file.");
    };
    img.src = raw;
  };
  rd.readAsDataURL(file);
}

function isSafeImageUrl(val) {
  const s = String(val || "").trim();
  if (!s || /[\u0000-\u001f<>"']/.test(s)) return false;
  if (/^data:image\/svg\+xml/i.test(s) || /^javascript:/i.test(s) || /^vbscript:/i.test(s)) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(s)) return true;
  if (/^https?:\/\//i.test(s) || ((s.startsWith("./") || s.startsWith("/")) && !s.startsWith("//"))) {
    const pathOnly = s.split(/[?#]/)[0].toLowerCase();
    if (pathOnly.endsWith(".svg") && !pathOnly.startsWith("./assets/") && !pathOnly.startsWith("/assets/")) return false;
    return true;
  }
  return false;
}

function safeImgSrc(val, fallback) {
  const s = String(val || "").trim();
  return isSafeImageUrl(s) ? s : (fallback || "");
}

function safeHexColor(val, fallback) {
  const s = String(val || "").trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : (fallback || "#f5c451");
}

function safeYtId(val) {
  const s = String(val || "").trim();
  return /^[A-Za-z0-9_-]{6,20}$/.test(s) ? s : "";
}

function dataUrlToBlob(dataUrl) {
  const m = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i.exec(String(dataUrl || ""));
  if (!m) return null;
  const mime = m[1].toLowerCase() === "image/jpg" ? "image/jpeg" : m[1].toLowerCase();
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

const MAX_R2_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB server cap

/**
 * Unified image uploader:
 * - Validates safe raster formats (PNG/JPG/WebP/GIF only, strictly blocks SVG).
 * - Compresses/resizes client-side for fast mobile loading.
 * - Uploads to Cloudflare R2 (/api/admin/upload) when live & permitted, returning /api/media/<key>.
 * - Gracefully falls back to D1-safe compressed base64 in local preview/offline or non-admin member flows.
 */
function uploadImageSmart(file, opts) {
  if (!file) return;
  const cfg = opts || {};
  const maxDim = Number(cfg.maxDim) > 0 ? Number(cfg.maxDim) : 1280;
  const quality = Number(cfg.quality) > 0 ? Number(cfg.quality) : 0.84;
  const squarePng = Boolean(cfg.squarePng);
  const folder = cfg.folder || "posters";
  const allowR2 = cfg.allowR2 !== false;
  const onStatus = typeof cfg.onStatus === "function" ? cfg.onStatus : null;
  const onDone = typeof cfg.onDone === "function" ? cfg.onDone : null;

  const mime = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  if (mime === "image/svg+xml" || name.endsWith(".svg") || (mime && !/^image\/(png|jpeg|jpg|webp|gif)$/.test(mime))) {
    if (typeof toast === "function") toast("⚠️ Only PNG, JPG, WebP, or GIF images are allowed.");
    return;
  }
  if ((file.size || 0) > MAX_RAW_UPLOAD_BYTES) {
    if (typeof toast === "function") toast("⚠️ Image is too large. Please choose a smaller photo.");
    return;
  }

  const isMemberUpload = Boolean(cfg.memberUpload);
  const useR2 = allowR2 && (isMemberUpload
    ? (typeof canMemberUploadToR2 === "function" && canMemberUploadToR2())
    : (typeof canUploadToR2 === "function" && canUploadToR2()));
  const modalSubmitBtn = document.querySelector("#modal-root form button[type='submit']");
  let _lockedBtnHtml = "";
  const lockSubmit = (lbl) => {
    if (!modalSubmitBtn || modalSubmitBtn.dataset.uploadLocked === "1") return;
    _lockedBtnHtml = modalSubmitBtn.innerHTML;
    modalSubmitBtn.dataset.uploadLocked = "1";
    modalSubmitBtn.disabled = true;
    modalSubmitBtn.classList.add("is-busy");
    modalSubmitBtn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span>${esc(lbl || "Uploading...")}`;
  };
  const unlockSubmit = () => {
    if (!modalSubmitBtn || modalSubmitBtn.dataset.uploadLocked !== "1") return;
    delete modalSubmitBtn.dataset.uploadLocked;
    modalSubmitBtn.disabled = false;
    modalSubmitBtn.classList.remove("is-busy");
    if (_lockedBtnHtml) modalSubmitBtn.innerHTML = _lockedBtnHtml;
  };

  if (!useR2) {
    lockSubmit("Preparing image...");
    const isAdminOfflineR2 = allowR2 && typeof isSamAdmin === "function" && isSamAdmin() && typeof _r2Live !== "undefined" && !_r2Live;
    compressImageFile(file, Math.min(maxDim, 1080), Math.min(quality, 0.82), (dataUrl, info) => {
      unlockSubmit();
      const tag = isAdminOfflineR2 ? `${info} · D1 fallback (R2 offline)` : info;
      if (onStatus) onStatus("Ready (" + tag + ")");
      if (onDone) onDone(dataUrl, tag);
    }, { squarePng });
    return;
  }

  const origKB = Math.max(1, Math.round((file.size || 0) / 1024));
  const uploadBlob = async (blob, outExt, sizeLabel) => {
    if (!blob || blob.size <= 0) {
      unlockSubmit();
      if (typeof toast === "function") toast("⚠️ Couldn't prepare that photo. Please try another image.");
      return;
    }
    if (blob.size > MAX_R2_UPLOAD_BYTES) {
      unlockSubmit();
      if (typeof toast === "function") toast("⚠️ Image is too large. Please choose a smaller photo.");
      if (onStatus) onStatus("");
      return;
    }
    lockSubmit("Uploading photo...");
    if (onStatus) onStatus("☁️ Uploading photo...");
    try {
      const res = isMemberUpload && typeof apiMemberUploadMedia === "function"
        ? await apiMemberUploadMedia(blob, `member-${Date.now()}.${outExt}`)
        : await apiUploadMedia(blob, `${folder}-${Date.now()}.${outExt}`, folder);
      if (res && res.ok && res.url) {
        const label = `${sizeLabel} · Cloud`;
        if (onStatus) onStatus("☁️ Photo uploaded (" + sizeLabel + ")");
        if (onDone) onDone(res.url, label);
      } else {
        if (onStatus) onStatus("");
        if (typeof toast === "function") toast("⚠️ Couldn't upload that photo. " + ((res && res.error) || "Please try again."));
      }
    } finally {
      unlockSubmit();
    }
  };

  // Preserve animated GIFs directly when under 5 MB (canvas strips animation frames)
  if (!squarePng && mime === "image/gif") {
    if (file.size <= MAX_R2_UPLOAD_BYTES) {
      uploadBlob(file, "gif", origKB + " KB");
    } else {
      if (typeof toast === "function") toast("⚠️ Image is too large. Please choose a smaller GIF.");
    }
    return;
  }

  lockSubmit("Preparing photo...");
  const rd = new FileReader();
  rd.onerror = () => { unlockSubmit(); if (typeof toast === "function") toast("⚠️ Couldn't read that photo. Please try another image."); };
  rd.onload = () => {
    const raw = String(rd.result || "");
    if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(raw)) {
      unlockSubmit();
      if (typeof toast === "function") toast("⚠️ Only PNG, JPG, WebP, or GIF images are allowed.");
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        if (squarePng) {
          const sz = maxDim || 128;
          cv.width = sz; cv.height = sz;
          const ctx = cv.getContext("2d");
          const scale = Math.min(sz / (img.width || 1), sz / (img.height || 1));
          const w = (img.width || 1) * scale, h = (img.height || 1) * scale;
          ctx.drawImage(img, (sz - w) / 2, (sz - h) / 2, w, h);
          const pngUrl = cv.toDataURL("image/png");
          const blob = dataUrlToBlob(pngUrl);
          const newKB = Math.max(1, Math.round((blob ? blob.size : 0) / 1024));
          uploadBlob(blob, "png", newKB < origKB ? `${origKB} KB → ${newKB} KB` : newKB + " KB");
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 1) * scale));
        const h = Math.max(1, Math.round((img.height || 1) * scale));
        cv.width = w; cv.height = h;
        const ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        let outUrl = cv.toDataURL("image/webp", quality);
        let outExt = "webp";
        if (!outUrl.startsWith("data:image/webp;base64,")) {
          outUrl = cv.toDataURL("image/jpeg", quality);
          outExt = "jpg";
        }
        const outBlob = dataUrlToBlob(outUrl);
        if (outBlob && outBlob.size < file.size) {
          const newKB = Math.max(1, Math.round(outBlob.size / 1024));
          uploadBlob(outBlob, outExt, `${origKB} KB → ${newKB} KB`);
        } else if (file.size <= MAX_R2_UPLOAD_BYTES) {
          const origExt = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[mime] || outExt;
          uploadBlob(file, origExt, origKB + " KB");
        } else {
          const newKB = Math.max(1, Math.round((outBlob ? outBlob.size : 0) / 1024));
          uploadBlob(outBlob, outExt, `${origKB} KB → ${newKB} KB`);
        }
      } catch (err) {
        if (file.size <= MAX_R2_UPLOAD_BYTES) {
          const origExt = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[mime] || "jpg";
          uploadBlob(file, origExt, origKB + " KB");
        } else {
          unlockSubmit();
          if (typeof toast === "function") toast("⚠️ Image is too large. Please choose a smaller photo.");
        }
      }
    };
    img.onerror = () => {
      unlockSubmit();
      if (typeof toast === "function") toast("⚠️ Couldn't read that photo. Please choose a PNG, JPG, WebP, or GIF image.");
    };
    img.src = raw;
  };
  rd.readAsDataURL(file);
}

// --- Shared Auth Session Teardown ---
function clearAuthSession(resetUndoSnap, fromStorageEvent) {
  const wasSignedIn = Boolean(state && state.vipUser);
  if (typeof clearAuthToken === "function") clearAuthToken();
  else {
    if (typeof _authToken !== "undefined") _authToken = "";
    try { localStorage.removeItem(AUTH_TOKEN_KEY); } catch (e) {}
  }
  if (wasSignedIn && !fromStorageEvent) {
    try { localStorage.setItem("cb201_auth_sync", "logout:" + Date.now()); } catch (e) {}
  }
  state.vipUser = null;
  state.auditLog = [];
  state.snapshots = [];
  state.trashBin = [];
  state.pendingQueue = [];
  state.mySubmissions = [];
  state.vipRequests = [];
  state.submissions = {};
  state.roster = [];
  state.admins = [];
  if (typeof _adminsSyncedOnce !== "undefined") _adminsSyncedOnce = false;
  saveState();
}

// --- Shared Pending-Queue Payload Dispatch ---
function applyPendingPayload(item) {
  if (!item) return "";
  if (item.kind === "riddle") {
    state.riddles = state.riddles || [];
    state.riddles.push(item.payload);
    return "riddles";
  }
  if (item.kind === "court") {
    state.courtCases = state.courtCases || [];
    state.courtCases.push(item.payload);
    return "courtCases";
  }
  if (item.kind === "board") {
    state.boardPosts = state.boardPosts || [];
    state.boardPosts.push(item.payload);
    return "boardPosts";
  }
  if (item.kind === "video") {
    state.omarVideos = state.omarVideos || [];
    state.omarVideos.unshift(item.payload);
    return "omarVideos";
  }
  if (item.kind === "roster") {
    state.roster = state.roster || [];
    state.roster.push(item.payload);
    return "roster";
  }
  if (item.kind === "gallery") {
    state.galleryExtra = state.galleryExtra || [];
    state.galleryExtra.unshift(item.payload);
    return "galleryExtra";
  }
  if (item.kind === "trivia") {
    state.triviaQuestions = state.triviaQuestions || [];
    state.triviaQuestions.push(item.payload);
    return "triviaQuestions";
  }
  if (item.kind === "giftcode") {
    state.giftCodes = state.giftCodes || [];
    state.giftCodes.unshift(item.payload);
    return "giftCodes";
  }
  if (item.kind === "event") {
    state.events = state.events || [];
    state.events.push(item.payload);
    return "events";
  }
  if (item.kind === "news") {
    const list = typeof getNewsArticles === "function" ? getNewsArticles() : (state.newsArticles = state.newsArticles || []);
    list.unshift(item.payload);
    return "newsArticles";
  }
  if (item.kind === "poll") {
    state.polls = state.polls || [];
    state.polls.unshift(item.payload);
    return "polls";
  }
  return "";
}

// --- Shared Featured Poster Lightbox ---
/** Open a full-width lightbox modal for a featured community poster. */
function openFeaturedPosterModal(title, imgSrc) {
  openModal(`<h3 style="margin-bottom:0.75rem;">${esc(title)}</h3><img src="${esc(imgSrc)}" decoding="async" style="width:100%;height:auto;border-radius:12px;border:1px solid var(--gold);"><div style="text-align:right;margin-top:0.85rem;"><button class="btn gold" onclick="closeModal()">Close</button></div>`);
}
