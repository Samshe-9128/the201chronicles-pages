// Help Center & Personal Inbox Pages (extracted verbatim from features/pages.js — Phase 3E)
// --- Auto-Detected Phone / Desktop Help Center + Universal Everything Search ---
function getHelpDeviceMode() {
  if (ui.helpDevice === "phone" || ui.helpDevice === "desktop") return ui.helpDevice;
  const isMobile = (typeof window !== "undefined" && window.innerWidth <= 900) ||
    (typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ""));
  return isMobile ? "phone" : "desktop";
}

function getHelpGuides() {
  const staff = typeof isSamAdmin === "function" && isSamAdmin();
  const owner = typeof isOwner === "function" && isOwner();
  const guides = [
    {
      id: "signin", cat: "account", icon: "🔐", title: "Sign In & VIP People Hub",
      keywords: "login sign in account register password vip lounge people hub",
      phone: ["Tap the gold VIP button in the top-right bar (or open Menu ☰ → VIP Lounge).", "Sign in with your username & password, or register a new Server 201 account.", "Once signed in, your People Hub shows your @username, Alliance, permanent Game ID, and quick shortcuts."],
      desktop: ["Click 🔐 VIP Lounge in the top-right navigation bar.", "Enter your username & password or create your account.", "Your People Hub unlocks profile editing, photo uploads, likes, comments, and roster tools."],
      actionLabel: "Open VIP / People Hub →", actionJs: "navigate('vip')"
    },
    {
      id: "profile", cat: "account", icon: "✏️", title: "Change Name, Profile Picture & Bio",
      keywords: "profile picture avatar change name edit bio alliance game id",
      phone: ["Go to VIP Lounge → tap 📸 My Profile (or ✏️ Edit Profile directly).", "Upload a new Profile Picture from your phone gallery, edit your Display Name, Alliance, or Bio, and tap 💾 Save Profile.", "Your Game ID stays permanently locked for account security."],
      desktop: ["Open VIP Lounge → click 📸 My Profile or ✏️ Edit Profile.", "Choose a new avatar image, update your Display Name, Alliance, Server #, or Bio, and click 💾 Save Profile.", "Changes sync online immediately across your profile, gallery, and comments."],
      actionLabel: "✏️ Edit My Profile", actionJs: "openEditMyProfileModal()"
    },
    {
      id: "recent", cat: "social", icon: "✨", title: "Recent Posts, Likes & Comments",
      keywords: "recent posts feed photo like comment delete comment heart",
      phone: ["Tap the ✨ Recent bubble right after the 4 Leaders in the top Story Ring on Home, or open Menu ☰ → Recent Posts.", "Tap 🤍 right on any photo card to like it instantly, or tap 💬 to read and write comments.", "Your name automatically shows with your profile Alliance like [ROF] Name."],
      desktop: ["Click ✨ Recent Posts in the top navigation bar or scroll to the Live Community Feed on Home.", "Filter by All, 📸 Photos, or 💬 Board, like photos directly on the card, or open any photo to comment."],
      actionLabel: "✨ Open Recent Posts", actionJs: "navigate('recent')"
    },
    {
      id: "manage-home", cat: "customize", icon: "⚙️", title: "Manage My Home (Synced Online)",
      keywords: "manage home customize hide show sections iphone android pc sync",
      phone: ["Open Menu ☰ → scroll to Quick Controls → tap ⚙️ Manage Home (also available inside VIP People Hub).", "Toggle any Home section ON or OFF (Recent Posts, News, Gift Codes, Polls, Story Ring, Recruitment) and tap 💾 Save Home.", "Signed-in choices sync online to your account across iPhone, Android, and PC."],
      desktop: ["Click the ⚙️ button in the top-right bar (or open VIP People Hub → ⚙️ Manage Home).", "Toggle which sections appear on your Home page and click 💾 Save Home — synced online across all your devices."],
      actionLabel: "⚙️ Open Manage Home", actionJs: "openManageHomeModal()"
    },
    {
      id: "gallery", cat: "social", icon: "📸", title: "Upload Photos & Member Gallery",
      keywords: "upload photo member gallery cover photo album delete photo",
      phone: ["Open Menu ☰ → Gallery (or VIP People Hub → ➕ Upload Photo).", "Tap Add Photo, pick a picture from your phone, add a caption, and publish.", "Your Alliance is fetched automatically from your profile. Tap any photo to set it as your ⭐ Cover Photo."],
      desktop: ["Open 🖼️ Gallery in the top navigation bar and click 📸 Add Photo (or use VIP People Hub).", "Upload your image, add a caption, and optionally tick ⭐ Use as my top Cover Photo."],
      actionLabel: "🖼️ Open Gallery", actionJs: "navigate('gallery')"
    },
    {
      id: "board-news", cat: "community", icon: "📰", title: "Community Board & Chronicles Newsroom",
      keywords: "news newsroom article comment react board channel announcements rules strategies global chat translate",
      phone: ["Use the bottom navigation bar to switch quickly between 📰 News and 💬 Board.", "In News, tap any story to react, read, translate, or drop a comment. In Board, swipe the channel strip (#announcements, #rules, #strategies, #global-chat) to read or post."],
      desktop: ["Click 📰 News or 💬 Board in the top navigation bar.", "Use the category pills in Newsroom or channel tabs in Board, and click the translate icon on any post to read in your language."],
      actionLabel: "💬 Open Board", actionJs: "navigate('board')"
    },
    {
      id: "events-alliances", cat: "community", icon: "⚔️", title: "Alliances, Events, Roster & Migration",
      keywords: "alliances hav soa rof nbd events schedule countdown server time st roster t11 migration",
      phone: ["Open Menu ☰ → Alliances & Events to switch between Upcoming Events, Schedule, and Alliances tabs.", "Event times automatically convert from Server Time (ST) to your phone's local time."],
      desktop: ["Click ⚔️ Alliances & Events in the top nav for live countdowns, full schedule, and top 4 Server 201 alliances.", "Use 🚀 Migration in the nav for Server 201 recruitment and transfer details."],
      actionLabel: "⚔️ Alliances & Events", actionJs: "navigate('alliances')"
    },
    {
      id: "arcade-fun", cat: "fun", icon: "🎮", title: "Arcade Games, Who Am I & Omar TV",
      keywords: "arcade games quiz trivia riddle who am i omar tv youtube",
      phone: ["Tap 🎮 Arcade in the bottom bar to play all 6 Server 201 mini-games.", "Tap the Riddle or Omar TV glowing bubbles in the Home Story Ring for instant access."],
      desktop: ["Open 🎮 Arcade, 🕵️ Who Am I?, or 📺 Omar TV from the top navigation bar."],
      actionLabel: "🎮 Open Arcade", actionJs: "navigate('arcade')"
    },
    {
      id: "safety", cat: "safety", icon: "🚨", title: "Report Bug / Abuse & Privacy",
      keywords: "report bug abuse privacy guidelines help contact issue",
      phone: ["Go to VIP People Hub → 🚨 Report Issue, or scroll to the footer and tap 🐛 Report Bug / Abuse.", "Your report goes straight to the Server 201 Staff Inbox."],
      desktop: ["Click 🐛 Report Bug / Abuse or 🔒 Privacy & Guidelines in the page footer (or inside VIP People Hub)."],
      actionLabel: "🚨 Report Issue", actionJs: "openReportIssueModal()"
    }
  ];
  const customItems = (state.siteConfig && Array.isArray(state.siteConfig.customHelpItems)) ? state.siteConfig.customHelpItems : [];
  customItems.forEach(ch => {
    if (!ch || !ch.title || !ch.body) return;
    const lines = String(ch.body).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const steps = lines.length ? lines : [String(ch.body)];
    const dev = ch.device || "all";
    guides.push({
      id: ch.id || "custom-help",
      cat: "community",
      icon: ch.icon || "📘",
      title: ch.title,
      customCategory: ch.category || "Server Guide",
      deviceOnly: dev,
      keywords: `${ch.title} ${ch.category || ""} ${ch.tags || ""} ${ch.body}`,
      phone: dev === "desktop" ? [] : steps,
      desktop: dev === "mobile" ? [] : steps,
      actionLabel: "🏠 Back to Hub", actionJs: "navigate('hub')"
    });
  });
  if (staff) {
    guides.push({
      id: "staff-hub", cat: "account", icon: owner ? "👑" : "🛡️", title: owner ? "Owner Hub Controls" : "Admin Hub Controls",
      keywords: "owner hub admin hub inbox approve delete photo limit backup audit log",
      phone: ["Open Menu ☰ → Owner/Admin Hub (or tap the card at the top of VIP Lounge).", owner ? "Inside Gallery & Wardens you can also adjust the Member Photo Limit (10–500)." : "Manage Inbox, News, Events, Gift Codes, Polls, Board & Gallery from one hub."],
      desktop: ["Click 🛡️ Owner/Admin Hub at the right end of the top nav (or inside VIP Lounge).", owner ? "Use Gallery & Wardens to change the Member Photo Limit (10–500) and Backup & Reset to view the Audit Log." : "Review pending suggestions in Inbox and manage community content across all 12 Admin sections."],
      actionLabel: owner ? "👑 Open Owner Hub" : "🛡️ Open Admin Hub", actionJs: "navigate('admin')"
    });
  }
  return guides;
}

function searchHelpEverything(rawQ) {
  const q = String(rawQ || "").trim().toLowerCase();
  const hits = [];
  if (!q) return hits;
  const match = (...parts) => parts.filter(Boolean).join(" ").toLowerCase().includes(q);

  // 1. Help Guides
  getHelpGuides().forEach(g => {
    if (match(g.title, g.keywords, g.phone.join(" "), g.desktop.join(" "))) {
      hits.push({ tag: "❓ Help", title: g.title, sub: "Jump to guide", action: g.actionJs });
    }
  });

  // 2. Menus, Pages & Quick Actions
  const menus = [
    { title: "Home / Hub", kw: "home hub main start", action: "navigate('hub')" },
    { title: "Personal Inbox & Notifications", kw: "inbox notifications likes comments news gift codes announcements alerts bell", action: "openPersonalInbox()" },
    { title: "Recent Posts Feed", kw: "recent posts latest photos feed", action: "navigate('recent')" },
    { title: "Manage My Home", kw: "manage home customize layout hide show", action: "openManageHomeModal()" },
    { title: "Edit My Profile (Name & Avatar)", kw: "edit profile change name avatar picture bio", action: "openEditMyProfileModal()" },
    { title: "Upload Gallery Photo", kw: "upload photo add picture gallery", action: "openMemberGalleryModal()" },
    { title: "VIP Lounge / People Hub", kw: "vip lounge sign in login people hub roster", action: "navigate('vip')" },
    { title: "Chronicles Newsroom", kw: "news articles chronicles", action: "ui.activeNewsId=null;navigate('news')" },
    { title: "Community Board", kw: "board chat announcements rules strategies", action: "navigate('board')" },
    { title: "Gallery & Wardens", kw: "gallery wardens posters member albums", action: "navigate('gallery')" },
    { title: "Alliances & Events", kw: "alliances events schedule hav soa rof nbd", action: "navigate('alliances')" },
    { title: "Cellblock Arcade", kw: "arcade games quiz trivia", action: "navigate('arcade')" },
    { title: "Who Am I? Riddles", kw: "who am i riddle", action: "navigate('whoami')" },
    { title: "Omar TV", kw: "omar tv videos youtube", action: "ui.activeOmarVideoId=null;navigate('omar')" },
    { title: "Server 201 Migration", kw: "migrate migration recruit join", action: "navigate('migrate')" },
    { title: "Report Bug or Abuse", kw: "report bug abuse issue", action: "openReportIssueModal()" },
    { title: "Privacy & Guidelines", kw: "privacy rules guidelines", action: "openPrivacyGuidelinesModal()" }
  ];
  if (typeof isSamAdmin === "function" && isSamAdmin()) {
    menus.push({ title: isOwner() ? "Owner Hub" : "Admin Hub", kw: "owner admin hub settings photo limit inbox", action: "navigate('admin')" });
  }
  menus.forEach(m => {
    if (match(m.title, m.kw)) hits.push({ tag: "🧭 Menu", title: m.title, sub: "Open now", action: m.action });
  });

  // 3. People & Profiles (Member Gallery + Wardens + Account Profiles)
  const seenPeople = new Set();
  buildMemberGalleryProfiles(state.memberGallery || []).forEach(p => {
    if (match(p.name, p.ownerUsername, p.alliance, p.bio)) {
      const pk = (p.ownerUsername || p.ownerKey || p.name).toLowerCase();
      seenPeople.add(pk);
      hits.push({
        tag: "👤 Profile",
        title: `${p.name}${p.alliance ? ` (${p.alliance})` : ""}`,
        sub: `${p.photos.length} photo${p.photos.length === 1 ? "" : "s"}`,
        action: `openProfileByIdentity('${escJs(p.ownerUsername || p.ownerKey)}','${escJs(p.name)}','')`
      });
    }
  });
  (typeof getWardens === "function" ? getWardens() : []).forEach(w => {
    if (match(w.name, w.alliance, w.role, w.duties)) {
      hits.push({
        tag: "👑 Warden",
        title: `${w.name} (${w.alliance})`,
        sub: w.role || "Warden",
        action: `openProfileByIdentity('','${escJs(w.name)}','${escJs(w.id)}')`
      });
    }
  });
  Object.keys(state.accountProfiles || {}).forEach(uKey => {
    if (seenPeople.has(uKey)) return;
    const ap = state.accountProfiles[uKey] || {};
    if (match(uKey, ap.displayName, ap.alliance, ap.bio)) {
      const dn = ap.displayName || uKey;
      hits.push({
        tag: "👤 Member",
        title: `${dn}${ap.alliance ? ` (${ap.alliance})` : ""}`,
        sub: `@${uKey}`,
        action: `openProfileByIdentity('${escJs(uKey)}','${escJs(dn)}','')`
      });
    }
  });

  // 4. Member Photos & Captions
  (state.memberGallery || []).forEach(m => {
    if (m && match(m.name, m.ownerUsername, m.alliance, m.description)) {
      hits.push({
        tag: "📸 Photo Post",
        title: `${m.name}: ${(m.description || "Profile photo").slice(0, 68)}`,
        sub: `❤️ ${(m.likes || []).length} · 💬 ${(m.comments || []).length}`,
        action: `openMemberGalleryDetail('${escJs(m.id)}')`
      });
    }
  });

  // 5. Community Board Posts
  (state.boardPosts || []).forEach(p => {
    if (!p) return;
    const normCh = p.channel === "turkish-chat" ? "global-chat" : (p.channel || "announcements");
    if (match(normCh, p.author, p.text)) {
      hits.push({
        tag: `💬 #${normCh}`,
        title: `${cleanPublicDisplayName(p.author || "Member")}: ${String(p.text || "").slice(0, 72)}`,
        sub: p.date || "Board",
        action: `ui.activeChannel='${escJs(normCh)}';navigate('board')`
      });
    }
  });

  // 6. News & Events
  (typeof getNewsArticles === "function" ? getNewsArticles() : []).forEach(n => {
    if (match(n.title, n.excerpt, n.tag)) {
      hits.push({ tag: "📰 News", title: n.title, sub: n.tag || "News", action: `openNewsArticle('${escJs(n.id)}')` });
    }
  });
  (state.events || []).forEach(ev => {
    if (match(ev.name, ev.alliance, ev.time)) {
      hits.push({ tag: "📅 Event", title: `${ev.name} (${ev.alliance})`, sub: `${ev.time} ST`, action: "navigate('alliances')" });
    }
  });

  return hits.slice(0, 18);
}

function updateHelpSearchResults() {
  const box = document.getElementById("help-search-results");
  if (!box) return;
  const q = String(ui.helpSearch || "").trim();
  if (!q) { box.innerHTML = ""; return; }
  const hits = searchHelpEverything(q);
  if (!hits.length) {
    box.innerHTML = `<div style="font-size:0.84rem;color:var(--text-muted);padding:0.4rem 0.2rem;">No matches for “${esc(q)}”. Try searching a feature name, person, alliance, post, or menu item.</div>`;
    return;
  }
  box.innerHTML = hits.map(h => `
    <button type="button" class="help-hit-btn" onclick="${h.action}">
      <div style="display:flex;align-items:center;gap:0.55rem;min-width:0;">
        <span class="chip" style="font-size:0.7rem;flex-shrink:0;">${esc(h.tag)}</span>
        <span style="font-weight:600;font-size:0.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(h.title)}</span>
      </div>
      <span style="font-size:0.74rem;color:var(--gold-soft);flex-shrink:0;">${esc(h.sub)} →</span>
    </button>`).join("");
}

function renderHelpPage() {
  const mode = getHelpDeviceMode();
  const detectedMobile = (typeof window !== "undefined" && window.innerWidth <= 900) ||
    (typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ""));
  const cat = ui.helpCat || "all";
  const q = String(ui.helpSearch || "").trim();
  const guides = getHelpGuides().filter(g => (cat === "all" || g.cat === cat) && (mode === "phone" ? (g.phone && g.phone.length) : (g.desktop && g.desktop.length)));
  const initialHits = q ? searchHelpEverything(q) : [];

  return `
  <section class="help-page" aria-label="Help Center">
    <div class="card help-hero">
      <div class="help-device-bar">
        <div>
          <div class="kicker">CELLBLOCK 201 · HELP CENTER</div>
          <h1 style="margin:0.15rem 0 0;font-size:clamp(1.45rem,3.6vw,2rem);">❓ How can we help?</h1>
        </div>
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          <span class="help-device-pill">${detectedMobile ? "📱 Phone detected" : "💻 Desktop detected"}</span>
          <div class="rp-pills" role="tablist" aria-label="Help device mode">
            <button type="button" class="rp-pill ${mode === "phone" ? "active" : ""}" onclick="ui.helpDevice='phone';render()">📱 Phone</button>
            <button type="button" class="rp-pill ${mode === "desktop" ? "active" : ""}" onclick="ui.helpDevice='desktop';render()">💻 Desktop</button>
          </div>
        </div>
      </div>
      <p style="margin:0;font-size:0.86rem;color:var(--text-dim);">Showing tailored <strong>${mode === "phone" ? "Phone" : "Desktop"}</strong> instructions automatically. Search anything below — help guides, menus, people profiles, photos, board posts, news, or events.</p>
      <div>
        <input id="help-search-inp" type="search" class="input help-search-input" value="${esc(q)}" placeholder="🔍 Search anything — menus, profiles, posts, Manage Home, Edit Profile, events..." oninput="ui.helpSearch=this.value;updateHelpSearchResults()" autocomplete="off">
        <div id="help-search-results" class="help-search-results">
          ${initialHits.map(h => `
            <button type="button" class="help-hit-btn" onclick="${h.action}">
              <div style="display:flex;align-items:center;gap:0.55rem;min-width:0;">
                <span class="chip" style="font-size:0.7rem;flex-shrink:0;">${esc(h.tag)}</span>
                <span style="font-weight:600;font-size:0.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(h.title)}</span>
              </div>
              <span style="font-size:0.74rem;color:var(--gold-soft);flex-shrink:0;">${esc(h.sub)} →</span>
            </button>`).join("")}
        </div>
      </div>
      <div class="rp-pills" role="tablist" aria-label="Help categories">
        ${[
          { id: "all", label: "All Guides" },
          { id: "account", label: "👤 Account & Profile" },
          { id: "social", label: "📸 Photos & Feed" },
          { id: "customize", label: "⚙️ Customize" },
          { id: "community", label: "💬 Board, News & Events" },
          { id: "fun", label: "🎮 Arcade & Fun" },
          { id: "safety", label: "🚨 Safety" }
        ].map(c => `<button type="button" class="rp-pill ${cat === c.id ? "active" : ""}" onclick="ui.helpCat='${c.id}';render()">${c.label}</button>`).join("")}
      </div>
    </div>

    <div class="help-grid">
      ${guides.map(g => {
        const steps = mode === "phone" ? g.phone : g.desktop;
        return `
        <article class="card help-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
            <h3 style="margin:0;font-size:1.02rem;">${g.icon} ${esc(g.title)}</h3>
            <span class="chip" style="font-size:0.68rem;">${mode === "phone" ? "📱 Phone" : "💻 Desktop"}</span>
          </div>
          <ol class="help-steps">
            ${steps.map(s => `<li>${esc(s)}</li>`).join("")}
          </ol>
          <div style="margin-top:auto;padding-top:0.45rem;">
            <button type="button" class="btn" style="font-size:0.78rem;padding:0.34rem 0.72rem;" onclick="${g.actionJs}">${esc(g.actionLabel)}</button>
          </div>
        </article>`;
      }).join("")}
    </div>
  </section>`;
}

// ============================================================================
// PERSONAL INBOX & ACTIVITY CENTER (8-Day Expiry + Grouped Likes Detail Page)
// ============================================================================
const INBOX_EXPIRY_DAYS = 8;
const INBOX_EXPIRY_MS = INBOX_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
const INBOX_READ_KEY = "cb201_inbox_read_at_v1";

function copyGiftCode(code) {
  const clean = String(code || "").trim();
  if (!clean) return;
  if (typeof copyTextValue === "function") copyTextValue(clean, `🎁 Copied gift code: ${clean}`);
}

function parseInboxTimestamp(val) {
  if (!val) return 0;
  if (typeof val === "number" && Number.isFinite(val)) return val;
  const s = String(val).trim();
  if (!s) return 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const startOfDay = Date.parse(s + "T00:00:00Z");
    if (Number.isFinite(startOfDay)) return startOfDay;
  }
  const parsed = Date.parse(s);
  if (Number.isFinite(parsed)) return parsed;
  return 0;
}

function formatInboxExpiryLabel(ts) {
  const nowMs = typeof cb201Now === "function" ? cb201Now() : Date.now();
  if (!ts) return `⏳ ${INBOX_EXPIRY_DAYS}d left`;
  const leftMs = (ts + INBOX_EXPIRY_MS) - nowMs;
  if (leftMs <= 0) return "Expired";
  const days = Math.ceil(leftMs / (24 * 60 * 60 * 1000));
  if (days <= 1) return "⏳ Expires today";
  return `⏳ ${days}d left`;
}

function getInboxReadAtMs() {
  let cMs = 0;
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  if (signedIn) {
    const uKey = String(state.vipUser.username || "").trim().toLowerCase();
    const cloud = state.accountProfiles && state.accountProfiles[uKey] && state.accountProfiles[uKey].inboxReadAt;
    cMs = parseInboxTimestamp(cloud);
  }
  let localMs = 0;
  try {
    localMs = parseInboxTimestamp(localStorage.getItem(INBOX_READ_KEY) || "");
  } catch (e) {}
  return Math.max(cMs, localMs);
}

function markPersonalInboxRead(silent) {
  const nowMs = Math.max(Date.now(), typeof cb201Now === "function" ? cb201Now() : 0);
  const maxItemTs = getPersonalInboxItems().reduce((m, it) => Math.max(m, it.ts || 0), 0);
  const iso = new Date(Math.max(nowMs, maxItemTs)).toISOString();
  try { localStorage.setItem(INBOX_READ_KEY, iso); } catch (e) {}
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  if (signedIn) {
    const uKey = String(state.vipUser.username || "").trim().toLowerCase();
    state.accountProfiles = state.accountProfiles || {};
    state.accountProfiles[uKey] = Object.assign({}, state.accountProfiles[uKey] || {}, { inboxReadAt: iso });
    if (typeof apiSaveInboxRead === "function") apiSaveInboxRead(iso).catch(() => {});
  }
  if (!silent) { toast("✅ Inbox marked as read!"); render(); }
}

function openPersonalInbox(tab) {
  ui.inboxLikesPhotoId = null;
  if (tab) ui.inboxTab = tab;
  navigate("inbox");
}

function openInboxLikesPage(photoId) {
  ui.inboxLikesPhotoId = photoId || null;
  navigate("inbox");
}

function getPersonalInboxItems() {
  const now = typeof cb201Now === "function" ? cb201Now() : Date.now();
  const todayStart = (() => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); })();
  const cutoff = now - INBOX_EXPIRY_MS;
  const items = [];
  const isSignedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  const myUser = isSignedIn ? String(state.vipUser.username || "").trim().toLowerCase() : "";
  const profMap = (state.accountProfiles && typeof state.accountProfiles === "object") ? state.accountProfiles : {};

  const resolvePerson = (uKey, fallbackName, fallbackAl) => {
    const k = String(uKey || "").trim().toLowerCase();
    const p = (k && profMap[k]) || {};
    const rawName = p.displayName || fallbackName || k || "Member";
    const cleanName = typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(rawName) : rawName;
    const al = p.alliance || fallbackAl || "";
    return { username: k, name: cleanName, alliance: al, avatar: p.avatar || "" };
  };

  // 1. Personal Likes (grouped per photo in ONE place!) & Comments on MY photos
  if (myUser) {
    (Array.isArray(state.memberGallery) ? state.memberGallery : []).forEach(m => {
      if (!m || String(m.ownerUsername || "").toLowerCase() !== myUser) return;
      const likes = Array.isArray(m.likes) ? m.likes : [];
      const likeMeta = (m.likeMeta && typeof m.likeMeta === "object") ? m.likeMeta : {};
      const activeLikers = [];
      let latestLikeTs = 0;
      likes.forEach(u => {
        const lu = String(u || "").trim().toLowerCase();
        if (!lu || lu === myUser) return;
        const meta = likeMeta[lu] || {};
        const ts = parseInboxTimestamp(meta.at) || parseInboxTimestamp(m.updatedAt) || parseInboxTimestamp(m.createdAt) || todayStart;
        if (ts < cutoff) return;
        if (ts > latestLikeTs) latestLikeTs = ts;
        activeLikers.push(Object.assign(resolvePerson(lu, meta.name, meta.alliance), { at: meta.at || "" }));
      });
      if (activeLikers.length) {
        const first = activeLikers[0];
        const second = activeLikers[1];
        let summary = "";
        if (activeLikers.length === 1) summary = `${first.alliance ? `[${first.alliance}] ` : ""}${first.name} liked your photo`;
        else if (activeLikers.length === 2) summary = `${first.name} and ${second.name} liked your photo`;
        else summary = `${first.name}, ${second.name} & ${activeLikers.length - 2} others liked your photo`;
        items.push({
          id: `likes-${m.id}`,
          cat: "social",
          type: "likes_group",
          icon: "❤️",
          title: `${activeLikers.length} ${activeLikers.length === 1 ? "Like" : "Likes"} on your photo`,
          body: summary,
          thumb: m.img || "",
          photoId: m.id,
          count: activeLikers.length,
          ts: latestLikeTs || todayStart,
          actionJs: `openInboxLikesPage('${escJs(m.id)}')`,
          actionLabel: "👥 See Who Liked →"
        });
      }
      const comments = Array.isArray(m.comments) ? m.comments : [];
      comments.forEach(c => {
        if (!c || !c.text) return;
        const cu = String(c.username || "").trim().toLowerCase();
        if (cu && cu === myUser) return;
        const ts = parseInboxTimestamp(c.at) || parseInboxTimestamp(c.createdAt) || parseInboxTimestamp(m.updatedAt) || todayStart;
        if (ts < cutoff) return;
        const person = resolvePerson(cu, c.author, c.alliance);
        items.push({
          id: `comm-${m.id}-${c.id || ts}`,
          cat: "social",
          type: "comment",
          icon: "💬",
          title: `${person.alliance ? `[${person.alliance}] ` : ""}${person.name} commented on your photo`,
          body: `“${String(c.text).slice(0, 140)}”`,
          thumb: m.img || "",
          photoId: m.id,
          ts,
          actionJs: `openMemberPostModal('${escJs(m.id)}')`,
          actionLabel: "View Photo →"
        });
      });
    });
  }

  // 2. Live Breaking Announcement (expires 8 days after updatedAt)
  if (state.announcement && state.announcement.active && state.announcement.text) {
    const ts = parseInboxTimestamp(state.announcement.updatedAt) || todayStart;
    if (ts >= cutoff) {
      items.push({
        id: `ann-${ts}`,
        cat: "news",
        type: "announcement",
        icon: "📢",
        title: "Server 201 Breaking Announcement",
        body: state.announcement.text,
        ts,
        actionJs: "navigate('hub')",
        actionLabel: "Open Hub →"
      });
    }
  }

  // 3. New News Articles (within 8 days)
  (typeof getNewsArticles === "function" ? getNewsArticles() : []).forEach(a => {
    if (!a || !a.title) return;
    const ts = parseInboxTimestamp(a.date) || parseInboxTimestamp(a.createdAt);
    if (!ts || ts < cutoff) return;
    items.push({
      id: `news-${a.id}`,
      cat: "news",
      type: "news",
      icon: "📰",
      title: `New Story: ${a.title}`,
      body: a.excerpt || a.tag || "Fresh edition in the Server 201 Chronicles.",
      thumb: a.img || "",
      ts,
      actionJs: `openNewsArticle('${escJs(a.id)}')`,
      actionLabel: "Read Article →"
    });
  });

  // 4. Active Gift Codes (within 8 days of addedAt)
  (Array.isArray(state.giftCodes) ? state.giftCodes : []).forEach(g => {
    if (!g || g.active === false || !g.code) return;
    const ts = parseInboxTimestamp(g.addedAt || g.createdAt) || todayStart;
    if (ts < cutoff) return;
    items.push({
      id: `gift-${g.code}`,
      cat: "gifts",
      type: "gift",
      icon: "🎁",
      title: `Active Gift Code: ${g.code}`,
      body: g.reward ? `Reward: ${g.reward} — tap to copy code!` : "Tap to copy this active Server 201 gift code!",
      ts,
      actionJs: `copyGiftCode('${escJs(g.code)}')`,
      actionLabel: "📋 Copy Code"
    });
  });

  // 5. Recent #announcements Board Posts (within 8 days)
  (Array.isArray(state.boardPosts) ? state.boardPosts : []).forEach(p => {
    if (!p || p.channel !== "announcements" || !p.text) return;
    const ts = parseInboxTimestamp(p.date);
    if (!ts || ts < cutoff) return;
    items.push({
      id: `board-${p.id || ts}`,
      cat: "news",
      type: "board",
      icon: "📌",
      title: `Board Announcement by ${typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(p.author || "Staff") : (p.author || "Staff")}`,
      body: String(p.text).slice(0, 140),
      ts,
      actionJs: "ui.activeChannel='announcements';navigate('board')",
      actionLabel: "Open Board →"
    });
  });

  // 6. Active Polls (open polls within 8 days)
  (Array.isArray(state.polls) ? state.polls : []).forEach(pl => {
    if (!pl || !pl.q) return;
    const st = typeof getPollTimeStatus === "function" ? getPollTimeStatus(pl) : { expired: false };
    if (st.expired) return;
    const ts = parseInboxTimestamp(pl.createdAt) || todayStart;
    if (ts < cutoff) return;
    items.push({
      id: `poll-${pl.id || pl.q.slice(0, 16)}`,
      cat: "gifts",
      type: "poll",
      icon: "📊",
      title: `Live Server Poll: ${pl.q}`,
      body: `${(pl.opts || []).length} options open for voting on the Hub.`,
      ts,
      actionJs: "navigate('hub')",
      actionLabel: "Vote Now →"
    });
  });

  items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return items;
}

function getPersonalInboxUnreadCount() {
  const readAt = getInboxReadAtMs();
  const items = getPersonalInboxItems();
  if (!readAt) return items.length;
  return items.filter(it => (it.ts || 0) > readAt).length;
}

function renderInboxLikesDetailPage(photoId) {
  const m = (Array.isArray(state.memberGallery) ? state.memberGallery : []).find(x => x && x.id === photoId);
  if (!m) {
    return `<div class="card" style="text-align:center;padding:2rem 1rem;">
      <h3>Photo not found</h3>
      <button type="button" class="btn primary" onclick="ui.inboxLikesPhotoId=null;render()">← Back to Inbox</button>
    </div>`;
  }
  const likes = Array.isArray(m.likes) ? m.likes : [];
  const likeMeta = (m.likeMeta && typeof m.likeMeta === "object") ? m.likeMeta : {};
  const profMap = (state.accountProfiles && typeof state.accountProfiles === "object") ? state.accountProfiles : {};
  const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(m.img, "./assets/hero-bg.jpg") : m.img;
  const rows = likes.map(u => {
    const k = String(u || "").trim().toLowerCase();
    const p = profMap[k] || {};
    const meta = likeMeta[k] || {};
    const rawName = p.displayName || meta.name || k || "Member";
    const cleanName = typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(rawName) : rawName;
    const al = p.alliance || meta.alliance || "";
    const avatar = p.avatar ? (typeof safeImgSrc === "function" ? safeImgSrc(p.avatar, "") : p.avatar) : "";
    const displayTag = al ? `[${al}] ${cleanName}` : cleanName;
    const styled = typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(displayTag, k) : esc(displayTag);
    const ts = parseInboxTimestamp(meta.at);
    return { username: k, cleanName, styled, avatar, al, ts };
  }).sort((a, b) => (b.ts || 0) - (a.ts || 0));

  return `
  <section class="inbox-page" aria-label="Who Liked Photo">
    <div class="ig-profile-topbar">
      <button type="button" class="btn ig-back-btn" onclick="ui.inboxLikesPhotoId=null;render()">← Back to Inbox</button>
      <button type="button" class="btn primary" onclick="openMemberPostModal('${escJs(m.id)}')">📸 Open Photo Post</button>
    </div>

    <div class="card inbox-likes-hero">
      <img class="inbox-likes-thumb" src="${esc(imgSrc)}" alt="${esc(m.description || m.name || "Photo")}">
      <div style="min-width:0;flex:1;">
        <div class="kicker">PHOTO LIKES</div>
        <h1 style="margin:0.15rem 0 0.25rem;font-size:clamp(1.3rem,3.4vw,1.75rem);">❤️ ${rows.length} ${rows.length === 1 ? "Person Liked" : "People Liked"} This Photo</h1>
        ${m.description ? `<p style="margin:0;font-size:0.86rem;color:var(--text-dim);">${esc(m.description)}</p>` : ""}
      </div>
    </div>

    <div class="card inbox-likers-list">
      ${rows.length ? rows.map(r => `
        <button type="button" class="inbox-liker-row" onclick="openProfileByIdentity('${escJs(r.username)}','${escJs(r.cleanName)}','')">
          <div class="inbox-liker-left">
            ${r.avatar
              ? `<img class="inbox-liker-av" src="${esc(r.avatar)}" alt="${esc(r.cleanName)}">`
              : `<div class="inbox-liker-av inbox-liker-av-ph">❤️</div>`}
            <div style="min-width:0;text-align:left;">
              <div class="inbox-liker-name notranslate">${r.styled}</div>
              <div class="inbox-liker-sub">@${esc(r.username)}${r.ts ? ` · ${esc(formatInboxExpiryLabel(r.ts))}` : ""}</div>
            </div>
          </div>
          <span class="chip" style="font-size:0.74rem;flex-shrink:0;">View Profile →</span>
        </button>
      `).join("") : `<div class="hub-empty">No likes yet on this photo.</div>`}
    </div>
  </section>`;
}

function renderPersonalInboxPage() {
  if (ui.inboxLikesPhotoId) {
    return renderInboxLikesDetailPage(ui.inboxLikesPhotoId);
  }
  const tab = ui.inboxTab || "all";
  const allItems = getPersonalInboxItems();
  const readAt = getInboxReadAtMs();
  const unreadCount = readAt ? allItems.filter(it => (it.ts || 0) > readAt).length : allItems.length;
  const filtered = allItems.filter(it => tab === "all" || it.cat === tab);
  const socialCount = allItems.filter(it => it.cat === "social").length;
  const newsCount = allItems.filter(it => it.cat === "news").length;
  const giftsCount = allItems.filter(it => it.cat === "gifts").length;
  const isSignedIn = typeof isLoggedIn === "function" && isLoggedIn();

  return `
  <section class="inbox-page" aria-label="Personal Inbox">
    <div class="card inbox-hero">
      <div class="help-device-bar">
        <div>
          <div class="kicker">PERSONAL NOTIFICATIONS · AUTO-EXPIRES IN ${INBOX_EXPIRY_DAYS} DAYS</div>
          <h1 style="margin:0.15rem 0 0;font-size:clamp(1.45rem,3.6vw,2rem);">🔔 Your Inbox ${unreadCount ? `<span class="chip gold" style="vertical-align:middle;font-size:0.76rem;">${unreadCount} New</span>` : ""}</h1>
        </div>
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          ${allItems.length ? `<button type="button" class="btn" onclick="markPersonalInboxRead()">✓ Mark All Read</button>` : ""}
          ${!isSignedIn ? `<button type="button" class="btn gold" onclick="navigate('vip')">🔒 Sign In for Likes &amp; Comments</button>` : ""}
        </div>
      </div>
      <p style="margin:0;font-size:0.85rem;color:var(--text-dim);">All your likes (grouped in one card — tap to see everyone who liked), photo comments, breaking announcements, new Chronicles stories, active gift codes, and live polls. Items automatically expire after <strong>${INBOX_EXPIRY_DAYS} days</strong>.</p>
      <div class="rp-pills" role="tablist" aria-label="Inbox filter">
        <button type="button" class="rp-pill ${tab === "all" ? "active" : ""}" onclick="ui.inboxTab='all';render()">All (${allItems.length})</button>
        <button type="button" class="rp-pill ${tab === "social" ? "active" : ""}" onclick="ui.inboxTab='social';render()">❤️ Likes &amp; Comments (${socialCount})</button>
        <button type="button" class="rp-pill ${tab === "news" ? "active" : ""}" onclick="ui.inboxTab='news';render()">📢 News &amp; Alerts (${newsCount})</button>
        <button type="button" class="rp-pill ${tab === "gifts" ? "active" : ""}" onclick="ui.inboxTab='gifts';render()">🎁 Gift Codes &amp; Polls (${giftsCount})</button>
      </div>
    </div>

    <div class="inbox-list">
      ${filtered.length ? filtered.map(it => {
        const isUnread = !readAt || (it.ts || 0) > readAt;
        const thumbSrc = it.thumb ? (typeof safeImgSrc === "function" ? safeImgSrc(it.thumb, "") : it.thumb) : "";
        return `
        <article class="card inbox-item ${isUnread ? "is-unread" : ""} ${it.type === "likes_group" ? "is-likes-group" : ""}" onclick="${it.actionJs}">
          <div class="inbox-item-icon">${it.icon}</div>
          <div class="inbox-item-body">
            <div class="inbox-item-head">
              <strong class="inbox-item-title">${esc(it.title)}</strong>
              <span class="chip inbox-exp-chip">${esc(formatInboxExpiryLabel(it.ts))}</span>
            </div>
            <p class="inbox-item-desc">${esc(it.body)}</p>
            <div class="inbox-item-foot">
              ${isUnread ? `<span class="inbox-new-dot">● New</span>` : `<span style="color:var(--text-muted);">Read</span>`}
              <span class="rp-open-link">${esc(it.actionLabel)}</span>
            </div>
          </div>
          ${thumbSrc ? `<img class="inbox-item-thumb" loading="lazy" decoding="async" src="${esc(thumbSrc)}" alt="">` : ""}
        </article>`;
      }).join("") : `
        <div class="card" style="text-align:center;padding:2rem 1.2rem;">
          <div style="font-size:2rem;margin-bottom:0.4rem;">🔔</div>
          <h3 style="margin:0 0 0.35rem;">All caught up!</h3>
          <p style="margin:0;font-size:0.86rem;color:var(--text-dim);">No active notifications in this tab right now. New likes, comments, gift codes, and news from the last ${INBOX_EXPIRY_DAYS} days will show up here automatically.</p>
        </div>
      `}
    </div>
  </section>`;
}

// Quick Search, Report Issue & Privacy Guidelines (extracted verbatim from app.js — Phase 6A)
function openQuickSearch() {
  openModal(`
    <div class="qs-shell">
      ${uiModalHeader(esc(t("common.quickSearchTitle")))}
      <div class="qs-search-wrap">
        <input id="qs-input" type="search" class="input qs-input" placeholder="${esc(t('common.searchPlaceholder'))}" oninput="scheduleQuickSearch(this.value)" autocomplete="off" spellcheck="false" aria-label="${esc(t('common.quickSearchTitle'))}">
      </div>
      <div id="qs-results" class="qs-results" role="list"></div>
      <div class="modal-actions qs-actions"><button type="button" class="btn" onclick="closeModal()">${esc(t('common.close'))}</button></div>
    </div>
  `);
  runQuickSearch("");
  setTimeout(() => { const el = document.getElementById("qs-input"); if (el) el.focus(); }, 30);
}
function scheduleQuickSearch(raw) {
  clearTimeout(window._qsDebounceTimer);
  window._qsDebounceTimer = setTimeout(() => {
    window._qsDebounceTimer = null;
    runQuickSearch(raw);
  }, 120);
}
function runQuickSearch(raw) {
  const box = document.getElementById("qs-results");
  if (!box) return;
  const q = String(raw || "").trim().toLowerCase();
  const hits = [];
  const matches = (...parts) => !q || parts.filter(Boolean).join(" ").toLowerCase().includes(q);
  if (q && typeof searchHelpEverything === "function") {
    searchHelpEverything(raw).forEach(h => {
      hits.push({ tag: h.tag, title: h.title, customJs: h.action });
    });
  }
  if (!q) {
    hits.push({ tag: "❓ Help", title: "Help Center — Phone & Desktop Guides", go: "help" });
    hits.push({ tag: "✨ Feed", title: "Recent Posts — Latest Photos & Board", go: "recent" });
    hits.push({ tag: "⚙️ Menu", title: "Manage My Home Layout", customJs: "openManageHomeModal()" });
    if (typeof isLoggedIn === "function" && isLoggedIn()) {
      hits.push({ tag: "✏️ Profile", title: "Edit My Profile (Name & Avatar)", customJs: "openEditMyProfileModal()" });
    }
  }
  getNewsArticles().forEach(n => {
    if (matches(n.title, n.excerpt, n.tag)) hits.push({ tag: "📰 " + (n.tag || "News"), title: n.title, go: "news", newsId: n.id });
  });
  (state.giftCodes || []).forEach(g => {
    if (matches(g.code, g.reward)) hits.push({ tag: "🎁 Gift Code", title: g.code + " — " + (g.reward || ""), go: "hub" });
  });
  (state.events || []).forEach(ev => {
    if (matches(ev.name, ev.alliance, ev.time, ev.date)) hits.push({ tag: "📅 Event", title: `${ev.name} (${ev.alliance}) · ${ev.time} ST (${stToLocal(ev.time)} local)`, go: "alliances" });
  });
  (state.boardPosts || []).forEach(p => {
    const normCh = p.channel === "turkish-chat" ? "global-chat" : p.channel;
    if (matches(normCh, p.author, p.text)) hits.push({ tag: "📜 #" + normCh, title: String(p.text || "").slice(0, 95) + (String(p.text || "").length > 95 ? "…" : ""), go: "board", ch: normCh });
  });
  (state.omarVideos || []).forEach(v => {
    if (matches(v.title, v.note)) hits.push({ tag: "📺 Omar TV", title: v.title, go: "omar", omarId: v.youtubeId || v.id || "" });
  });
  getAlliances().forEach(a => {
    if (matches(a.code, a.name, a.lead, a.blurb)) hits.push({ tag: "⚔️ Alliance", title: `${a.code} — ${a.name} (Lead: ${a.lead})`, go: "alliances" });
  });
  getWardens().forEach(w => {
    if (matches(w.name, w.alliance, w.duties)) hits.push({ tag: "👑 Warden", title: `${w.name} (${w.alliance}) — ${w.role}`, go: "gallery" });
  });
  const seen = new Set();
  const top = hits.filter(h => {
    const k = `${h.tag}|${h.title}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 14);
  box.innerHTML = top.length ? top.map(h => `<button type="button" class="qs-item" role="listitem" onclick="${h.ch ? `ui.activeChannel='${escJs(h.ch)}';` : ""}${h.customJs ? `closeModal();${h.customJs}` : (h.newsId ? `closeModal();openNewsArticle('${escJs(h.newsId)}')` : (h.omarId ? `closeModal();openOmarWatch('${escJs(h.omarId)}')` : `closeModal();navigate('${h.go}')`))}"><span class="chip qs-tag">${esc(h.tag)}</span><span class="qs-title">${esc(h.title)}</span></button>`).join("") : `<div class="qs-empty">No matches found for “${esc(raw)}”.</div>`;
}


function openReportIssueModal() {
  if (ui.route && ui.route !== "report") ui.reportReturnRoute = ui.route;
  if (typeof closeModal === "function") closeModal(true);
  navigate("report");
}

function renderReportIssuePage() {
  const defaultName = (state.vipUser && state.vipUser.name) ? state.vipUser.name : "";
  const backRoute = ui.reportReturnRoute || "hub";
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <button type="button" class="btn" style="padding:0.32rem 0.72rem;font-size:0.8rem;margin-bottom:0.55rem;" onclick="navigate('${escJs(backRoute)}')">← Back</button>
      <div class="kicker">SERVER 201 STAFF INBOX</div>
      <h1>🐛 Report Bug or Abuse</h1>
      <p style="color:var(--text-dim);margin:0.2rem 0 0;font-size:0.88rem;">Flag a technical bug or report rule-breaking content to Server 201 staff. Bug and Abuse reports are tagged separately in the staff Inbox.</p>
    </div>
  </div>
  <div class="card gold" style="max-width:680px;">
    <form onsubmit="submitReportIssue(event)">
      <label class="field-label" for="rep-type">Report Type</label>
      <select id="rep-type" name="reportType" class="select" required>
        <option value="BUG">🐛 Bug Report — Broken button, layout glitch, or sync error</option>
        <option value="ABUSE">🚨 Abuse / Rule Violation — Spam, harassment, or offensive content</option>
      </select>
      <label class="field-label" for="rep-name">Your In-Game Name</label>
      <input id="rep-name" name="name" class="input" maxlength="60" required placeholder="e.g. Sam [HAV]" value="${esc(defaultName)}">
      <label class="field-label" for="rep-target">Page, Feature, or Player Involved (optional)</label>
      <input id="rep-target" name="target" class="input" maxlength="100" placeholder="e.g. Page: ${esc(backRoute)} or player/post title">
      <label class="field-label" for="rep-details">What happened?</label>
      <textarea id="rep-details" name="details" class="textarea" maxlength="750" required placeholder="Describe the bug steps or rule violation clearly..."></textarea>
      <div style="display:flex;gap:0.55rem;justify-content:flex-end;margin-top:1rem;flex-wrap:wrap;">
        <button type="button" class="btn" onclick="navigate('${escJs(backRoute)}')">Cancel</button>
        <button type="submit" class="btn gold">Submit Report</button>
      </div>
    </form>
  </div>`;
}

async function submitReportIssue(e) {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const repType = String(fd.get("reportType") || "BUG").toUpperCase() === "ABUSE" ? "ABUSE" : "BUG";
  const tag = repType === "ABUSE" ? "[ABUSE]" : "[BUG]";
  const name = String(fd.get("name") || "").trim().slice(0, 60);
  const target = String(fd.get("target") || "").trim().slice(0, 100);
  const details = String(fd.get("details") || "").trim().slice(0, 750);
  if (!name || !details) { toast("Please enter your name and report details."); return; }
  const payload = {
    kind: `${tag} Report`,
    name,
    info: `${tag} ${target || (repType === "ABUSE" ? "Community report" : "Page: " + (ui.reportReturnRoute || "hub"))}`.slice(0, 120),
    body: `${tag} ${details}`.slice(0, 800)
  };
  await withButtonBusy(form, "Sending...", async () => {
    let code = null;
    if (typeof _apiLive !== "undefined" && _apiLive && typeof syncPublicSubmission === "function") {
      code = await syncPublicSubmission(payload);
    }
    if (!code && typeof _apiLive !== "undefined" && _apiLive) {
      toast("⚠️ Couldn't send your report right now. Please wait a moment and try again.");
      return;
    }
    if (!code) {
      code = "201-" + Math.random().toString(16).slice(2, 8).toUpperCase();
      state.submissions = state.submissions || {};
      state.submissions[code] = Object.assign({}, payload, { status: "Pending review" });
      saveState();
    }
    if (typeof markModalClean === "function") markModalClean();
    if (typeof closeModal === "function") closeModal(true);
    try { form.reset(); } catch (err) {}
    toast(`✅ ${tag} Report received! Receipt: ${code}`);
    if (ui.route === "report") navigate(ui.reportReturnRoute || "hub");
  });
}


function openPrivacyGuidelinesModal() {
  if (ui.route && ui.route !== "privacy") ui.privacyReturnRoute = ui.route;
  if (typeof closeModal === "function") closeModal(true);
  navigate("privacy");
}

function renderPrivacyGuidelinesPage() {
  const backRoute = ui.privacyReturnRoute || "hub";
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <button type="button" class="btn" style="padding:0.32rem 0.72rem;font-size:0.8rem;margin-bottom:0.55rem;" onclick="navigate('${escJs(backRoute)}')">← Back</button>
      <div class="kicker">CELLBLOCK 201 · TRUST &amp; SAFETY</div>
      <h1>🔒 Privacy, Data Handling &amp; Guidelines</h1>
    </div>
  </div>
  <div class="card" style="max-width:780px;display:flex;flex-direction:column;gap:1rem;font-size:0.9rem;line-height:1.6;color:var(--text-dim);">
    <div>
      <strong style="color:var(--gold-soft);display:block;margin-bottom:0.2rem;">1. What Data Cellblock 201 Stores</strong>
      <p style="margin:0;">When you create a Member Pass, submit a VIP Roster dossier, post to the Board, or file a Migration/Bug/Abuse report, we store only the in-game identifiers and content you submit (username, display label, alliance, server #, game ID #, salted PBKDF2-SHA256 password hash, roster/submission fields, and staff audit logs) in <strong>Cloudflare D1</strong>. Uploaded public images are stored in <strong>Cloudflare R2</strong>.</p>
    </div>
    <div>
      <strong style="color:var(--gold-soft);display:block;margin-bottom:0.2rem;">2. Cookies, Local Storage &amp; Offline Cache</strong>
      <p style="margin:0;">Signed-in accounts use a single <code>HttpOnly</code>, <code>Secure</code>, <code>SameSite=Lax</code> session cookie (<code>cb201_sess</code>). Your browser's <code>localStorage</code> and Service Worker cache store your selected language, theme preferences, cross-tab sign-in/sign-out sync signals, and public shell assets for fast offline-tolerant loading.</p>
    </div>
    <div>
      <strong style="color:var(--gold-soft);display:block;margin-bottom:0.2rem;">3. Infrastructure &amp; Third-Party Services</strong>
      <p style="margin:0;">This site runs on <strong>Cloudflare Pages</strong> and Pages Functions, which process IP addresses and standard request metadata at the edge for routing, DDoS protection, and rate limiting. External network requests are limited to <strong>Google Fonts</strong> (typography) and <strong>YouTube</strong> (when watching Omar TV embeds or syncing Omar's public RSS feed).</p>
    </div>
    <div>
      <strong style="color:var(--gold-soft);display:block;margin-bottom:0.2rem;">4. Community Guidelines &amp; Removal Requests</strong>
      <p style="margin:0;">Respect Server 201 alliances (HAV, SoA, ROF, NBD). Do not post real-world personal data, spam, harassment, or malicious links. To report abuse, bugs, or request removal of your roster entry or account, use the <strong>Report Bug / Abuse</strong> page to reach Server 201 staff.</p>
    </div>
    <div style="display:flex;gap:0.55rem;justify-content:flex-end;margin-top:0.35rem;flex-wrap:wrap;">
      <button type="button" class="btn gold" onclick="openReportIssueModal()">🐛 Report Bug / Abuse</button>
      <button type="button" class="btn primary" onclick="navigate('${escJs(backRoute)}')">← Back</button>
    </div>
  </div>`;
}

