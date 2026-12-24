const PAGES = { hub: renderHub, recent: renderRecentPostsPage, inbox: renderPersonalInboxPage, help: renderHelpPage, news: renderNews, whoami: renderWhoAmI, omar: renderOmarTV, vip: renderVIP, board: renderBoard, events: renderAlliances, alliances: renderAlliances, gallery: renderGallery, profile: renderProfilePage, report: renderReportIssuePage, privacy: renderPrivacyGuidelinesPage, arcade: renderArcade, migrate: renderMigrate, admin: renderAdmin };

function toggleMobileDrawer(force) {
  const next = typeof force === "boolean" ? force : !ui.menuOpen;
  ui.menuOpen = next;
  document.body.classList.toggle("drawer-open", next);
  const strip = document.querySelector(".nav-strip");
  const backdrop = document.querySelector(".drawer-backdrop");
  if (strip && backdrop) {
    strip.classList.toggle("open", next);
    backdrop.classList.toggle("open", next);
    if (next) {
      const list = strip.querySelector(".nav-list");
      if (list) list.scrollTop = 0;
    }
    const mbnBtns = document.querySelectorAll(".mobile-bottom-nav .mbn-btn");
    const menuBtn = mbnBtns.length >= 5 ? mbnBtns[4] : null;
    if (menuBtn) {
      menuBtn.classList.toggle("active", next);
      menuBtn.setAttribute("aria-expanded", next ? "true" : "false");
    }
    const topToggle = document.querySelector(".top-actions .mobile-toggle");
    if (topToggle) topToggle.setAttribute("aria-expanded", next ? "true" : "false");
    if (typeof syncMobileUxAfterRender === "function") syncMobileUxAfterRender();
    return;
  }
  render();
}

function stToLocal(hhmm) {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "—";
  const stH = Number(m[1]), stM = Number(m[2]);
  if (stH > 23 || stM > 59) return "—";
  const now = new Date(typeof cb201Now === "function" ? cb201Now() : Date.now());
  const utcDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), stH + 2, stM, 0));
  return utcDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function syncRouteSeoMeta() {
  try {
    const siteName = (state.siteConfig && state.siteConfig.siteName) || "Cellblock 201";
    const r = ui.route || "hub";
    let pageTitle = `${siteName} · Server 201 Community Hub`;
    if (r === "news") {
      const activeArt = ui.activeNewsId ? (getNewsArticles() || []).find(a => a && a.id === ui.activeNewsId) : null;
      pageTitle = activeArt ? `${activeArt.title} · ${siteName}` : `Chronicles Newsroom · ${siteName}`;
    } else if (r === "whoami") pageTitle = `Who Am I? Riddles · ${siteName}`;
    else if (r === "omar") pageTitle = `Omar TV · ${siteName}`;
    else if (r === "vip") pageTitle = `VIP Lounge & Roster · ${siteName}`;
    else if (r === "board") pageTitle = `Community Board & Rules · ${siteName}`;
    else if (r === "alliances") pageTitle = `Alliances & Events · ${siteName}`;
    else if (r === "gallery") pageTitle = `Gallery & Wardens · ${siteName}`;
    else if (r === "recent") pageTitle = `Recent Posts · ${siteName}`;
    else if (r === "help") pageTitle = `Help Center · ${siteName}`;
    else if (r === "arcade") {
      const gMeta = (ui.activeArcadeGame && typeof getArcadeGameMeta === "function") ? getArcadeGameMeta(ui.activeArcadeGame) : null;
      pageTitle = gMeta ? `${gMeta.title} · Cellblock Arcade · ${siteName}` : `Cellblock Arcade · ${siteName}`;
    }
    else if (r === "migrate") pageTitle = `Server 201 Migration · ${siteName}`;
    else if (r === "admin") pageTitle = `${isOwner() ? "Owner Hub" : "Admin Hub"} · ${siteName}`;
    else if (r === "notfound") pageTitle = `Page Not Found · ${siteName}`;
    if (document.title !== pageTitle) document.title = pageTitle;

    const shouldNoIndex = r === "admin" || r === "vip" || r === "notfound";
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (shouldNoIndex) {
      if (!robotsMeta) {
        robotsMeta = document.createElement("meta");
        robotsMeta.setAttribute("name", "robots");
        document.head.appendChild(robotsMeta);
      }
      if (robotsMeta.getAttribute("content") !== "noindex, nofollow") {
        robotsMeta.setAttribute("content", "noindex, nofollow");
      }
    } else if (robotsMeta) {
      robotsMeta.remove();
    }
  } catch (e) {}
}

function render() {
  const appEl = document.getElementById("app");
  if (!appEl) return;
  try {
    if (ui.route === "admin" && !isSamAdmin()) {
      ui.route = "hub";
      try { if (location.hash === "#/admin") history.replaceState(null, "", "#/hub"); } catch (e) {}
    }
    if (document.body) document.body.dataset.route = ui.route || "hub";
    syncRouteSeoMeta();
    const nav = t("nav");
    const mostUsedNav = ["hub", "recent", "news", "alliances", "vip", "board", "gallery", "arcade"];
    const exploreNav = ["omar", "migrate"];
    const navOrder = [...mostUsedNav, ...exploreNav];
    const staffHubLabel = isOwner() ? "Owner Hub" : "Admin Hub";
    const getNavLabel = (id) => (nav && nav[id]) || (id === "recent" ? "✨ Posts" : id);
    const signedInUser = state.vipUser && state.vipUser.name ? state.vipUser : null;
    const signedInKey = signedInUser && signedInUser.username ? String(signedInUser.username).trim().toLowerCase() : "";
    const signedInProf = (signedInKey && state.accountProfiles && state.accountProfiles[signedInKey]) || {};
    const signedInDisplay = signedInUser ? ((typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(signedInProf.displayName || signedInUser.name) : (signedInProf.displayName || signedInUser.name)) || signedInUser.name) : "";
    const signedInShort = signedInDisplay ? signedInDisplay.slice(0, 9) : "";
    const signedInAlliance = signedInUser ? (signedInProf.alliance || signedInUser.alliance || "") : "";
    const signedInAvatar = signedInProf.avatar ? (typeof safeImgSrc === "function" ? safeImgSrc(signedInProf.avatar, "") : signedInProf.avatar) : "";
    const inboxUnreadCount = typeof getPersonalInboxUnreadCount === "function" ? getPersonalInboxUnreadCount() : 0;
    const maintLocked = Boolean(state.maintenance && state.maintenance.active) && !isSamAdmin() && ui.route !== "vip";
    const renderNotFound = () => `<div class="card gold" style="max-width:580px;margin:3rem auto;text-align:center;padding:2.4rem 1.5rem;"><div style="font-size:2.4rem;margin-bottom:0.45rem;">🧭</div><h2 style="margin:0 0 0.45rem;">Page Not Found</h2><p style="color:var(--text-dim);margin:0 0 1.25rem;font-size:0.9rem;">We couldn't find that page in Cellblock 201.</p><div style="display:flex;flex-wrap:wrap;gap:0.55rem;justify-content:center;"><button type="button" class="btn primary" onclick="navigate('hub')">🏠 Return to Home</button><button type="button" class="btn" onclick="navigate('news')">📰 Open News</button></div></div>`;
    const view = maintLocked
      ? () => `<div class="card gold" style="max-width:620px;margin:3rem auto;text-align:center;padding:2.5rem 1.5rem;"><div style="font-size:2.4rem;margin-bottom:0.5rem;">🚧</div><h2>${esc(t("common.maintTitle"))}</h2><p style="color:var(--text-dim);margin:0.65rem 0 1.25rem;">${esc((state.maintenance && state.maintenance.message) || "Updating Server 201 Hub — back shortly!")}</p><button class="btn gold" onclick="navigate('vip')">${esc(t("common.adminSignIn"))}</button></div>`
      : (ui.route === "notfound" ? renderNotFound : (Object.prototype.hasOwnProperty.call(PAGES, ui.route) ? PAGES[ui.route] : renderHub));
    let mainHtml = "";
    try {
      mainHtml = view();
    } catch (viewErr) {
      console.error("[Cellblock 201] View render error (" + ui.route + "):", viewErr);
      mainHtml = uiErrorCard("", "", "render()");
    }
    const annRaw = (state.announcement && state.announcement.active && state.announcement.text) ? state.announcement.text : "";
    const annText = annRaw ? ((typeof getDynamicTranslated === "function" && getDynamicTranslated("announcement:top", annRaw)) || annRaw) : "";
    const renderNavBtn = (id, tierCls) => {
      const lbl = getNavLabel(id);
      const cleanLbl = typeof mobStripEmoji === "function" ? mobStripEmoji(lbl) : lbl;
      const isTile = tierCls === "mob-nav-tile";
      return `<button type="button" class="nav-btn ${tierCls} ${ui.route===id?"active":""}" onclick="${id==="news"?"ui.activeNewsId=null;":(id==="omar"?"ui.activeOmarVideoId=null;":(id==="arcade"?"ui.activeArcadeGame=null;":""))}navigate('${id}')"><span class="mob-only ${isTile ? "mob-tile-inner" : "mob-nav-row"}"><span class="mob-nav-ic">${typeof mobIconSvg === "function" ? mobIconSvg(id, ui.route === id, "mob-ic-svg") : ""}</span><span class="mob-nav-lbl">${esc(cleanLbl)}</span>${isTile ? "" : `<span class="mob-nav-chev">${typeof mobIconSvg === "function" ? mobIconSvg("chevron-right", false, "mob-chev-svg") : ""}</span>`}</span><span class="desk-only">${esc(lbl)}</span></button>`;
    };
    appEl.innerHTML = `
      ${(typeof _updateAvailableBuild !== "undefined" && _updateAvailableBuild) ? uiBanner("update", `${esc(t("common.updateReady"))} <button class="btn gold" style="padding:0.16rem 0.65rem;font-size:0.74rem;margin-left:0.5rem;" onclick="triggerAppHardRefresh()">${esc(t("common.updateNow"))}</button>`) : ""}
      ${(state.maintenance && state.maintenance.active && isSamAdmin()) ? uiBanner("maintenance", `🚧 MAINTENANCE MODE ACTIVE — Only Owner & Admins can browse the site right now. ${isOwner() ? `<button class="btn" style="padding:0.12rem 0.5rem;font-size:0.72rem;margin-left:0.5rem;" onclick="toggleMaintenanceMode()">Turn OFF</button>` : ""}`) : ""}
      ${annRaw ? uiBanner("announcement", `<span ${typeof trAttr === "function" ? trAttr(annRaw, "announcement:top") : ""}>${esc(annText)}</span>${typeof renderDynamicTranslateBtn === "function" ? ` ${renderDynamicTranslateBtn("announcement", "top", "padding:0.1rem 0.42rem;font-size:0.68rem;margin-left:0.45rem;opacity:0.82;")}` : ""}`) : ""}<header class="topbar">
        <div class="topbar-inner">
          <a href="#/hub" class="brand" onclick="event.preventDefault();navigate('hub')">
            <div class="brand-badge notranslate">201</div>
            <div>
              <div class="brand-name notranslate">${esc((state.siteConfig||{}).siteName || "Cellblock 201")}</div>
              <div class="brand-tag" ${typeof trAttr === "function" ? trAttr((state.siteConfig||{}).siteTag || "Server 201 · Original Community Hub") : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", (state.siteConfig||{}).siteTag || "Server 201 · Original Community Hub")) || (state.siteConfig||{}).siteTag || "Server 201 · Original Community Hub")}</div>
            </div>
          </a>
          <div class="top-actions"><button class="btn" onclick="openQuickSearch()" aria-label="Quick Search" title="Quick Search (Ctrl+K)">${typeof mobIconSvg === "function" ? `<span class="mob-only mob-ic-wrap">${mobIconSvg("search", false, "mob-top-svg")}</span><span class="desk-only">🔍</span>` : "🔍"}</button><button type="button" class="btn inbox-bell-btn" onclick="openPersonalInbox()" aria-label="Personal Inbox" title="Personal Inbox">🔔${inboxUnreadCount ? `<span class="inbox-bell-badge">${inboxUnreadCount > 99 ? "99+" : inboxUnreadCount}</span>` : ""}</button><button type="button" class="btn desk-only" onclick="openManageHomeModal()" aria-label="Manage Home" title="Manage Home Layout">⚙️</button><button type="button" class="btn desk-only" onclick="navigate('help')" aria-label="Help Center" title="Help Center">❓</button><span id="st-live-clock" class="chip notranslate" style="font-variant-numeric:tabular-nums;">🕒 --:-- ST</span>
            ${typeof renderLangSelector === "function" ? renderLangSelector(false) : ""}
            <button type="button" class="btn gold mob-account-pill" aria-label="${esc(signedInDisplay || t('openVip'))}" onclick="${signedInKey ? `openProfileByIdentity('${escJs(signedInKey)}','${escJs(signedInDisplay)}','${escJs(signedInKey)}')` : `navigate('vip')`}">${typeof mobIconSvg === "function" ? `<span class="mob-only mob-vip-btn">${signedInAvatar ? `<img class="mob-top-avatar" src="${esc(signedInAvatar)}" alt="">` : mobIconSvg("vip", ui.route === "vip" || ui.route === "profile", "mob-top-svg")}<span class="mob-vip-lbl notranslate">${esc(signedInShort || "VIP")}</span></span><span class="desk-only">🔐 ${signedInDisplay ? esc(signedInDisplay) : esc(t("openVip"))}</span>` : `🔐<span class="desk-only"> ${signedInDisplay ? esc(signedInDisplay) : esc(t("openVip"))}</span>`}</button>
            <button type="button" class="btn mobile-toggle" aria-label="${esc(ui.menuOpen ? t('common.close') : t('mbn.more'))}" aria-expanded="${ui.menuOpen ? "true" : "false"}" onclick="toggleMobileDrawer()">${typeof mobIconSvg === "function" ? mobIconSvg(ui.menuOpen ? "close" : "more", Boolean(ui.menuOpen), "mob-top-svg") : (ui.menuOpen ? "✕" : "☰")}</button>
          </div>
        </div>
        <div class="nav-strip ${ui.menuOpen ? "open" : ""}" role="navigation" aria-label="Main Navigation">
          <div class="mob-drawer-head">
            <div class="brand" style="min-width:0;">
              <div class="brand-badge notranslate">201</div>
              <div class="brand-name notranslate">${esc((state.siteConfig||{}).siteName || "Cellblock 201")}</div>
            </div>
            <button type="button" class="btn modal-close-btn" aria-label="${esc(t('common.close'))}" onclick="toggleMobileDrawer(false)">${typeof mobIconSvg === "function" ? mobIconSvg("close", false, "mob-ic-svg") : "✕"}</button>
          </div>
          <nav class="nav-list">
            <div class="mob-only mob-drawer-profile" onclick="${signedInKey ? `toggleMobileDrawer(false);openProfileByIdentity('${escJs(signedInKey)}','${escJs(signedInDisplay)}','${escJs(signedInKey)}')` : `toggleMobileDrawer(false);navigate('vip')`}">
              <div class="mob-dp-avatar">${signedInAvatar ? `<img src="${esc(signedInAvatar)}" alt="">` : (signedInDisplay ? esc(signedInDisplay.charAt(0).toUpperCase()) : "🔐")}</div>
              <div class="mob-dp-info">
                <div class="mob-dp-name">${signedInDisplay ? `${signedInAlliance ? `<span class="chip gold" style="font-size:0.65rem;padding:0.08rem 0.36rem;margin-right:0.3rem;">${esc(signedInAlliance)}</span>` : ""}${esc(signedInDisplay)}` : "Sign In / Join VIP"}</div>
                <div class="mob-dp-sub">${signedInDisplay ? "Tap to open your profile →" : "Unlock photos, inbox alerts & roster"}</div>
              </div>
            </div>
            <div class="mob-only mob-drawer-sec-title">Most Used</div>
            ${mostUsedNav.map(id => renderNavBtn(id, "mob-nav-tile")).join("")}
            <div class="mob-only mob-drawer-sec-title">More &amp; Explore</div>
            ${exploreNav.map(id => renderNavBtn(id, "mob-nav-rare")).join("")}${isSamAdmin() ? `<button type="button" class="nav-btn mob-nav-staff ${ui.route==="admin"?"active":""}" onclick="navigate('admin')"><span class="mob-only mob-nav-row"><span class="mob-nav-ic">${typeof mobIconSvg === "function" ? mobIconSvg("admin", ui.route === "admin", "mob-ic-svg") : ""}</span><span class="mob-nav-lbl">${esc(staffHubLabel)}</span>${getPendingCount() ? `<span class="mob-nav-badge">${getPendingCount()}</span>` : ""}<span class="mob-nav-chev">${typeof mobIconSvg === "function" ? mobIconSvg("chevron-right", false, "mob-chev-svg") : ""}</span></span><span class="desk-only">🛡️ ${esc(staffHubLabel)}${getPendingCount() ? ` (${getPendingCount()})` : ""}</span></button>` : ""}
            <div class="mob-drawer-extras">
              <div class="mob-drawer-section-lbl">Tools &amp; Help</div>
              <div class="mob-drawer-tools">
                <button type="button" class="btn mob-tool-btn" onclick="toggleMobileDrawer(false);openPersonalInbox()"><span>🔔 Inbox${inboxUnreadCount ? ` (${inboxUnreadCount})` : ""}</span></button>
                <button type="button" class="btn mob-tool-btn" onclick="toggleMobileDrawer(false);openManageHomeModal()"><span>⚙️ Home Layout</span></button>
                <button type="button" class="btn mob-tool-btn" onclick="toggleMobileDrawer(false);navigate('help')"><span>❓ Help Center</span></button>
                <button type="button" class="btn mob-tool-btn" onclick="toggleMobileDrawer(false);openReportIssueModal()"><span>🐛 Report Issue</span></button>
              </div>
              <div class="mob-drawer-section-lbl" style="margin-top:0.2rem;">Effects &amp; Language</div>
              <div class="mob-drawer-ambient">
                <button type="button" class="btn mob-amb-btn ${!state.fxMuted ? "is-on" : ""}" onclick="toggleSiteSound(event)"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg(state.fxMuted ? "sound-off" : "sound-on", !state.fxMuted, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(state.fxMuted ? t("common.musicOff") : t("common.musicOn")) : (state.fxMuted ? t("common.musicOff") : t("common.musicOn")))}</span></button>
                <button type="button" class="btn mob-amb-btn ${!(state.duckPaused || (window.innerWidth<=640&&!ui.mobSpritesOn)) ? "is-on" : ""}" onclick="mutateSilent(()=>{if(window.innerWidth<=640&&!ui.mobSpritesOn){ui.mobSpritesOn=true;state.duckPaused=false;}else{state.duckPaused=!state.duckPaused;}});syncActors();render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("duck", !(state.duckPaused || (window.innerWidth<=640&&!ui.mobSpritesOn)), "mob-ic-svg") : ""}</span><span>Ducky</span></button>
                <button type="button" class="btn mob-amb-btn ${!(state.bodPaused || (window.innerWidth<=640&&!ui.mobSpritesOn)) ? "is-on" : ""}" onclick="mutateSilent(()=>{if(window.innerWidth<=640&&!ui.mobSpritesOn){ui.mobSpritesOn=true;state.bodPaused=false;}else{state.bodPaused=!state.bodPaused;}});syncActors();render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("bolt", !(state.bodPaused || (window.innerWidth<=640&&!ui.mobSpritesOn)), "mob-ic-svg") : ""}</span><span>BOD</span></button>
                ${typeof isChristmasWindowOpen === "function" && isChristmasWindowOpen() ? `<button type="button" class="btn mob-amb-btn ${typeof isChristmasThemeActive === "function" && isChristmasThemeActive() ? "is-on" : ""}" onclick="toggleChristmasTheme()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("sparkles", typeof isChristmasThemeActive === "function" && isChristmasThemeActive(), "mob-ic-svg") : ""}</span><span>${typeof isChristmasThemeActive === "function" && isChristmasThemeActive() ? "Xmas" : "Classic"}</span></button>` : ""}
              </div>
              <div class="mob-drawer-stack">
                ${typeof renderLangSelector === "function" ? renderLangSelector(true) : ""}
              </div>
            </div>
          </nav>
        </div>
        ${typeof renderXmasFairyLightsHtml === "function" ? renderXmasFairyLightsHtml() : ""}
      </header>
      <div class="drawer-backdrop ${ui.menuOpen ? "open" : ""}" onclick="toggleMobileDrawer(false)"></div>
      ${typeof renderXmasMobileDesktopTipHtml === "function" ? renderXmasMobileDesktopTipHtml() : ""}
      <main>${typeof renderXmasPageAccentHtml === "function" ? renderXmasPageAccentHtml(ui.route) : ""}${mainHtml}</main>
      <footer style="max-width:1180px;margin:2rem auto 5.2rem;padding:1.25rem 1.25rem 0;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.85rem;font-size:0.8rem;color:var(--text-muted);">
        <div>
          <strong style="color:var(--gold-soft);">Cellblock 201</strong> · Server 201 · <strong>UTC-02:00</strong>
          <span style="margin-left:0.45rem;" class="chip" title="${typeof _lastSyncAt !== 'undefined' && _lastSyncAt ? 'Last synced: ' + new Date(_lastSyncAt).toLocaleTimeString() : 'Auto-refresh active'}">${esc((typeof _apiLive !== "undefined" && _apiLive) ? t("common.live") : t("common.local"))}</span>
          ${(typeof _apiLive !== "undefined" && _apiLive) ? `<button type="button" class="btn" aria-label="Refresh live data" style="padding:0.15rem 0.5rem;font-size:0.72rem;margin-left:0.35rem;" onclick="checkForLiveUpdates(true)" title="Check for updates & refresh live data">🔄</button>` : ""}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;">
          <a href="#/news" onclick="event.preventDefault();ui.activeNewsId=null;navigate('news')">${esc(t("footer.news"))}</a>
          <a href="#/board" onclick="event.preventDefault();navigate('board')">${esc(t("footer.rulesGuides"))}</a>
          <a href="#/alliances" onclick="event.preventDefault();navigate('alliances')">${esc(t("footer.events"))}</a>
          <a href="#/omar" onclick="event.preventDefault();ui.activeOmarVideoId=null;navigate('omar')">${esc(t("footer.omar"))}</a>
          <a href="#/arcade" onclick="event.preventDefault();navigate('arcade')">${esc(t("footer.arcade"))}</a>
          <a href="#/migrate" onclick="event.preventDefault();navigate('migrate')">${esc(t("footer.migrate"))}</a>
          <a href="#/inbox" onclick="event.preventDefault();openPersonalInbox()">🔔 Inbox</a>
          <a href="#/help" onclick="event.preventDefault();navigate('help')">❓ Help Center</a>
          <a href="#/report" onclick="event.preventDefault();openReportIssueModal()">🐛 Report Bug / Abuse</a>
          <a href="#/privacy" onclick="event.preventDefault();openPrivacyGuidelinesModal()">🔒 Privacy & Guidelines</a>
        </div>
      </footer>
      <div class="ambient-dock">
        <span class="desk-only">🍽️ Ducky: <strong>${state.duckEaten}</strong></span>
        <span class="desk-only">💥 BOD: <strong>${state.bodWhips}</strong></span>
        <button type="button" class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;" onclick="mutateSilent(()=>{state.duckPaused=!state.duckPaused;});syncActors();render()">🦆 ${esc(state.duckPaused ? t("common.show") : t("common.hide"))}</button>
        <button type="button" class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;" onclick="mutateSilent(()=>{state.bodPaused=!state.bodPaused;});syncActors();render()">💥 ${esc(state.bodPaused ? t("common.show") : t("common.hide"))}</button>
        <button type="button" id="sound-toggle-btn" class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;" title="${state.fxMuted ? 'Play Server 201 Anthem & SFX' : 'Stop Music & SFX'}" onclick="toggleSiteSound(event)">${esc(state.fxMuted ? t("common.musicOff") : t("common.musicOn"))}</button>
        ${typeof isChristmasWindowOpen === "function" && isChristmasWindowOpen() ? `<button type="button" id="xmas-toggle-btn" class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;" title="Toggle Christmas 3D Theme" onclick="toggleChristmasTheme()">${typeof isChristmasThemeActive === "function" && isChristmasThemeActive() ? "🎄 Xmas" : "✨ Classic"}</button>` : ""}
      </div>
      <nav class="mobile-bottom-nav" aria-label="Mobile Navigation">
        <div class="mbn-active-pill" aria-hidden="true"></div>
        <button type="button" class="mbn-btn ${ui.route==="hub"?"active":""}" ${ui.route==="hub"?"aria-current=\"page\"":""} onclick="navigate('hub')"><span class="mbn-ic">${typeof mobIconSvg === "function" ? mobIconSvg("hub", ui.route === "hub") : "🏠"}</span><span class="mbn-lbl">${esc(t("mbn.hub"))}</span></button>
        <button type="button" class="mbn-btn ${ui.route==="recent"||ui.route==="profile"?"active":""}" ${ui.route==="recent"?"aria-current=\"page\"":""} onclick="navigate('recent')"><span class="mbn-ic">${typeof mobIconSvg === "function" ? mobIconSvg("recent", ui.route === "recent" || ui.route === "profile") : "✨"}</span><span class="mbn-lbl">Posts</span></button>
        <button type="button" class="mbn-btn ${ui.route==="news"?"active":""}" ${ui.route==="news"?"aria-current=\"page\"":""} onclick="ui.activeNewsId=null;navigate('news')"><span class="mbn-ic">${typeof mobIconSvg === "function" ? mobIconSvg("news", ui.route === "news") : "📰"}</span><span class="mbn-lbl">${esc(t("mbn.news"))}</span></button>
        <button type="button" class="mbn-btn ${ui.route==="alliances"?"active":""}" ${ui.route==="alliances"?"aria-current=\"page\"":""} onclick="navigate('alliances')"><span class="mbn-ic">${typeof mobIconSvg === "function" ? mobIconSvg("alliances", ui.route === "alliances") : "⚔️"}</span><span class="mbn-lbl">${esc(t("mbn.events"))}</span></button>
        <button type="button" class="mbn-btn ${ui.menuOpen?"active":""}" aria-expanded="${ui.menuOpen ? "true" : "false"}" onclick="toggleMobileDrawer()"><span class="mbn-ic">${typeof mobIconSvg === "function" ? mobIconSvg("more", Boolean(ui.menuOpen)) : "☰"}${isSamAdmin() && getPendingCount() ? `<span class="mbn-dot" aria-hidden="true"></span>` : ""}</span><span class="mbn-lbl">${esc(t("mbn.more"))}</span></button>
      </nav>
    `;
    document.body.classList.toggle("drawer-open", Boolean(ui.menuOpen));
    if (ui.route !== "news" || !ui.activeNewsId) {
      const qb = document.getElementById("article-quick-bar");
      if (qb) qb.remove();
      const rp = document.getElementById("article-read-progress");
      if (rp) rp.remove();
    }
    applyLiveSpriteImages();
    updateServerClock();
    markSavedButtons();
    hydrateMobileTables();
    scrollActiveStripItemsIntoView();
    if (typeof syncMobileUxAfterRender === "function") syncMobileUxAfterRender();
    if (typeof syncDesktop3DAfterRender === "function") syncDesktop3DAfterRender();
    if (typeof scheduleAutoTranslateDom === "function") scheduleAutoTranslateDom();
    if (typeof syncChristmasTheme === "function") syncChristmasTheme(ui.route);
    if (typeof syncBgAnthemAutoPause === "function") syncBgAnthemAutoPause();
  } catch (err) {
    console.error("[Cellblock 201] Fatal render error:", err);
    appEl.innerHTML = uiErrorCard("Display Recovery", "Cellblock 201 hit an unexpected rendering error. Your saved data is safe.", "render()");
  }
}
function hydrateMobileTables() {
  document.querySelectorAll(".table-wrap table").forEach(tbl => {
    const heads = [...tbl.querySelectorAll("thead th")].map(th => th.textContent.trim());
    if (!heads.length) return;
    tbl.querySelectorAll("tbody tr").forEach(tr => {
      [...tr.children].forEach((td, i) => {
        if (heads[i] && !td.dataset.label) td.dataset.label = heads[i];
      });
    });
  });
}
function scrollActiveStripItemsIntoView() {
  document.querySelectorAll(".mob-scroll-strip, .channel-list").forEach(strip => {
    if (strip.scrollWidth <= strip.clientWidth + 2) return;
    const active = strip.querySelector(".active, .primary, [aria-selected='true']");
    if (!active) return;
    const targetLeft = Math.max(0, active.offsetLeft - Math.round((strip.clientWidth - active.offsetWidth) / 2));
    strip.scrollLeft = targetLeft;
  });
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (typeof isConfirmModalOpen === "function" && isConfirmModalOpen()) {
      closeConfirmModal(false);
      return;
    }
    closeModal();
    if (ui && ui.menuOpen) toggleMobileDrawer(false);
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openQuickSearch(); }
});


function initAmbientCanvas() {
  const cv = document.getElementById("ambient-canvas");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  let w = 0, h = 0, parts = [], resizeTimer, rafId = 0, lastFrame = 0;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;
  function isDesktop3DOverride() {
    return window.innerWidth >= 1024 && !window.matchMedia("(pointer: coarse)").matches;
  }
  function resize() {
    if (isDesktop3DOverride()) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (w || h) { ctx.clearRect(0, 0, w, h); w = 0; h = 0; }
      return;
    }
    w = cv.width = window.innerWidth;
    h = cv.height = window.innerHeight;
    const count = w <= 640 ? 16 : 24;
    parts = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.0 + 0.7,
      vy: -(Math.random() * 0.62 + 0.2),
      vx: Math.random() * 0.5 - 0.25,
      a: Math.random() * 0.6 + 0.25,
      color: i % 3 === 0 ? "54, 214, 160" : (i % 3 === 1 ? "245, 196, 81" : "238, 243, 251")
    }));
    if (!document.hidden && !rafId) rafId = requestAnimationFrame(draw);
  }
  function draw(now) {
    if (document.hidden || isDesktop3DOverride()) { rafId = 0; return; }
    if (document.body && document.body.classList.contains("theme-christmas")) {
      if (lastFrame !== -1) { ctx.clearRect(0, 0, w, h); lastFrame = -1; }
      rafId = requestAnimationFrame(draw);
      return;
    }
    if (now - lastFrame >= 45) {
      lastFrame = now;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.color}, ${p.a})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        p.y += p.vy;
        p.x += p.vx;
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
      }
    }
    rafId = requestAnimationFrame(draw);
  }
  resize();
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 180); }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !rafId && !isDesktop3DOverride()) rafId = requestAnimationFrame(draw);
  });
}


// --- Live Cloudflare Pages D1 + R2 Auto-Refresh & Sync Lifecycle (API wrappers live in api.js, hydration in store.js) ---

let _cloudSyncDone = false;
let _lastKvStamp = "";
let _lastSyncAt = 0;
let _lastPollCheckAt = 0;
var _pendingLiveRefresh = false;
let _updateAvailableBuild = "";
let _autoRefreshTimer = null;
let _autoRefreshBound = false;
let _adminsSyncedOnce = false;

function isUserBusyEditing() {
  const mr = document.getElementById("modal-root");
  if (mr && mr.innerHTML.trim().length > 0) return true;
  const cr = document.getElementById("confirm-root");
  if (cr && cr.innerHTML.trim().length > 0) return true;
  if (typeof _modalDirty !== "undefined" && _modalDirty) return true;
  const ae = document.activeElement;
  if (!ae) return false;
  const tag = (ae.tagName || "").toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || Boolean(ae.isContentEditable);
}

function _hasUnsavedPageForm() {
  const main = document.querySelector("main");
  if (!main) return false;
  const fields = main.querySelectorAll("form input, form textarea");
  for (const el of fields) {
    const t = (el.type || "text").toLowerCase();
    if (t === "hidden" || t === "submit" || t === "button" || t === "checkbox" || t === "radio" || t === "search") continue;
    if (String(el.value || "").trim().length > 0) return true;
  }
  return false;
}

async function triggerAppHardRefresh() {
  try {
    if (window.caches && caches.keys) {
      const ks = await caches.keys();
      await Promise.all(ks.map(k => caches.delete(k)));
    }
  } catch (e) {}
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("_v", String(Date.now()));
    window.location.replace(u.toString());
  } catch (e) {
    window.location.reload();
  }
}

let _liveCheckInflight = false;
async function checkForLiveUpdates(manual) {
  if (!_apiLive || _liveCheckInflight) return;
  const now = Date.now();
  if (!manual && (document.hidden || now - _lastPollCheckAt < 7500)) return;
  _liveCheckInflight = true;
  _lastPollCheckAt = now;
  try {
    const h = await apiHealth(now);
    if (!h || !h.ok) {
      if (manual) toast("⚠️ Could not reach live server — check connection.");
      return;
    }
    // 1. New deployed build detected -> auto-refresh or show update bar
    if (h.buildId && h.buildId !== APP_BUILD_ID) {
      _updateAvailableBuild = h.buildId;
      if (!isUserBusyEditing()) {
        toast("✨ New Cellblock 201 update — refreshing...");
        setTimeout(() => triggerAppHardRefresh(), 1100);
      } else {
        render();
      }
      return;
    }
    // 2. Live D1 data changed -> refresh cached state silently
    const stampChanged = Boolean(h.kvStamp && h.kvStamp !== _lastKvStamp);
    if (stampChanged || manual) {
      const st = await apiGetState(now);
      if (st && st.ok && st.state) {
        _lastKvStamp = h.kvStamp || _lastKvStamp;
        applyFreshCloudState(st, !manual);
      } else if (manual) {
        toast("✅ Already up to date!");
      }
    }
  } catch (e) {
    if (manual) toast("⚠️ Live refresh failed — try again shortly.");
  } finally {
    _liveCheckInflight = false;
  }
}

function startAutoRefresh() {
  clearInterval(_autoRefreshTimer);
  _autoRefreshTimer = setInterval(() => checkForLiveUpdates(false), APP_CONFIG.AUTO_REFRESH_MS);
  if (_autoRefreshBound) return;
  _autoRefreshBound = true;
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkForLiveUpdates(false);
  });
  window.addEventListener("focus", () => checkForLiveUpdates(false));
  window.addEventListener("online", () => checkForLiveUpdates(false));
}

async function initCloudflareSync() {
  try {
    const ts = Date.now();
    const [h, st] = await Promise.all([
      apiHealth(ts).catch(() => null),
      apiGetState(ts).catch(() => null)
    ]);
    if (!h || !h.ok || !h.hasDB) {
      _cloudSyncDone = true;
      if (ui && ((ui.route === "news" && ui.activeNewsId) || (ui.route === "omar" && ui.activeOmarVideoId))) render();
      return;
    }
    _apiLive = true; _r2Live = Boolean(h.hasR2);
    _lastKvStamp = h.kvStamp || "";
    if (h.buildId && h.buildId !== APP_BUILD_ID) {
      _updateAvailableBuild = h.buildId;
      if (!isUserBusyEditing()) { triggerAppHardRefresh(); return; }
    }
    _cloudSyncDone = true;
    if (st && st.ok && st.state) applyFreshCloudState(st, true);
    else render();
    startAutoRefresh();
  } catch (e) {
    _cloudSyncDone = true;
  }
}

// --- Global Error Safety Net (throttled toast, max once per 5s) ---
let _lastGlobalErrToastAt = 0;
function _notifyGlobalError(label, err) {
  console.error("[Cellblock 201] " + label + ":", err);
  const now = Date.now();
  if (now - _lastGlobalErrToastAt > 5000 && typeof toast === "function") {
    _lastGlobalErrToastAt = now;
    toast("⚠️ Something went wrong — if the page looks stuck, try refreshing.");
  }
}
window.addEventListener("error", (e) => {
  if (e && e.error) _notifyGlobalError("Uncaught error", e.error);
});
window.addEventListener("unhandledrejection", (e) => {
  if (e && e.reason && e.reason.name === "AbortError") return;
  if (e && e.reason) _notifyGlobalError("Unhandled async rejection", e.reason);
});

// --- Background Server 201 Anthem (first-visit audio ON, preloads during loading page, user can toggle anytime) ---
const BG_ANTHEM_PREF_KEY = "cb201_audio_pref";
const BG_ANTHEM_TARGET_VOL = 0.45;
let _bgAnthemUnlocked = false;
let _bgAnthemPreloaded = false;
let _bgAnthemFadeTimer = 0;
const _bgAnthemAutoPauseReasons = new Set();
let _bgAnthemWasPlayingBeforeAutoPause = false;

function clearBgAnthemFade() {
  if (_bgAnthemFadeTimer) {
    clearInterval(_bgAnthemFadeTimer);
    _bgAnthemFadeTimer = 0;
  }
}

function isSiteAudioDeferred() {
  return Boolean(
    window.__CB201_LOCKED__ ||
    _bgAnthemAutoPauseReasons.size > 0 ||
    (document.body && document.body.classList.contains("d3d-preloading"))
  );
}

function getBgAnthem() {
  const el = document.getElementById("bg-anthem");
  if (el) { el.loop = true; if (el.volume === 1) el.volume = BG_ANTHEM_TARGET_VOL; }
  return el;
}

function pauseBgAnthemFor(reason) {
  const key = String(reason || "media");
  const hadReasons = _bgAnthemAutoPauseReasons.size > 0;
  _bgAnthemAutoPauseReasons.add(key);
  const el = getBgAnthem();
  if (!hadReasons && el && !el.paused && !state.fxMuted) {
    _bgAnthemWasPlayingBeforeAutoPause = true;
  }
  clearBgAnthemFade();
  if (el && !el.paused) {
    try { el.pause(); } catch {}
  }
}

function resumeBgAnthemFor(reason) {
  const key = String(reason || "media");
  if (!_bgAnthemAutoPauseReasons.delete(key)) return;
  if (_bgAnthemAutoPauseReasons.size > 0) return;
  const shouldResume = _bgAnthemWasPlayingBeforeAutoPause || _bgAnthemUnlocked;
  _bgAnthemWasPlayingBeforeAutoPause = false;
  if (state.fxMuted || isSiteAudioDeferred() || !shouldResume) return;
  const el = getBgAnthem();
  if (!el || !el.paused) return;
  clearBgAnthemFade();
  el.loop = true;
  el.volume = 0.04;
  const p = el.play();
  const onResumed = () => {
    _bgAnthemUnlocked = true;
    fadeBgAnthemTo(el, BG_ANTHEM_TARGET_VOL, 650);
  };
  if (p && typeof p.then === "function") {
    p.then(onResumed).catch(() => {});
  } else {
    onResumed();
  }
}

function syncBgAnthemAutoPause() {
  const watchingOmar = typeof ui !== "undefined" && ui.route === "omar" && Boolean(ui.activeOmarVideoId);
  if (watchingOmar) pauseBgAnthemFor("omar-watch");
  else resumeBgAnthemFor("omar-watch");

  if (!document.getElementById("dh-grid")) resumeBgAnthemFor("duck-hunt");
  if (!document.querySelector(".omar-spotlight-video")) resumeBgAnthemFor("omar-modal");
}

window.pauseBgAnthemFor = pauseBgAnthemFor;
window.resumeBgAnthemFor = resumeBgAnthemFor;
window.syncBgAnthemAutoPause = syncBgAnthemAutoPause;

function fadeBgAnthemTo(el, targetVol, durationMs) {
  clearBgAnthemFade();
  if (!el) return;
  const startVol = Number.isFinite(el.volume) ? el.volume : 0;
  const steps = Math.max(1, Math.round((durationMs || 900) / 40));
  let step = 0;
  _bgAnthemFadeTimer = setInterval(() => {
    step++;
    if (state.fxMuted || el.paused || _bgAnthemAutoPauseReasons.size > 0) { clearBgAnthemFade(); return; }
    const t = Math.min(1, step / steps);
    el.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
    if (t >= 1) clearBgAnthemFade();
  }, 40);
}

function preloadBgAnthem() {
  if (_bgAnthemPreloaded || state.fxMuted) return;
  const el = getBgAnthem();
  if (!el) return;
  _bgAnthemPreloaded = true;
  try {
    if (el.preload !== "auto") el.preload = "auto";
    if (el.readyState < 2) el.load();
  } catch {}
}

function startBgAnthemFromPreloader(fadeMs) {
  if (state.fxMuted || isSiteAudioDeferred()) return false;
  const el = getBgAnthem();
  if (!el) return false;
  clearBgAnthemFade();
  el.loop = true;
  el.volume = 0.02;
  const p = el.play();
  const onStarted = () => {
    _bgAnthemUnlocked = true;
    fadeBgAnthemTo(el, BG_ANTHEM_TARGET_VOL, fadeMs || 1100);
  };
  if (p && typeof p.then === "function") {
    p.then(onStarted).catch(() => {});
  } else {
    onStarted();
  }
  return true;
}

window.preloadBgAnthem = preloadBgAnthem;
window.startBgAnthemFromPreloader = startBgAnthemFromPreloader;

function tryStartBgAnthem(e, onUnlocked) {
  if (state.fxMuted || isSiteAudioDeferred()) return;
  if (e && e.target && e.target.closest && e.target.closest("#sound-toggle-btn")) return;
  const el = getBgAnthem();
  if (!el || !el.paused) {
    _bgAnthemUnlocked = true;
    if (typeof onUnlocked === "function") onUnlocked();
    return;
  }
  el.loop = true;
  el.volume = BG_ANTHEM_TARGET_VOL;
  const p = el.play();
  if (p && typeof p.then === "function") {
    p.then(() => {
      _bgAnthemUnlocked = true;
      if (typeof onUnlocked === "function") onUnlocked();
    }).catch(() => {});
  } else {
    _bgAnthemUnlocked = true;
    if (typeof onUnlocked === "function") onUnlocked();
  }
}

function toggleSiteSound(e) {
  if (e) e.stopPropagation();
  clearBgAnthemFade();
  mutateSilent(() => { state.fxMuted = !state.fxMuted; });
  if (typeof safeStorageSet === "function") {
    safeStorageSet(BG_ANTHEM_PREF_KEY, state.fxMuted ? "off" : "on");
  }
  const el = getBgAnthem();
  if (el) {
    if (state.fxMuted) {
      _bgAnthemWasPlayingBeforeAutoPause = false;
      el.pause();
    } else if (_bgAnthemAutoPauseReasons.size > 0) {
      _bgAnthemWasPlayingBeforeAutoPause = true;
      el.pause();
    } else {
      el.loop = true;
      el.volume = BG_ANTHEM_TARGET_VOL;
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.then(() => { _bgAnthemUnlocked = true; }).catch(() => {});
      }
    }
  }
  toast(state.fxMuted ? "🔇 Music & sound stopped" : (_bgAnthemAutoPauseReasons.size > 0 ? "🔊 Sound on (anthem paused during video/game)" : "🔊 Server 201 Anthem playing!"));
  render();
}

function initBgAnthem() {
  const cleanup = () => {
    document.removeEventListener("pointerdown", unlock, true);
    document.removeEventListener("click", unlock, true);
    document.removeEventListener("keydown", unlock, true);
  };
  const unlock = (e) => {
    if (_bgAnthemUnlocked) { cleanup(); return; }
    if (isSiteAudioDeferred()) return;
    tryStartBgAnthem(e, cleanup);
  };
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("click", unlock, true);
  document.addEventListener("keydown", unlock, true);
}
function compareBuildVersions(a, b) {
  const pa = String(a || "").split(/[^0-9]+/).filter(Boolean).map(Number);
  const pb = String(b || "").split(/[^0-9]+/).filter(Boolean).map(Number);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da !== db) return da < db ? -1 : 1;
  }
  return 0;
}

function purgeCachesAndReload(targetBuildId, reloadGuardKey) {
  try {
    if (targetBuildId) {
      localStorage.setItem("cb201_seen_build", targetBuildId);
      sessionStorage.setItem(reloadGuardKey, targetBuildId);
    }
  } catch (e) {}
  const doReload = () => window.location.reload();
  if ("caches" in window) {
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .finally(doReload);
  } else {
    doReload();
  }
}

function initServiceWorker() {
  try {
    const buildId = typeof APP_BUILD_ID !== "undefined" ? String(APP_BUILD_ID) : "2026.12.25.05";
    const SEEN_BUILD_KEY = "cb201_seen_build";
    const RELOAD_GUARD_KEY = "cb201_auto_reloaded_build";

    // 1. If visitor previously had a lower/different version, purge stale caches and refresh ONCE
    try {
      const prevBuild = localStorage.getItem(SEEN_BUILD_KEY);
      if (prevBuild && (compareBuildVersions(prevBuild, buildId) < 0 || prevBuild !== buildId) && sessionStorage.getItem(RELOAD_GUARD_KEY) !== buildId) {
        purgeCachesAndReload(buildId, RELOAD_GUARD_KEY);
        return;
      }
      if (!prevBuild) localStorage.setItem(SEEN_BUILD_KEY, buildId);
    } catch (e) {}

    // 2. Register fast SW (instant 2nd visit from Cache Storage)
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController) return;
        try {
          if (sessionStorage.getItem(RELOAD_GUARD_KEY) === buildId) return;
          sessionStorage.setItem(RELOAD_GUARD_KEY, buildId);
        } catch (e) {}
        window.location.reload();
      });
      navigator.serviceWorker.register("./sw.js?v=" + encodeURIComponent(buildId), { updateViaCache: "none" })
        .then((reg) => {
          if (reg && typeof reg.update === "function") reg.update().catch(() => {});
        })
        .catch(() => {});
    }

    // 3. Lightweight background version probe: if cached page is on a lower version than server, auto-purge & refresh once
    if (typeof fetch === "function" && (location.protocol === "https:" || location.protocol === "http:")) {
      fetch("./js/core/config.js?_vchk=" + Date.now(), { cache: "no-store" })
        .then((res) => (res && res.ok ? res.text() : ""))
        .then((txt) => {
          const m = txt && txt.match(/BUILD_ID:\s*["']([^"']+)["']/);
          const remoteBuild = m ? m[1] : "";
          if (remoteBuild && compareBuildVersions(buildId, remoteBuild) < 0) {
            try {
              if (sessionStorage.getItem(RELOAD_GUARD_KEY) === remoteBuild) return;
            } catch (e) {}
            purgeCachesAndReload(remoteBuild, RELOAD_GUARD_KEY);
          }
        })
        .catch(() => {});
    }
  } catch (e) {}
}

// --- Scroll Progress, Hash Routing & App Bootstrap ---
window._lastScrollY = 0;
window.addEventListener("scroll", () => {
  const y = window.scrollY || 0;
  const b = document.getElementById("back-top-btn");
  if (b) b.classList.toggle("show", y > 420);
  if (ui && ui.route === "news" && ui.activeNewsId) {
    const progFill = document.querySelector("#article-read-progress .mob-read-progress-fill");
    if (progFill) {
      const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progFill.style.width = Math.min(100, Math.max(0, (y / maxY) * 100)) + "%";
    }
    const qbar = document.getElementById("article-quick-bar");
    if (qbar) {
      if (y > window._lastScrollY + 12 && y > 160) qbar.classList.add("hide-on-scroll");
      else if (y < window._lastScrollY - 8 || y <= 80) qbar.classList.remove("hide-on-scroll");
    }
  }
  window._lastScrollY = y;
}, { passive: true });

function applyHashRoute() {
  const raw = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
  let nextRoute = "hub";
  let nextNewsId = null;
  let nextOmarVideoId = null;
  let nextArcadeGame = null;
  if (!raw) {
    nextRoute = "hub";
  } else if (raw.startsWith("news/")) {
    nextRoute = "news";
    try { nextNewsId = decodeURIComponent(raw.slice(5)) || null; } catch (e) { nextNewsId = null; }
  } else if (raw.startsWith("omar/")) {
    nextRoute = "omar";
    try { nextOmarVideoId = decodeURIComponent(raw.slice(5)) || null; } catch (e) { nextOmarVideoId = null; }
  } else if (raw.startsWith("arcade/")) {
    nextRoute = "arcade";
    try {
      const slug = decodeURIComponent(raw.slice(7)).trim().toLowerCase();
      nextArcadeGame = (typeof getArcadeGameMeta === "function" && getArcadeGameMeta(slug)) ? slug : null;
    } catch (e) { nextArcadeGame = null; }
  } else if (raw === "events") {
    nextRoute = "alliances";
  } else if (Object.prototype.hasOwnProperty.call(PAGES, raw)) {
    nextRoute = raw;
  } else {
    nextRoute = "notfound";
    ui.notFoundPath = raw;
  }
  if (nextRoute === "admin" && typeof isSamAdmin === "function" && !isSamAdmin()) {
    nextRoute = "hub";
    try { history.replaceState(null, "", "#/hub"); } catch (e) {}
  }
  if (typeof cleanupBeforeRouteChange === "function") cleanupBeforeRouteChange(nextRoute);
  ui.route = nextRoute;
  if (nextRoute !== "notfound") ui.notFoundPath = "";
  ui.activeNewsId = nextNewsId;
  ui.activeOmarVideoId = nextOmarVideoId;
  ui.activeArcadeGame = nextArcadeGame;
  return Boolean(nextNewsId || nextOmarVideoId || nextArcadeGame);
}

window.addEventListener("hashchange", () => {
  applyHashRoute();
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
});

window.addEventListener("offline", () => {
  if (typeof setOfflineBanner === "function") setOfflineBanner(true);
});
window.addEventListener("online", () => {
  if (typeof setOfflineBanner === "function") setOfflineBanner(false);
  if (typeof refreshCloudStateNow === "function") {
    refreshCloudStateNow().catch(() => {});
  }
});
let _lastHandledAuthSync = "";
window.addEventListener("storage", (e) => {
  if (!e || e.key !== "cb201_auth_sync") return;
  const val = String(e.newValue || "");
  if (!val || val === _lastHandledAuthSync) return;
  _lastHandledAuthSync = val;
  if (val.startsWith("logout:") && state && state.vipUser) {
    if (typeof closeConfirmModal === "function" && typeof isConfirmModalOpen === "function" && isConfirmModalOpen()) closeConfirmModal(false);
    if (typeof closeModal === "function") closeModal(true);
    if (typeof clearAuthSession === "function") clearAuthSession(false, true);
    if (typeof ui !== "undefined") ui.vipAuthMode = "signin";
    if (typeof toast === "function") toast("🔒 Signed out in another tab.");
    if (ui.route === "admin" && typeof navigate === "function") navigate("vip");
    else if (typeof render === "function") render();
  } else if (val.startsWith("login:")) {
    if (isUserBusyEditing() || _hasUnsavedPageForm()) {
      _pendingLiveRefresh = true;
      if (typeof toast === "function") toast("🔐 Signed in on another tab — session will sync when you finish here.");
      return;
    }
    if (typeof refreshCloudStateNow === "function") {
      refreshCloudStateNow().then((ok) => {
        if (ok && typeof toast === "function") toast("🔐 Signed in from another tab — synced!");
      }).catch(() => {});
    }
  }
});

let _appBooted = false;
async function _bootApp() {
  if (_appBooted) return;
  _appBooted = true;
  if (typeof navigator !== "undefined" && navigator.onLine === false && typeof setOfflineBanner === "function") {
    setOfflineBanner(true);
  }
  if (typeof initI18n === "function") {
    const initLang = typeof resolveInitialLang === "function" ? resolveInitialLang() : (typeof getActiveLang === "function" ? getActiveLang() : "en");
    if (initLang && initLang !== "en") {
      try {
        await Promise.race([initI18n(), new Promise(r => setTimeout(r, 1500))]);
      } catch (e) {}
    } else {
      initI18n();
    }
  }
  const openedDeepLink = applyHashRoute();
  // Paint interactive UI immediately once active locale is ready (zero flash of wrong language)
  render();
  // Schedule background sync, sprites, ambient canvas, audio & SW right after first paint
  const runDeferred = () => {
    initCloudflareSync();
    syncActors();
    animLoop();
    initAmbientCanvas();
    initBgAnthem();
    if (typeof initServiceWorker === "function") initServiceWorker();
    if (!openedDeepLink) setTimeout(maybeShowFirstTimeQuiz, 650);
  };
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(runDeferred, 0));
  else setTimeout(runDeferred, 0);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", _bootApp, { once: true });
} else {
  _bootApp();
}
