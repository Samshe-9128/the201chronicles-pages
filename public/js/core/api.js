// ---------------------------------------------------------------------------
// CELLBLOCK 201 · CENTRALIZED API SERVICE LAYER (Cloudflare Pages D1 + R2)
// Zero top-level calls to store.js or later scripts (only reads AUTH_TOKEN_KEY from config.js).
// ---------------------------------------------------------------------------

let _apiLive = false, _r2Live = false, _authToken = "", _hasSession = false;
// Purge any legacy localStorage bearer token so session secrets remain HttpOnly cookie-only
try { localStorage.removeItem(AUTH_TOKEN_KEY); } catch (e) {}

/** Return true when the user has an active server session (HttpOnly cookie or Bearer fallback). */
function hasAuthSession() {
  return Boolean(_hasSession || _authToken);
}

/** Mark whether an HttpOnly cookie session is active. */
function setAuthSessionActive(active) {
  _hasSession = Boolean(active);
  if (!_hasSession) _authToken = "";
  try { localStorage.removeItem(AUTH_TOKEN_KEY); } catch (e) {}
}

/** Clear the active auth session flags and any legacy localStorage token. */
function clearAuthToken() {
  _hasSession = false;
  _authToken = "";
  try { localStorage.removeItem(AUTH_TOKEN_KEY); } catch (e) {}
}

/**
 * Execute an authenticated JSON/FormData request against /api/<path>
 * with same-origin HttpOnly cookies, AbortController timeout, safe JSON parsing, and unified 401 handling.
 */
/** Map HTTP status codes, technical jargon, and offline state to plain, human-friendly text. */
function friendlyHttpError(status, serverMsg, path) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "You're offline. Check your internet connection and try again.";
  }
  const raw = String(serverMsg || "").trim();
  const isTechnical = !raw
    || /^(server error|http|status|error)\s*\(?\d{3}\)?/i.test(raw)
    || /\b(400|401|403|404|409|413|429|500|502|503|504)\b/.test(raw)
    || /invalid json|invalid mime|failed to fetch|typeerror|syntaxerror|unauthorized|forbidden|csrf|sqlite|d1|r2/i.test(raw);

  if (status === 401 && path === "auth/login") {
    return "Wrong username or password. Please try again.";
  }
  if (!isTechnical && status < 500) return raw;
  if (status === 400) return "Couldn't submit your form. Please check your details and try again.";
  if (status === 401) return "Your session expired. Please sign in again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find what you were looking for.";
  if (status === 409) return "This entry already exists.";
  if (status === 413) return "Image is too large. Please choose a smaller photo.";
  if (status === 429) return "Too many attempts. Please wait a moment and try again.";
  if (status >= 500) return "Something went wrong on our end. Please try again in a moment.";
  return "Something went wrong. Please try again.";
}

async function apiCall(path, opts = {}) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    if (typeof setOfflineBanner === "function") setOfflineBanner(true);
    return {
      ok: false,
      status: 0,
      isOffline: true,
      isNetworkError: true,
      error: "You're offline. Check your internet connection and try again."
    };
  }
  const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : 12000;
  const fetchOpts = Object.assign({ credentials: "same-origin" }, opts);
  delete fetchOpts.timeoutMs;
  const isFormData = typeof FormData !== "undefined" && fetchOpts.body instanceof FormData;
  const headers = Object.assign(isFormData ? {} : { "content-type": "application/json" }, fetchOpts.headers || {});
  if (_authToken) headers["authorization"] = "Bearer " + _authToken;
  fetchOpts.headers = headers;

  let controller = null, timer = null;
  if (typeof AbortController !== "undefined" && !fetchOpts.signal) {
    controller = new AbortController();
    fetchOpts.signal = controller.signal;
    timer = setTimeout(() => { try { controller.abort(); } catch (e) {} }, timeoutMs);
  }

  try {
    const res = await fetch("/api/" + path, fetchOpts);
    if (res.status === 401 && hasAuthSession() && path !== "auth/login" && path !== "auth/change-password") {
      if (typeof closeModal === "function") closeModal(true);
      if (typeof ui !== "undefined") ui.vipAuthMode = "signin";
      if (typeof clearAuthSession === "function") clearAuthSession(false);
      else clearAuthToken();
      if (typeof toast === "function") toast("🔒 Your session expired. Please sign in again.");
      if (typeof navigate === "function") navigate("vip");
    }
    try {
      const data = await res.json();
      if (data && typeof data === "object") {
        if (typeof data.serverNow === "number" && typeof cb201SyncServerTime === "function") {
          cb201SyncServerTime(data.serverNow);
        }
        if (data.status === undefined) data.status = res.status;
        if (!res.ok && data.ok === false) data.error = friendlyHttpError(res.status, data.error, path);
      }
      return data;
    } catch (e) {
      return { ok: false, status: res.status, error: res.ok ? "Something went wrong. Please try again." : friendlyHttpError(res.status, "", path) };
    }
  } catch (err) {
    const isTimeout = Boolean(err && err.name === "AbortError");
    const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    if (isOffline && typeof setOfflineBanner === "function") setOfflineBanner(true);
    return {
      ok: false,
      status: 0,
      isTimeout,
      isOffline,
      isNetworkError: !isTimeout,
      error: isOffline
        ? "You're offline. Check your internet connection and try again."
        : (isTimeout ? "That took too long. Please try again." : "Couldn't reach the server. Check your internet connection and try again.")
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// --- Domain API Wrappers ---
async function apiHealth(ts) {
  return apiCall("health?_t=" + (ts || Date.now()), { cache: "no-store", timeoutMs: 6000 });
}

async function apiGetState(ts) {
  return apiCall("state?_t=" + (ts || Date.now()), { cache: "no-store", timeoutMs: 12000 });
}

async function apiGetOmarVideos(channelId) {
  return apiCall("omar-videos?channel=" + encodeURIComponent(channelId || LOCKED_OMAR_CHANNEL_ID), { timeoutMs: 10000 });
}

async function apiNewsInteract(payload) {
  return apiCall("public/news-interact", { method: "POST", body: JSON.stringify(payload) });
}

async function apiAuthLogin(username, password, alliance) {
  return apiCall("auth/login", { method: "POST", body: JSON.stringify({ username, password, alliance }) });
}

async function apiCheckUsername(username) {
  const u = String(username || "").trim();
  return apiCall("auth/check-username?u=" + encodeURIComponent(u), { cache: "no-store", timeoutMs: 6000 });
}

async function apiAuthRegister(username, password, label, alliance, serverNo, gameId) {
  return apiCall("auth/register", { method: "POST", body: JSON.stringify({ username, password, label, alliance, serverNo, gameId }) });
}

async function apiAuthLogout() {
  if (!_apiLive || !hasAuthSession()) return { ok: true };
  return apiCall("auth/logout", { method: "POST", timeoutMs: 5000 });
}

async function apiPollVote(pollId, optionIndex, prevIndex) {
  if (!_apiLive) return null;
  return apiCall("public/poll-vote", { method: "POST", body: JSON.stringify({ pollId, optionIndex, prevIndex }) });
}

async function apiCourtVote(caseId, verdict) {
  if (!_apiLive || !caseId) return null;
  return apiCall("public/court-vote", { method: "POST", body: JSON.stringify({ caseId, verdict }) });
}

async function apiFunHit(target) {
  if (!_apiLive) return null;
  return apiCall("public/fun-hit", { method: "POST", body: JSON.stringify({ target }) });
}

async function apiDeleteVipRequest(id) {
  if (!_apiLive || !hasAuthSession() || !id) return null;
  return apiCall("admin/vip-requests/" + encodeURIComponent(id), { method: "DELETE" });
}

async function apiUpdateSubmissionStatus(code, status) {
  if (!_apiLive || !hasAuthSession() || !code) return null;
  return apiCall("admin/submissions/" + encodeURIComponent(code), { method: "PATCH", body: JSON.stringify({ status }) });
}

function canUploadToR2() {
  if (!_apiLive || !_r2Live || !hasAuthSession() || typeof isSamAdmin !== "function") return false;
  return Boolean(isSamAdmin());
}

function canMemberUploadToR2() {
  return Boolean(_apiLive && _r2Live && hasAuthSession());
}

async function apiUploadMedia(blob, filename, folder) {
  if (!_apiLive || !_r2Live || !hasAuthSession()) {
    return { ok: false, error: "Photo uploads are temporarily unavailable. Please try again shortly." };
  }
  const fd = new FormData();
  fd.append("file", blob, filename || "upload.webp");
  if (folder) fd.append("folder", folder);
  return apiCall("admin/upload", { method: "POST", body: fd, timeoutMs: 25000 });
}

async function apiMemberUploadMedia(blob, filename) {
  if (!_apiLive || !_r2Live || !hasAuthSession()) {
    return { ok: false, error: "Photo uploads are temporarily unavailable. Please try again shortly." };
  }
  const fd = new FormData();
  fd.append("file", blob, filename || "member.webp");
  return apiCall("member/upload", { method: "POST", body: fd, timeoutMs: 25000 });
}

async function apiCreateMemberGallery(payload) {
  return apiCall("member/gallery", { method: "POST", body: JSON.stringify(payload) });
}

async function apiUpdateMemberGallery(id, payload) {
  return apiCall("member/gallery/" + encodeURIComponent(id), { method: "PUT", body: JSON.stringify(payload) });
}

async function apiDeleteMemberGallery(id) {
  return apiCall("member/gallery/" + encodeURIComponent(id), { method: "DELETE" });
}

async function apiInteractMemberGallery(payload) {
  return apiCall("member/gallery/interact", { method: "POST", body: JSON.stringify(payload) });
}

async function apiSaveMemberHomePrefs(homePrefs) {
  if (!_apiLive || !hasAuthSession()) return { ok: false };
  return apiCall("member/home-prefs", { method: "PUT", body: JSON.stringify({ homePrefs }) });
}

async function apiUpdateMemberProfile(payload) {
  if (!_apiLive || !hasAuthSession()) return { ok: false, error: "Sign in required." };
  return apiCall("member/profile", { method: "PUT", body: JSON.stringify(payload) });
}

async function apiSaveInboxRead(readAt) {
  if (!_apiLive || !hasAuthSession()) return { ok: false };
  return apiCall("member/inbox-read", { method: "PUT", body: JSON.stringify({ readAt: readAt || new Date().toISOString() }) });
}

async function apiOwnerUpdateMemberProfile(payload) {
  if (!_apiLive || !hasAuthSession()) return { ok: false, error: "Owner sign-in required." };
  return apiCall("admin/member-profile", { method: "PUT", body: JSON.stringify(payload) });
}

async function apiDeleteMedia(url) {
  const s = String(url || "").trim();
  if (!_apiLive || !_r2Live || !hasAuthSession() || !s.startsWith("/api/media/")) return null;
  const key = s.slice("/api/media/".length);
  if (!key) return null;
  return apiCall("admin/media/" + encodeURIComponent(key), { method: "DELETE", timeoutMs: 10000 }).catch(() => null);
}

async function apiGetAuditLogs(limit = 40) {
  if (!_apiLive || !hasAuthSession()) return { ok: false, logs: [] };
  const lim = Math.min(200, Math.max(1, Number(limit) || 40));
  return apiCall("admin/audit-logs?limit=" + encodeURIComponent(lim), { method: "GET", timeoutMs: 12000 });
}

function extractR2MediaUrls(node, out) {
  const found = out || new Set();
  if (!node) return found;
  if (typeof node === "string") {
    if (node.startsWith("/api/media/")) found.add(node);
    return found;
  }
  if (Array.isArray(node)) {
    for (const item of node) extractR2MediaUrls(item, found);
  } else if (typeof node === "object") {
    for (const val of Object.values(node)) extractR2MediaUrls(val, found);
  }
  return found;
}

// --- Cloud Sync Wrappers ---

async function syncKV(key) {
  if (!_apiLive || !hasAuthSession()) return true;
  const res = await apiCall("admin/kv/" + encodeURIComponent(key), { method: "PUT", body: JSON.stringify({ value: state[key] }) });
  if (!res || !res.ok) {
    const msg = (res && res.error) ? res.error : "Please try again.";
    if (typeof toast === "function") toast("⚠️ Couldn't save your changes. " + msg);
    try {
      const fresh = await apiGetState();
      if (fresh && fresh.ok && fresh.state && typeof applyFreshCloudState === "function") {
        applyFreshCloudState(fresh, true);
      }
    } catch (e) {}
    return false;
  }
  return true;
}

async function syncMemberSubmit(kind, payload, qItem, mySub) {
  if (!_apiLive) return;
  const endpoint = hasAuthSession() ? "member/submit" : ((kind === "riddle" || kind === "court") ? "public/fun-suggest" : "");
  if (!endpoint) return;
  const res = await apiCall(endpoint, { method: "POST", body: JSON.stringify({ kind, payload, alliance: (state.vipUser && state.vipUser.alliance) || "201", author: (payload && payload.author) || "Visitor" }) });
  if (res && res.ok && res.item && res.item.id) {
    mutateSilent(() => {
      if (qItem) qItem.id = res.item.id;
      if (mySub) mySub.id = res.item.id;
    });
  } else if (!res || !res.ok) {
    mutateSilent(() => {
      if (qItem && Array.isArray(state.pendingQueue)) {
        const qi = state.pendingQueue.indexOf(qItem);
        if (qi >= 0) state.pendingQueue.splice(qi, 1);
      }
      if (mySub && Array.isArray(state.mySubmissions)) {
        const mi = state.mySubmissions.indexOf(mySub);
        if (mi >= 0) state.mySubmissions.splice(mi, 1);
      }
    });
    if (typeof toast === "function") toast("⚠️ Couldn't send your submission. " + ((res && res.error) || "Please try again."));
    if (typeof render === "function") render();
  }
}

async function syncPendingDecision(id, action, opts) {
  if (!_apiLive || !hasAuthSession() || !id) return true;
  const skipKvAppend = Boolean(opts && opts.skipKvAppend);
  const res = action === "approve"
    ? await apiCall("admin/pending/" + encodeURIComponent(id) + "/approve", { method: "POST", body: JSON.stringify({ skipKvAppend }) })
    : await apiCall("admin/pending/" + encodeURIComponent(id), { method: "DELETE" });
  if (!res || !res.ok) {
    if (typeof toast === "function") toast("⚠️ Couldn't update that approval. " + ((res && res.error) || "Please try again."));
    if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
    return false;
  }
  return true;
}


async function syncPublicRosterUpsert(payload) {
  if (!_apiLive || !hasAuthSession()) return null;
  return await apiCall("public/roster-upsert", { method: "POST", body: JSON.stringify(payload) });
}

async function syncPublicSubmission(payload) {
  if (!_apiLive) return null;
  const res = await apiCall("public/submissions", { method: "POST", body: JSON.stringify(payload) });
  return res && res.ok ? res.code : null;
}

async function fetchPublicReceipt(code) {
  if (!_apiLive) return null;
  const res = await apiCall("public/submissions/" + encodeURIComponent(code));
  return res && res.ok ? res.submission : null;
}

async function syncPublicScore(entry) {
  if (!_apiLive) return true;
  const res = await apiCall("public/score", { method: "POST", body: JSON.stringify(entry) });
  if (res && res.ok && Array.isArray(res.leaderboard)) {
    mutateSilent(() => { state.leaderboard = res.leaderboard; });
    if (typeof render === "function") render();
    return true;
  }
  if (typeof toast === "function") toast("⚠️ Couldn't save your score. " + ((res && res.error) || "Please try again."));
  if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
  return false;
}

async function syncAdminsFromCloud() {
  if (!_apiLive || !hasAuthSession()) return;
  const res = await apiCall("admin/admins");
  if (res && res.ok && Array.isArray(res.admins)) {
    const activeUname = state.vipUser && state.vipUser.adminUsername ? String(state.vipUser.adminUsername).toLowerCase() : "";
    const activeRow = activeUname
      ? ((state.admins || []).find(a => a && String(a.username || "").toLowerCase() === activeUname) ||
         ((state.vipUser.isOwner || state.vipUser.isAdmin) ? {
           username: state.vipUser.adminUsername,
           pass: "",
           label: state.vipUser.name || state.vipUser.adminUsername,
           isOwner: Boolean(state.vipUser.isOwner),
           roleTier: state.vipUser.roleTier || (state.vipUser.isOwner ? "owner" : "admin"),
           rank: Number(state.vipUser.rank || (state.vipUser.isOwner ? 100 : 50)),
           perms: state.vipUser.perms || {}
         } : null))
      : null;
    const ownerRow = activeRow || (state.admins || []).find(a => a && a.isOwner);
    const merged = [];
    res.admins.forEach(a => {
      if (a && a.username && !merged.some(m => m.username.toLowerCase() === String(a.username).toLowerCase())) {
        merged.push(a);
      }
    });
    if (ownerRow && !merged.some(m => m.username.toLowerCase() === String(ownerRow.username || "").toLowerCase())) {
      merged.unshift(ownerRow);
    }
    mutateSilent(() => { state.admins = merged; });
    if (ui && ui.route === "admin" && ui.adminSection === "accounts") render();
  }
}

async function refreshCloudStateNow() {
  if (!_apiLive) return false;
  try {
    const fresh = await apiGetState();
    if (fresh && fresh.ok && fresh.state && typeof applyFreshCloudState === "function") {
      applyFreshCloudState(fresh, true);
      return true;
    }
  } catch (e) {}
  return false;
}

async function apiChangePassword(currentPassword, newPassword) {
  if (!_apiLive || !hasAuthSession()) return { ok: false, error: "Please connect to the live server to change your password." };
  return apiCall("auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });
}


async function apiSetAdminSuspended(username, suspended) {
  if (!_apiLive || !hasAuthSession()) return { ok: false, error: "Please connect to the live server to update this account." };
  return apiCall("admin/admins/" + encodeURIComponent(username) + "/suspend", {
    method: "POST",
    body: JSON.stringify({ suspended: Boolean(suspended) })
  });
}


async function apiRestoreBatch(kv, reason, label) {
  if (!_apiLive || !hasAuthSession()) return null;
  return apiCall("admin/restore-batch", {
    method: "POST",
    body: JSON.stringify({ kv, reason: reason || "undo", label: label || "" }),
    timeoutMs: 20000
  });
}

