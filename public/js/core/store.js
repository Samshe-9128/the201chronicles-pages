// ---------------------------------------------------------------------------
// CELLBLOCK 201 · CENTRALIZED STATE STORE, SAFE STORAGE & UNDO/REDO MANAGER
// Loads immediately after data.js so DEFAULT_STATE is available.
// ---------------------------------------------------------------------------

let _lastQuotaToastAt = 0;

/** Read a key from localStorage without throwing in private/restricted browsers. */
function safeStorageGet(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch (e) {
    return fallback;
  }
}

/** Write a key to localStorage with throttled user notification on quota errors. */
function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    const now = Date.now();
    if (now - _lastQuotaToastAt > 15000 && typeof toast === "function") {
      _lastQuotaToastAt = now;
      toast("⚠️ Browser storage full or restricted — changes may not save locally.");
    }
    return false;
  }
}

function loadState() {
  const fallback = JSON.parse(JSON.stringify(DEFAULT_STATE));
  try {
    const raw = safeStorageGet(STORE_KEY, null);
    if (!raw) return fallback;
    const parsed = safeJsonParse(raw, null);
    if (!parsed || typeof parsed !== "object") return fallback;
    const merged = Object.assign(fallback, parsed);
    merged.siteConfig = Object.assign({}, DEFAULT_STATE.siteConfig, merged.siteConfig || {}, { omarChannel: LOCKED_OMAR_CHANNEL_URL });
    if (!Array.isArray(merged.omarVideos) || merged.omarVideos.every(v => !v || !v.youtubeId)) {
      merged.omarVideos = JSON.parse(JSON.stringify(DEFAULT_STATE.omarVideos));
    }
    if (!Array.isArray(merged.riddles)) merged.riddles = JSON.parse(JSON.stringify(DEFAULT_STATE.riddles));
    if (!merged._riddlePackV3) {
      const legacyIds = new Set(Array.from({ length: 18 }, (_, i) => "rid-" + (i + 1)));
      const customClean = merged.riddles.filter(x => {
        if (!x || !x.id || legacyIds.has(x.id)) return false;
        const ans = String(x.answer || "").trim();
        return /^[A-Za-z0-9-]+$/.test(ans) && !/\s/.test(ans);
      });
      const seeded = JSON.parse(JSON.stringify(DEFAULT_STATE.riddles));
      const seededIds = new Set(seeded.map(x => x.id));
      customClean.forEach(c => { if (!seededIds.has(c.id)) seeded.push(c); });
      merged.riddles = seeded;
      merged._riddlePackV2 = true;
      merged._riddlePackV3 = true;
    }
    if (!Array.isArray(merged.boardPosts)) merged.boardPosts = JSON.parse(JSON.stringify(DEFAULT_STATE.boardPosts));
    if (!Array.isArray(merged.roster)) merged.roster = JSON.parse(JSON.stringify(DEFAULT_STATE.roster));
    if (!Array.isArray(merged.r4Gallery)) merged.r4Gallery = JSON.parse(JSON.stringify(DEFAULT_STATE.r4Gallery));
    if (!merged._r4SeedV1) {
      if (merged.r4Gallery.length === 0) merged.r4Gallery = JSON.parse(JSON.stringify(DEFAULT_STATE.r4Gallery));
      merged._r4SeedV1 = true;
    }
    if (!merged._r4SeedV3) {
      const existingR4 = new Set(merged.r4Gallery.map(x => x && x.id));
      DEFAULT_STATE.r4Gallery.forEach(item => {
        if (item && !existingR4.has(item.id)) merged.r4Gallery.push(JSON.parse(JSON.stringify(item)));
      });
      merged._r4SeedV2 = true;
      merged._r4SeedV3 = true;
    }
    if (!Array.isArray(merged.memberGallery)) merged.memberGallery = [];
    if (!merged.accountRanks || typeof merged.accountRanks !== "object" || Array.isArray(merged.accountRanks)) merged.accountRanks = {};
    if (!merged.accountWardens || typeof merged.accountWardens !== "object" || Array.isArray(merged.accountWardens)) merged.accountWardens = {};
    if (!merged.accountProfiles || typeof merged.accountProfiles !== "object" || Array.isArray(merged.accountProfiles)) merged.accountProfiles = {};
    if (!Array.isArray(merged.courtCases)) merged.courtCases = JSON.parse(JSON.stringify(DEFAULT_STATE.courtCases));
    if (!Array.isArray(merged.triviaQuestions)) merged.triviaQuestions = JSON.parse(JSON.stringify(DEFAULT_STATE.triviaQuestions));
    if (!merged._contentPolishV1) {
      if (merged.boardPosts.some(p => String((p && p.text) || "").includes("[Add Server 201"))) {
        merged.boardPosts = JSON.parse(JSON.stringify(DEFAULT_STATE.boardPosts));
      }
      if (merged.roster.some(r => String((r && r.heroes) || "").includes("[Add main"))) {
        merged.roster = JSON.parse(JSON.stringify(DEFAULT_STATE.roster));
      }
      const cIds = new Set(merged.courtCases.map(x => x && x.id));
      DEFAULT_STATE.courtCases.forEach(dc => { if (!cIds.has(dc.id)) merged.courtCases.push(JSON.parse(JSON.stringify(dc))); });
      const tIds = new Set(merged.triviaQuestions.map(x => x && x.id));
      DEFAULT_STATE.triviaQuestions.forEach(dt => { if (!tIds.has(dt.id)) merged.triviaQuestions.push(JSON.parse(JSON.stringify(dt))); });
      merged._contentPolishV1 = true;
    }
    if (!Array.isArray(merged.newsArticles)) merged.newsArticles = JSON.parse(JSON.stringify(DEFAULT_STATE.newsArticles));
    if (!merged._newsPackV2) {
      merged.newsArticles = merged.newsArticles.map(a => Object.assign({}, a, { featured: false }));
      const nIds = new Set(merged.newsArticles.map(x => x && x.id));
      const latest = DEFAULT_STATE.newsArticles.find(x => x.id === "news-omar-needs-glasses");
      if (latest && !nIds.has(latest.id)) merged.newsArticles.unshift(JSON.parse(JSON.stringify(latest)));
      merged._newsPackV2 = true;
    }
    merged.lang = typeof resolveInitialLang === "function"
      ? resolveInitialLang()
      : (typeof detectBrowserLang === "function" ? detectBrowserLang() : "en");
    return merged;
  } catch (e) {
    fallback.lang = typeof resolveInitialLang === "function"
      ? resolveInitialLang()
      : (typeof detectBrowserLang === "function" ? detectBrowserLang() : "en");
    return fallback;
  }
}

let state = loadState();
if (typeof safeStorageGet === "function") {
  const _audioPref = safeStorageGet("cb201_audio_pref", null);
  if (_audioPref === "off") state.fxMuted = true;
  else if (_audioPref === "on" || _audioPref === null) state.fxMuted = false;
}
if (typeof resolveInitialLang === "function") {
  state.lang = resolveInitialLang();
}
if (typeof applyDocumentLang === "function") applyDocumentLang(state.lang);

function saveState() {
  try {
    safeStorageSet(STORE_KEY, JSON.stringify(state));
  } catch (e) {}
}

/** Run background state updates and persist cleanly. */
function mutateSilent(fn) {
  if (typeof fn === "function") fn();
  saveState();
}

function applyFreshCloudState(st, silent) {
  if (!st || !st.ok || !st.state) return;
  const _prevLang = state.lang;
  Object.assign(state, st.state);
  if (_prevLang) state.lang = _prevLang;
  // Clear auth-restricted collections whenever server state omits them (e.g. signed out or permission revoked)
  if (!Object.prototype.hasOwnProperty.call(st.state, "roster")) state.roster = [];
  if (!Object.prototype.hasOwnProperty.call(st.state, "vipRequests")) state.vipRequests = [];
  if (!Object.prototype.hasOwnProperty.call(st.state, "submissions")) state.submissions = {};
  if (!Object.prototype.hasOwnProperty.call(st.state, "pendingQueue")) state.pendingQueue = [];
  if (!Object.prototype.hasOwnProperty.call(st.state, "trashBin")) state.trashBin = [];
  if (!Object.prototype.hasOwnProperty.call(st.state, "snapshots")) state.snapshots = [];
  if (!Object.prototype.hasOwnProperty.call(st.state, "auditLog")) state.auditLog = [];
  if (!Object.prototype.hasOwnProperty.call(st.state, "mySubmissions")) state.mySubmissions = [];
  if (typeof DEFAULT_STATE !== "undefined" && DEFAULT_STATE.siteConfig) {
    state.siteConfig = Object.assign({}, DEFAULT_STATE.siteConfig, state.siteConfig || {}, { omarChannel: typeof LOCKED_OMAR_CHANNEL_URL !== "undefined" ? LOCKED_OMAR_CHANNEL_URL : (state.siteConfig && state.siteConfig.omarChannel) });
  }
  if (!Array.isArray(st.state.newsArticles) && typeof DEFAULT_STATE !== "undefined" && Array.isArray(DEFAULT_STATE.newsArticles)) {
    state.newsArticles = JSON.parse(JSON.stringify(DEFAULT_STATE.newsArticles));
  }
  if (st.session) {
    if (typeof setAuthSessionActive === "function") setAuthSessionActive(true);
    const rawTier = String(st.session.roleTier || "").toLowerCase();
    const rawRank = Number(st.session.rank || (st.session.isOwner ? 100 : 10));
    const isOwn = Boolean(st.session.isOwner || rawTier === "owner");
    const isAdm = Boolean(isOwn || rawTier === "admin" || rawTier === "coadmin" || rawTier === "moderator" || rawRank >= 40);
    const prevAlliance = (state.vipUser && state.vipUser.alliance) || "HAV";
    const sTier = isOwn ? "owner" : (isAdm ? "admin" : "member");
    const sRank = isOwn ? 100 : (isAdm ? 50 : 10);
    state.vipUser = {
      name: st.session.label, alliance: prevAlliance,
      isAdmin: isAdm,
      isOwner: isOwn,
      roleTier: sTier,
      rank: sRank,
      adminUsername: isAdm ? st.session.username : null,
      username: st.session.username,
      perms: isOwn ? (st.session.perms || {}) : {}
    };
    if (isAdm) {
      state.admins = state.admins || [];
      const ex = state.admins.find(a => String((a && a.username) || "").toLowerCase() === String(st.session.username || "").toLowerCase());
      if (ex) { ex.label = st.session.label; ex.isOwner = isOwn; ex.roleTier = sTier; ex.rank = sRank; ex.perms = isOwn ? (st.session.perms || {}) : {}; }
      else state.admins.push({ username: st.session.username, pass: "", label: st.session.label, isOwner: isOwn, roleTier: sTier, rank: sRank, perms: isOwn ? (st.session.perms || {}) : {} });
    }
    if (isOwn && (!_adminsSyncedOnce || (ui && ui.route === "admin" && ui.adminSection === "accounts"))) {
      _adminsSyncedOnce = true;
      syncAdminsFromCloud();
    }
  } else if (typeof hasAuthSession === "function" && hasAuthSession()) {
    clearAuthSession(false);
    toast("🔒 Your session ended — please sign in again.");
  }
  if (typeof _lastSyncAt !== "undefined") _lastSyncAt = Date.now();
  mutateSilent(null, true);
  if (typeof isUserBusyEditing === "function" && isUserBusyEditing()) {
    if (typeof _pendingLiveRefresh !== "undefined") _pendingLiveRefresh = true;
  } else {
    if (typeof _pendingLiveRefresh !== "undefined") _pendingLiveRefresh = false;
    render();
    if (!silent) toast("🔄 Live data updated!");
  }
}
