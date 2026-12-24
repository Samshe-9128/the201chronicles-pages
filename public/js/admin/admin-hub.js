// Cellblock 201 — Unified One-Place Owner Hub / Admin Hub (2-Tier RBAC)

const HUB_SECTIONS = [
  { id: "inbox",     group: "queue",   icon: "📥", label: "Inbox",             ownerOnly: false },
  { id: "news",      group: "content", icon: "📰", label: "News",              ownerOnly: false },
  { id: "events",    group: "content", icon: "📅", label: "Events",            ownerOnly: false },
  { id: "gifts",     group: "content", icon: "🎁", label: "Gift Codes",        ownerOnly: false },
  { id: "polls",     group: "content", icon: "📊", label: "Polls",             ownerOnly: false },
  { id: "riddles",   group: "content", icon: "🕵️", label: "Riddles",           ownerOnly: false },
  { id: "omar",      group: "content", icon: "📺", label: "Omar TV",           ownerOnly: false },
  { id: "board",     group: "content", icon: "💬", label: "Board",             ownerOnly: false },
  { id: "gallery",   group: "content", icon: "🖼️", label: "Gallery & Wardens", ownerOnly: false },
  { id: "trivia",    group: "content", icon: "🧠", label: "Trivia",            ownerOnly: false },
  { id: "court",     group: "content", icon: "⚖️", label: "Courtroom",         ownerOnly: false },
  { id: "roster",    group: "content", icon: "👑", label: "VIP Roster",        ownerOnly: false },
  { id: "alliances", group: "owner",   icon: "⚔️", label: "Alliances",         ownerOnly: true  },
  { id: "site",      group: "owner",   icon: "⚙️", label: "Site & Banner",     ownerOnly: true  },
  { id: "accounts",  group: "owner",   icon: "👥", label: "Accounts",          ownerOnly: true  },
  { id: "backup",    group: "owner",   icon: "💾", label: "Backup & Reset",    ownerOnly: true  }
];

function selectHubSection(secId) {
  const owner = isOwner();
  const found = HUB_SECTIONS.find(s => s.id === secId && (!s.ownerOnly || owner));
  ui.adminSection = found ? found.id : "inbox";
  ui.adminQ = "";
  render();
}

function getSectionCount(secId) {
  switch (secId) {
    case "inbox": return getVisiblePendingCount();
    case "news": return (state.newsArticles || []).length;
    case "events": return (state.events || []).length;
    case "gifts": return (state.giftCodes || []).length;
    case "polls": return (state.polls || []).length;
    case "riddles": return (state.riddles || []).length;
    case "omar": return (state.omarVideos || []).length;
    case "board": return (state.boardPosts || []).length;
    case "gallery": return (state.galleryExtra || []).length + (state.memberGallery || []).length + (isOwner() ? getWardens().length : 0);
    case "trivia": return (state.triviaQuestions || []).length;
    case "court": return (state.courtCases || []).length;
    case "roster": return (state.roster || []).length;
    case "alliances": return getAlliances().length;
    case "accounts": return (state.admins || []).length;
    default: return 0;
  }
}

function renderAdmin() {
  if (!isSamAdmin()) {
    return `<div class="card glow" style="max-width:520px;margin:2rem auto;text-align:center;">
      <span class="chip">🔒 Staff Access Required</span>
      <h2 style="margin-top:0.65rem;">Owner &amp; Admin Hub</h2>
      <p style="color:var(--text-muted);font-size:0.88rem;">This area is restricted to Server 201 staff. Sign in via VIP Lounge if you have an Owner or Admin account.</p>
      <div style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap;margin-top:0.85rem;">
        <button class="btn primary" onclick="navigate('vip')">🔑 VIP Sign In</button>
        <button class="btn" onclick="navigate('hub')">← Back to Hub</button>
      </div>
    </div>`;
  }

  const activeAdm = getActiveAdmin();
  const owner = isOwner();
  const visibleSections = HUB_SECTIONS.filter(s => !s.ownerOnly || owner);
  if (!visibleSections.some(s => s.id === ui.adminSection)) ui.adminSection = "inbox";
  const sec = ui.adminSection;
  const q = String(ui.adminQ || "").trim().toLowerCase();

  const renderNavBtn = (s) => {
    const cnt = getSectionCount(s.id);
    const active = s.id === sec;
    const badge = (s.id === "inbox" && cnt > 0)
      ? `<span class="hub-badge urgent">${cnt}</span>`
      : (cnt > 0 ? `<span class="hub-badge">${cnt}</span>` : "");
    return `<button type="button" class="hub-nav-btn ${active ? "active" : ""}" onclick="selectHubSection('${s.id}')" aria-current="${active ? "page" : "false"}">
      <span class="hub-nav-ico">${s.icon}</span>
      <span class="hub-nav-lbl">${esc(s.label)}</span>
      ${badge}
    </button>`;
  };

  const queueSecs = visibleSections.filter(s => s.group === "queue");
  const contentSecs = visibleSections.filter(s => s.group === "content");
  const ownerSecs = visibleSections.filter(s => s.group === "owner");

  let bodyHtml = "";
  if (sec === "inbox") bodyHtml = renderHubInbox(owner);
  else if (sec === "news") bodyHtml = renderHubNews(owner, q);
  else if (sec === "events") bodyHtml = renderHubEvents(owner, q);
  else if (sec === "gifts") bodyHtml = renderHubGifts(owner, q);
  else if (sec === "polls") bodyHtml = renderHubPolls(owner, q);
  else if (sec === "riddles") bodyHtml = renderHubRiddles(owner, q);
  else if (sec === "omar") bodyHtml = renderHubOmar(owner, q);
  else if (sec === "board") bodyHtml = renderHubBoard(owner, q);
  else if (sec === "gallery") bodyHtml = renderHubGallery(owner, q);
  else if (sec === "trivia") bodyHtml = renderHubTrivia(owner, q);
  else if (sec === "court") bodyHtml = renderHubCourt(owner, q);
  else if (sec === "roster") bodyHtml = renderHubRoster(owner, q);
  else if (sec === "alliances" && owner) bodyHtml = renderHubAlliances(q);
  else if (sec === "site" && owner) bodyHtml = renderHubSiteAndBanner();
  else if (sec === "accounts" && owner) bodyHtml = renderHubAccounts(q);
  else if (sec === "backup" && owner) bodyHtml = renderHubBackup();

  return `
    <div class="hub-header">
      <div>
        <span class="chip" style="border-color:${owner ? "var(--gold)" : "var(--mint)"};color:${owner ? "var(--gold)" : "var(--mint)"};">${owner ? "👑 Owner Hub" : "🛡️ Admin Hub"}</span>
        <h1 class="hub-title">${owner ? "Owner Hub" : "Admin Hub"}</h1>
        <p class="hub-sub">Signed in as <strong>${esc(activeAdm.label)}</strong> · ${owner ? "Full control — Add, Edit, Delete, Site &amp; Accounts" : "Day-to-day content — Inbox, Add &amp; Edit"}</p>
      </div>
      <div class="hub-header-actions">
        <button class="btn" onclick="openManageHomeModal()">⚙️ Manage Home</button>
        ${!owner ? `<button class="btn" onclick="openChangePasswordModal()">🔑 Password</button>` : ""}
        <button class="btn" onclick="adminSignOut()">🚪 Sign Out</button>
      </div>
    </div>

    <div class="hub-mobile-pills" role="tablist" aria-label="Hub sections">
      ${visibleSections.map(s => {
        const cnt = getSectionCount(s.id);
        const active = s.id === sec;
        const badge = (s.id === "inbox" && cnt > 0) ? ` <span class="hub-pill-cnt">${cnt}</span>` : "";
        return `<button type="button" class="hub-pill ${active ? "active" : ""}" onclick="selectHubSection('${s.id}')">${s.icon} ${esc(s.label)}${badge}</button>`;
      }).join("")}
    </div>

    <div class="hub-layout">
      <aside class="hub-sidebar" aria-label="Hub navigation">
        <div class="hub-nav-group">
          <div class="hub-nav-heading">Queue</div>
          ${queueSecs.map(renderNavBtn).join("")}
        </div>
        <div class="hub-nav-group">
          <div class="hub-nav-heading">Content</div>
          ${contentSecs.map(renderNavBtn).join("")}
        </div>
        ${ownerSecs.length ? `<div class="hub-nav-group">
          <div class="hub-nav-heading">Owner Only</div>
          ${ownerSecs.map(renderNavBtn).join("")}
        </div>` : ""}
      </aside>

      <section class="hub-main">
        ${bodyHtml}
      </section>
    </div>
  `;
}

function renderHubSectionHeader(icon, title, subtitle, actionsHtml = "", showSearch = false) {
  return `
    <div class="hub-sec-head">
      <div>
        <h2 class="hub-sec-title">${icon} ${esc(title)}</h2>
        ${subtitle ? `<p class="hub-sec-sub">${subtitle}</p>` : ""}
      </div>
      <div class="hub-sec-actions">${actionsHtml}</div>
    </div>
    ${showSearch ? `<div class="hub-search-wrap">
      <input id="hub-section-search" class="input" type="search" placeholder="Filter ${esc(title.toLowerCase())}..." value="${esc(ui.adminQ || "")}" oninput="ui.adminQ=this.value;renderKeepFocusDebounced(this,120);" aria-label="Filter ${esc(title)}">
    </div>` : ""}
  `;
}

function parseVipRequestMeta(r) {
  const rawNote = String((r && r.note) || "").trim();
  let dossier = null;
  if (rawNote.startsWith("DOSSIER:")) {
    try { dossier = JSON.parse(rawNote.slice(8).trim()); } catch (e) {}
  }
  const playerId = (dossier && dossier.playerId) || (r && r.playerId) || "";
  const shield = (dossier && dossier.shield) || (r && r.shield) || "";
  const bomber = (dossier && dossier.bomber) || (r && r.bomber) || "";
  const shooter = (dossier && dossier.shooter) || (r && r.shooter) || "";
  const t11 = (dossier && dossier.t11) || (r && r.t11) || ((shield || bomber || shooter) && typeof computeT11Summary === "function" ? computeT11Summary(shield, bomber, shooter) : "Standard");
  const troops = (dossier && dossier.troops) || (r && r.troops) || ((shield || bomber || shooter) && typeof buildTroopsSummaryText === "function" ? buildTroopsSummaryText(shield, bomber, shooter) : "");
  const heroes = (dossier && dossier.heroes) || (r && r.heroes) || "";
  const power = (dossier && dossier.power) || (r && r.power) || "";
  const noteText = dossier ? (dossier.note || [shield && `S:${shield}`, bomber && `B:${bomber}`, shooter && `Sh:${shooter}`].filter(Boolean).join(" · ")) : rawNote;
  const date = (r && (r.date || (r.created_at ? String(r.created_at).slice(0, 10) : ""))) || "";
  return { playerId, shield, bomber, shooter, t11, troops, heroes, power, noteText, date };
}

// 1. Inbox (Owner + Admin)
function renderHubInbox(owner) {
  const pending = state.pendingQueue || [];
  const vipReqs = state.vipRequests || [];
  const receipts = Object.entries(state.submissions || {}).map(([code, r]) => Object.assign({ code }, r || {}));
  const pendingReceipts = receipts.filter(r => r.status === "Pending review");

  return `
    ${renderHubSectionHeader("📥", "Inbox", "Approve or reject community submissions, VIP join requests, and migration receipts.")}
    <div class="hub-stack">
      <div class="card">
        <div class="hub-card-head">
          <h3>📩 Community Submissions (${pending.length})</h3>
        </div>
        ${pending.length ? pending.map((item, idx) => {
          const p = item.payload || {};
          const preview = p.title || p.clue || p.q || p.name || p.code || p.text || item.kind;
          return `<div class="hub-row">
            <div class="hub-row-info">
              <div class="hub-row-title"><span class="chip">${esc(item.kind)}</span> ${esc(String(preview).slice(0, 120))}</div>
              <div class="hub-row-meta">From ${esc(item.submittedBy || "Member")} · ${esc(item.date || "")}</div>
            </div>
            <div class="hub-row-actions">
              <button class="btn primary" onclick="adminApprovePending(${idx})">✅ Approve</button>
              <button class="btn danger" onclick="adminRejectPending(${idx})">✕ Reject</button>
            </div>
          </div>`;
        }).join("") : `<div class="hub-empty">No pending community submissions.</div>`}
      </div>

      <div class="card">
        <div class="hub-card-head">
          <h3>👑 VIP Join Requests (${vipReqs.length})</h3>
        </div>
        ${vipReqs.length ? vipReqs.map((r, idx) => {
          const m = parseVipRequestMeta(r);
          return `
          <div class="hub-row">
            <div class="hub-row-info">
              <div class="hub-row-title">${esc(r.name)} <span class="chip">${esc(r.alliance || "201")}</span></div>
              <div class="hub-row-meta">${m.playerId ? `ID: ${esc(m.playerId)} · ` : ""}${esc(m.t11)}${m.noteText ? ` · ${esc(m.noteText.slice(0, 90))}` : ""}${m.date ? ` · ${esc(m.date)}` : ""}</div>
            </div>
            <div class="hub-row-actions">
              <button class="btn primary" onclick="adminApproveVip(${idx})">✅ Add to Roster</button>
              <button class="btn danger" onclick="adminDismissVip(${idx})">✕ Dismiss</button>
            </div>
          </div>`;
        }).join("") : `<div class="hub-empty">No pending VIP join requests.</div>`}
      </div>

      <div class="card">
        <div class="hub-card-head">
          <h3>🚢 Migration, Bug & Abuse Receipts (${pendingReceipts.length} pending / ${receipts.length} total)</h3>
        </div>
        ${receipts.length ? receipts.map(r => {
          const kindStr = String(r.kind || "Migration");
          const isAbuse = kindStr.toUpperCase().includes("[ABUSE]");
          const isBug = kindStr.toUpperCase().includes("[BUG]");
          const chipCls = isAbuse ? "chip rose" : (isBug ? "chip gold" : "chip");
          const kindLabel = isAbuse ? "🚨 " + kindStr : (isBug ? "🐛 " + kindStr : kindStr);
          return `
          <div class="hub-row">
            <div class="hub-row-info">
              <div class="hub-row-title"><code>${esc(r.code)}</code> — ${esc(r.name || "Applicant")} <span class="${chipCls}">${esc(kindLabel)}</span></div>
              <div class="hub-row-meta">Status: <strong>${esc(r.status || "Pending review")}</strong>${r.info ? ` · ${esc(r.info)}` : ""}${r.body ? ` · ${esc(String(r.body).slice(0, 120))}` : ""}</div>
            </div>
            <div class="hub-row-actions">
              ${(isAbuse || isBug) ? `
                <button class="btn primary" onclick="adminSetReceipt('${escJs(r.code)}','Resolved')">✅ Resolved</button>
                <button class="btn" onclick="adminSetReceipt('${escJs(r.code)}','Reviewed')">👀 Reviewed</button>
                <button class="btn danger" onclick="adminSetReceipt('${escJs(r.code)}','Dismissed')">✕ Dismiss</button>
              ` : `
                <button class="btn primary" onclick="adminSetReceipt('${escJs(r.code)}','Approved')">✅ Approve</button>
                <button class="btn" onclick="adminSetReceipt('${escJs(r.code)}','Waitlisted')">⏳ Waitlist</button>
                <button class="btn danger" onclick="adminSetReceipt('${escJs(r.code)}','Declined')">✕ Decline</button>
              `}
            </div>
          </div>`;
        }).join("") : `<div class="hub-empty">No migration, bug, or abuse receipts yet.</div>`}
      </div>
    </div>
  `;
}

// 2. News
function renderHubNews(owner, q) {
  const list = (state.newsArticles || []).filter(a => !q || `${a.title} ${a.tag || ""} ${a.author || ""} ${a.excerpt || ""}`.toLowerCase().includes(q));
  const allNotes = [];
  const notesMap = (state.newsNotes && typeof state.newsNotes === "object") ? state.newsNotes : {};
  Object.keys(notesMap).forEach(aid => {
    const arr = Array.isArray(notesMap[aid]) ? notesMap[aid] : [];
    const art = (state.newsArticles || []).find(a => a && a.id === aid);
    arr.forEach((n, idx) => {
      if (!n || !n.text) return;
      if (q && !`${n.by || ""} ${n.text || ""} ${(art && art.title) || ""}`.toLowerCase().includes(q)) return;
      allNotes.push({ aid, idx, title: (art && art.title) || "News Story", by: n.by || "Member", text: n.text, date: n.date || "" });
    });
  });
  allNotes.reverse();
  return `
    ${renderHubSectionHeader("📰", "News", "Publish, feature, edit, or remove Server 201 Chronicles stories and moderate reader notes.", `<button class="btn primary" onclick="openNewsEditorModal()">+ Add Story</button>`, true)}
    <div class="hub-stack">
      <div class="card">
        <div class="hub-card-head"><h3>📰 Stories (${list.length})</h3></div>
        ${list.length ? list.map(a => `
          <div class="hub-row">
            <div class="hub-row-info">
              <div class="hub-row-title">${a.featured ? "⭐ " : ""}${esc(a.title)}</div>
              <div class="hub-row-meta"><span class="chip">${esc(a.tag || "Server News")}</span> · By ${esc(a.author || "Staff")} · ${esc(a.date || "")}</div>
            </div>
            <div class="hub-row-actions">
              ${!a.featured ? `<button class="btn" onclick="setFeaturedNews('${escJs(a.id)}')">⭐ Feature</button>` : `<span class="chip" style="color:var(--gold);border-color:var(--gold);">Featured</span>`}
              <button class="btn" onclick="openNewsEditorModal('${escJs(a.id)}')">✏️ Edit</button>
              ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('story &quot;${escJs(a.title)}&quot;',()=>deleteNewsArticle('${escJs(a.id)}'))">🗑️ Delete</button>` : ""}
            </div>
          </div>
        `).join("") : `<div class="hub-empty">No news stories match your filter.</div>`}
      </div>

      <div class="card">
        <div class="hub-card-head"><h3>💬 Recent News Comments (${allNotes.length})</h3></div>
        ${allNotes.length ? allNotes.slice(0, 40).map(n => `
          <div class="hub-row">
            <div class="hub-row-info">
              <div class="hub-row-title">${esc(n.by)} <span class="chip">${esc(n.title.slice(0, 34))}</span></div>
              <div class="hub-row-meta">${esc(n.text.slice(0, 120))}${n.date ? ` · ${esc(n.date)}` : ""}</div>
            </div>
            <div class="hub-row-actions">
              <button class="btn" onclick="openNewsArticle('${escJs(n.aid)}')">👁️ View</button>
              ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('comment by ${escJs(n.by)}',()=>adminDeleteNewsComment('${escJs(n.aid)}',${n.idx}))">🗑️ Delete</button>` : ""}
            </div>
          </div>
        `).join("") : `<div class="hub-empty">No reader comments on news articles yet.</div>`}
      </div>
    </div>
  `;
}

// 3. Events
function renderHubEvents(owner, q) {
  const pastCnt = typeof getPastDatedEvents === "function" ? getPastDatedEvents().length : 0;
  const rows = (state.events || []).map((ev, idx) => ({ ev, idx })).filter(({ ev }) => !q || `${ev.name} ${ev.alliance} ${ev.date} ${ev.note}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("📅", "Events", "Manage Server 201 daily, repeating, and dated alliance events.", `
      ${owner && pastCnt ? `<button class="btn danger" onclick="archivePastEvents()">🧹 Clear ${pastCnt} Past</button>` : ""}
      <button class="btn primary" onclick="openEventModal()">+ Add Event</button>
    `, true)}
    <div class="card">
      ${rows.length ? rows.map(({ ev, idx }) => {
        const sched = ev.date === "daily" ? "🔁 Daily" : (Number(ev.repeatDays) > 1 ? `🔄 Every ${Number(ev.repeatDays)}d` : `📅 ${esc(ev.date || "")}`);
        return `<div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title"><span class="chip">${esc(ev.alliance || "ALL")}</span> ${esc(ev.name)}</div>
            <div class="hub-row-meta">${sched} · ${esc(ev.time || "18:00")} ST${ev.note ? ` · ${esc(ev.note)}` : ""}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEventModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('event &quot;${escJs(ev.name)}&quot;',()=>adminDelItem('events',${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>`;
      }).join("") : `<div class="hub-empty">No events scheduled.</div>`}
    </div>
  `;
}

// 4. Gift Codes
function renderHubGifts(owner, q) {
  const rows = (state.giftCodes || []).map((g, idx) => ({ g, idx })).filter(({ g }) => !q || `${g.code} ${g.reward}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("🎁", "Gift Codes", "Add, update, or remove active Lands of Jail gift codes.", `<button class="btn primary" onclick="openAddGiftCodeModal()">+ Add Code</button>`, true)}
    <div class="card">
      ${rows.length ? rows.map(({ g, idx }) => `
        <div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title"><code>${esc(g.code)}</code></div>
            <div class="hub-row-meta">${esc(g.reward || "Active reward")}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditGiftCodeModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('gift code ${escJs(g.code)}',()=>adminDelGiftCode(${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="hub-empty">No active gift codes.</div>`}
    </div>
  `;
}

// 5. Polls
function renderHubPolls(owner, q) {
  const rows = (state.polls || []).map((p, idx) => ({ p, idx })).filter(({ p }) => !q || `${p.q} ${(p.opts || []).map(o => typeof o === "string" ? o : (o && o.t) || "").join(" ")}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("📊", "Polls", "Create, edit, or delete community polls on the front hub.", `<button class="btn primary" onclick="openAddPollModal()">+ Add Poll</button>`, true)}
    <div class="card">
      ${rows.length ? rows.map(({ p, idx }) => {
        const total = Array.isArray(p.votes)
          ? p.votes.reduce((s, v) => s + Number(v || 0), 0)
          : (p.opts || []).reduce((s, o) => s + Number((o && o.v) || 0), 0);
        const pt = typeof getPollTimeStatus === "function" ? getPollTimeStatus(p) : { hasLimit: false, label: "" };
        return `<div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title">${esc(p.q)}</div>
            <div class="hub-row-meta">${(p.opts || []).length} options · ${total} votes · ${pt.hasLimit ? esc(pt.label) : "No limit"}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditPollModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('this poll',()=>adminDelPoll(${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>`;
      }).join("") : `<div class="hub-empty">No polls yet.</div>`}
    </div>
  `;
}

// 6. Riddles
function renderHubRiddles(owner, q) {
  const rows = (state.riddles || []).map((r, idx) => ({ r, idx })).filter(({ r }) => !q || `${r.clue} ${r.answer} ${r.hint}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("🕵️", "Riddles", "Manage Server 201 riddles, answers, and hints.", `<button class="btn primary" onclick="openSubmitRiddleModal()">+ Add Riddle</button>`, true)}
    <div class="card">
      ${rows.length ? rows.map(({ r, idx }) => `
        <div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title">${esc(String(r.clue || "").slice(0, 110))}</div>
            <div class="hub-row-meta">Answer: <strong>${esc(r.answer || "")}</strong>${r.hint ? ` · Hint: ${esc(r.hint)}` : ""}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditRiddleModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('riddle #${idx + 1}',()=>adminDelItem('riddles',${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="hub-empty">No riddles match your filter.</div>`}
    </div>
  `;
}

// 7. Omar TV
function renderHubOmar(owner, q) {
  const rows = (state.omarVideos || []).map((v, idx) => ({ v, idx })).filter(({ v }) => !q || `${v.title} ${v.note} ${v.youtubeId}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("📺", "Omar TV", "Manage YouTube video episodes or sync Omar's feed.", `
      <button class="btn" onclick="syncOmarFeed(true)">🔄 Sync YouTube</button>
      <button class="btn primary" onclick="openAddVideoModal()">+ Add Video</button>
    `, true)}
    <div class="card">
      ${rows.length ? rows.map(({ v, idx }) => `
        <div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title">${esc(v.title)}</div>
            <div class="hub-row-meta">ID: <code>${esc(v.youtubeId || "—")}</code>${v.note ? ` · ${esc(v.note)}` : ""}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditVideoModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('video &quot;${escJs(v.title)}&quot;',()=>adminDelItem('omarVideos',${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="hub-empty">No Omar TV videos found.</div>`}
    </div>
  `;
}

// 8. Board
function renderHubBoard(owner, q) {
  const rows = (state.boardPosts || []).map((p, idx) => ({ p, idx })).filter(({ p }) => !q || `${p.author} ${p.channel} ${p.text}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("💬", "Community Board", "Post announcements or edit community board messages.", `<button class="btn primary" onclick="openAddBoardPostModal()">+ Add Post</button>`, true)}
    <div class="card">
      ${rows.length ? rows.map(({ p, idx }) => `
        <div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title"><span class="chip">#${esc(p.channel === "turkish-chat" ? "global-chat" : (p.channel || "board"))}</span> ${esc(String(p.text || "").slice(0, 120))}</div>
            <div class="hub-row-meta">By ${esc(p.author || "Member")} · ${esc(p.date || "")}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditBoardModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('this board post',()=>adminDelItem('boardPosts',${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="hub-empty">No board posts match your filter.</div>`}
    </div>
  `;
}

// 9. Gallery & Wardens
function renderHubGallery(owner, q) {
  const posters = (state.galleryExtra || []).map((g, idx) => ({ g, idx })).filter(({ g }) => !q || `${g.title}`.toLowerCase().includes(q));
  const memberPhotos = (Array.isArray(state.memberGallery) ? state.memberGallery : []).filter(m => m && (!q || `${m.name || ""} ${m.ownerUsername || ""} ${m.alliance || ""} ${m.description || ""}`.toLowerCase().includes(q)));
  const wardens = owner ? getWardens().filter(w => !q || `${w.name} ${w.alliance} ${w.role}`.toLowerCase().includes(q)) : [];
  const hiddenCount = (state.hiddenWardens || []).length;

  const photoComments = [];
  (Array.isArray(state.memberGallery) ? state.memberGallery : []).forEach(m => {
    if (!m || !Array.isArray(m.comments)) return;
    m.comments.forEach(c => {
      if (!c || !c.text) return;
      if (q && !`${c.author || c.username || ""} ${c.text || ""} ${m.name || ""}`.toLowerCase().includes(q)) return;
      photoComments.push({ photoId: m.id, photoImg: m.img, photoOwner: m.name || m.ownerUsername || "Member", commentId: c.id, author: c.author || c.username || "Member", alliance: c.alliance || "", text: c.text, createdAt: c.createdAt || "" });
    });
  });
  photoComments.reverse();
  return `
    ${renderHubSectionHeader("🖼️", "Gallery & Wardens", owner ? "Manage gallery posters, member photos, comments, and Server 201 Warden cards." : "Add or edit community posters and moderate member gallery photos.", `
      <button class="btn primary" onclick="openSuggestPosterModal()">+ Add Poster</button>
      <button class="btn" onclick="openMemberGalleryModal()">+ Add Member Photo</button>
      ${owner ? `<button class="btn gold" onclick="openAddWardenModal()">+ Add Warden</button>` : ""}
    `, true)}
    <div class="hub-stack">
      <div class="card">
        <div class="hub-card-head"><h3>🖼️ Gallery Posters (${posters.length})</h3></div>
        ${posters.length ? posters.map(({ g, idx }) => `
          <div class="hub-row">
            <div class="hub-row-media">
              <img loading="lazy" decoding="async" src="${esc(g.img)}" alt="" class="hub-thumb">
              <div class="hub-row-info">
                <div class="hub-row-title">${esc(g.title)}</div>
                <div class="hub-row-meta">${esc(g.by || "Community")}</div>
              </div>
            </div>
            <div class="hub-row-actions">
              <button class="btn" onclick="openEditGalleryPosterModal(${idx})">✏️ Edit</button>
              ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('poster &quot;${escJs(g.title)}&quot;',()=>adminDelItem('galleryExtra',${idx}))">🗑️ Delete</button>` : ""}
            </div>
          </div>
        `).join("") : `<div class="hub-empty">No custom gallery posters yet.</div>`}
      </div>

      ${owner ? (() => {
        const curLimit = typeof getMemberPhotoLimit === "function" ? getMemberPhotoLimit() : 30;
        return `
      <div class="card" style="border-color:rgba(230,184,92,0.38);">
        <div class="hub-card-head">
          <h3>⚙️ Member Photo Limit (Owner Only)</h3>
          <span class="chip" style="color:var(--gold);">Current: ${curLimit} / account</span>
        </div>
        <p style="font-size:0.84rem;color:var(--text-dim);margin:0 0 0.75rem;">Set the maximum number of profile gallery photos each member can upload (10–500). Members do not see the cap number.</p>
        <form onsubmit="adminSaveMemberPhotoLimit(event)" style="display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;">
          <input id="hub-photo-limit-inp" class="input" type="number" name="memberPhotoLimit" min="10" max="500" step="1" required value="${curLimit}" style="width:110px;">
          <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
            ${[30, 50, 60, 100].map(n => `<button type="button" class="btn ${curLimit === n ? "gold" : ""}" style="padding:0.35rem 0.65rem;font-size:0.78rem;" onclick="const el=document.getElementById('hub-photo-limit-inp');if(el)el.value='${n}';">${n}</button>`).join("")}
          </div>
          <button type="submit" class="btn primary">💾 Save Limit</button>
        </form>
      </div>`;
      })() : ""}

      <div class="card">
        <div class="hub-card-head"><h3>📸 Member Gallery Photos (${memberPhotos.length})</h3></div>
        ${memberPhotos.length ? memberPhotos.slice(0, 60).map(m => {
          const likesCnt = Array.isArray(m.likes) ? m.likes.length : 0;
          const commsCnt = Array.isArray(m.comments) ? m.comments.length : 0;
          return `<div class="hub-row">
            <div class="hub-row-media">
              <img loading="lazy" decoding="async" src="${esc(m.img)}" alt="" class="hub-thumb">
              <div class="hub-row-info">
                <div class="hub-row-title">${esc(m.name || m.ownerUsername || "Member")} ${m.alliance ? `<span class="chip">${esc(m.alliance)}</span>` : ""}</div>
                <div class="hub-row-meta">${m.ownerUsername ? `@${esc(m.ownerUsername)} · ` : ""}❤️ ${likesCnt} · 💬 ${commsCnt}${m.description ? ` · ${esc(String(m.description).slice(0, 70))}` : ""}</div>
              </div>
            </div>
            <div class="hub-row-actions">
              <button class="btn" onclick="openMemberGalleryDetail('${escJs(m.id)}')">👁️ View</button>
              <button class="btn" onclick="openMemberGalleryModal('${escJs(m.id)}')">✏️ Edit</button>
              ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('member photo by ${escJs(m.name || m.ownerUsername || "member")}',()=>deleteMemberGalleryItem('${escJs(m.id)}'))">🗑️ Delete</button>` : ""}
            </div>
          </div>`;
        }).join("") : `<div class="hub-empty">No member gallery photos match your filter.</div>`}
      </div>

      <div class="card">
        <div class="hub-card-head"><h3>💬 Recent Photo Comments (${photoComments.length})</h3></div>
        ${photoComments.length ? photoComments.slice(0, 40).map(pc => `
          <div class="hub-row">
            <div class="hub-row-media">
              <img loading="lazy" decoding="async" src="${esc(pc.photoImg)}" alt="" class="hub-thumb">
              <div class="hub-row-info">
                <div class="hub-row-title">${pc.alliance ? `[${esc(pc.alliance)}] ` : ""}${esc(pc.author)} <span class="chip">on ${esc(pc.photoOwner)}</span></div>
                <div class="hub-row-meta">${esc(String(pc.text).slice(0, 110))}${pc.createdAt ? ` · ${esc(pc.createdAt)}` : ""}</div>
              </div>
            </div>
            <div class="hub-row-actions">
              <button class="btn" onclick="openMemberGalleryDetail('${escJs(pc.photoId)}')">👁️ View</button>
              ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('photo comment by ${escJs(pc.author)}',()=>deleteMemberPhotoComment('${escJs(pc.photoId)}','${escJs(pc.commentId)}',true))">🗑️ Delete</button>` : ""}
            </div>
          </div>
        `).join("") : `<div class="hub-empty">No photo comments yet.</div>`}
      </div>

      ${owner ? `<div class="card">
        <div class="hub-card-head">
          <h3>🛡️ Wardens &amp; Officers (${wardens.length})</h3>
          ${hiddenCount ? `<button class="btn" onclick="adminRestoreWardens()">♻️ Restore ${hiddenCount} Hidden</button>` : ""}
        </div>
        ${wardens.length ? wardens.map(w => `
          <div class="hub-row">
            <div class="hub-row-media">
              <img loading="lazy" decoding="async" src="${esc(w.img)}" alt="" class="hub-thumb">
              <div class="hub-row-info">
                <div class="hub-row-title">${esc(w.name)} <span class="chip">${esc(w.alliance)}</span></div>
                <div class="hub-row-meta">${esc(w.role || "")}${w.duties ? ` · ${esc(w.duties)}` : ""}</div>
              </div>
            </div>
            <div class="hub-row-actions">
              <button class="btn" onclick="openEditWardenModal('${escJs(w.id)}')">✏️ Edit</button>
              <button class="btn danger" onclick="confirmAdminDelete('warden &quot;${escJs(w.name)}&quot;',()=>adminRemoveWarden('${escJs(w.id)}'))">🗑️ Delete</button>
            </div>
          </div>
        `).join("") : `<div class="hub-empty">No wardens match your filter.</div>`}
      </div>` : ""}
    </div>
  `;
}

// 10. Trivia
function renderHubTrivia(owner, q) {
  const rows = (state.triviaQuestions || []).map((tq, idx) => ({ tq, idx })).filter(({ tq }) => !q || `${tq.q} ${(tq.opts || []).join(" ")}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("🧠", "Trivia Questions", "Manage Server 201 Trivia questions in the Arcade.", `<button class="btn primary" onclick="openSuggestTriviaModal()">+ Add Question</button>`, true)}
    <div class="card">
      ${rows.length ? rows.map(({ tq, idx }) => `
        <div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title">${esc(tq.q)}</div>
            <div class="hub-row-meta">Correct: <strong>${esc((tq.opts || [])[tq.ans] || "Option " + (Number(tq.ans || 0) + 1))}</strong></div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditTriviaModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('trivia question #${idx + 1}',()=>adminDelItem('triviaQuestions',${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="hub-empty">No trivia questions match your filter.</div>`}
    </div>
  `;
}

// 11. Courtroom
function renderHubCourt(owner, q) {
  const rows = (state.courtCases || []).map((c, idx) => ({ c, idx })).filter(({ c }) => !q || `${c.title}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("⚖️", "Courtroom Cases", "Manage humorous Server 201 Courtroom cases.", `<button class="btn primary" onclick="openSubmitCourtModal()">+ Add Case</button>`, true)}
    <div class="card">
      ${rows.length ? rows.map(({ c, idx }) => `
        <div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title">${esc(c.title)}</div>
            <div class="hub-row-meta">Guilty: ${Number(c.guilty || 0)} · Innocent: ${Number(c.innocent || 0)}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditCourtModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('this courtroom case',()=>adminDelItem('courtCases',${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="hub-empty">No courtroom cases match your filter.</div>`}
    </div>
  `;
}

// 12. VIP Roster
function renderHubRoster(owner, q) {
  const rows = (state.roster || []).map((r, idx) => ({ r, idx })).filter(({ r }) => !q || `${r.name} ${r.alliance} ${r.playerId} ${r.t11}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("👑", "VIP Roster", "Add, edit, export, or import Server 201 combat roster profiles.", `
      <label class="btn" style="cursor:pointer;">📥 Import CSV<input type="file" accept=".csv,.txt" style="display:none;" onchange="importRosterCSV(event)"></label>
      <button class="btn" onclick="exportRosterCSV()">📤 Export CSV</button>
      <button class="btn" onclick="downloadRosterTemplateCSV()">📄 Template</button>
      <button class="btn primary" onclick="openAddRosterModal()">+ Add Player</button>
    `, true)}
    <div class="card">
      ${rows.length ? rows.map(({ r, idx }) => `
        <div class="hub-row">
          <div class="hub-row-info">
            <div class="hub-row-title">${esc(r.name)} <span class="chip">${esc(r.alliance || "201")}</span></div>
            <div class="hub-row-meta">ID: ${esc(r.playerId || "—")} · ${esc(r.t11 || "Standard")}</div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditRosterModal(${idx})">✏️ Edit</button>
            ${owner ? `<button class="btn danger" onclick="confirmAdminDelete('player &quot;${escJs(r.name)}&quot;',()=>adminDelItem('roster',${idx}))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="hub-empty">No roster players match your filter.</div>`}
    </div>
  `;
}

// 13. Alliances (Owner Only)
function renderHubAlliances(q) {
  const customCodes = new Set((state.customAlliances || []).map(a => a.code));
  const list = getAlliances().filter(a => !q || `${a.code} ${a.name} ${a.lead}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("⚔️", "Alliances", "Owner only — add, edit, or remove Server 201 alliance cards and images.", `<button class="btn primary" onclick="openAddAllianceModal()">+ Add Alliance</button>`, true)}
    <div class="card">
      ${list.map(a => `
        <div class="hub-row">
          <div class="hub-row-media">
            <img loading="lazy" decoding="async" src="${esc(a.img)}" alt="" class="hub-thumb">
            <div class="hub-row-info">
              <div class="hub-row-title"><span class="chip">${esc(a.code)}</span> ${esc(a.name)}</div>
              <div class="hub-row-meta">Lead: ${esc(a.lead || "TBA")} · Cage: ${esc(a.cage || "TBA")}</div>
            </div>
          </div>
          <div class="hub-row-actions">
            <button class="btn" onclick="openEditAllianceModal('${escJs(a.code)}')">✏️ Edit</button>
            ${customCodes.has(a.code) ? `<button class="btn danger" onclick="confirmAdminDelete('alliance ${escJs(a.code)}',()=>adminDeleteAlliance('${escJs(a.code)}'))">🗑️ Delete</button>` : ""}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

// 14. Site & Banner (Owner Only)
function renderHubSiteAndBanner() {
  const sc = state.siteConfig || {};
  const ann = state.announcement || { active: false, text: "" };
  const maint = Boolean(state.maintenance && state.maintenance.active);
  return `
    ${renderHubSectionHeader("⚙️", "Site & Banner", "Owner only — site branding, Breaking Announcement Banner, game visuals, and live sync.")}
    <div class="hub-stack">
      <div class="card">
        <div class="hub-card-head"><h3>📢 Breaking Announcement Banner</h3></div>
        <form onsubmit="adminSaveAnnouncement(event)">
          <label class="hub-check-row">
            <input type="checkbox" name="active" ${ann.active ? "checked" : ""}>
            <span>Show live announcement banner at the top of the site</span>
          </label>
          <label class="field-label">Banner Message</label>
          <input class="input" name="text" value="${esc(ann.text || "")}" placeholder="e.g. SvS Prep starts at 18:00 ST — shield up!">
          <div style="display:flex;justify-content:flex-end;margin-top:0.75rem;">
            <button type="submit" class="btn primary">💾 Save Banner</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="hub-card-head"><h3>🏷️ Site Branding</h3></div>
        <form onsubmit="adminSaveSiteConfig(event)">
          <div class="grid-2" style="gap:0.65rem;">
            <div>
              <label class="field-label">Site Name</label>
              <input class="input" name="siteName" value="${esc(sc.siteName || "Cellblock 201")}" required>
            </div>
            <div>
              <label class="field-label">Site Tagline</label>
              <input class="input" name="siteTag" value="${esc(sc.siteTag || "Server 201 · Original Community Hub")}">
            </div>
          </div>
          <label class="field-label">Hero Kicker</label>
          <input class="input" name="heroKicker" value="${esc(sc.heroKicker || "")}">
          <label class="field-label">Hero Headline (English)</label>
          <input class="input" name="heroTitleEn" value="${esc(sc.heroTitleEn || "Welcome to Cellblock 201")}">
          <label class="field-label">Hero Description (English)</label>
          <textarea class="textarea" name="heroDescEn" style="min-height:68px;">${esc(sc.heroDescEn || "")}</textarea>
          <div class="grid-2" style="gap:0.65rem;margin-top:0.45rem;">
            <div>
              <label class="field-label">Recent Posts on Home (Default Count)</label>
              <input class="input" type="number" name="recentPostsHomeLimit" min="2" max="16" value="${Number(sc.recentPostsHomeLimit) || 6}">
            </div>
            <div style="display:flex;align-items:flex-end;padding-bottom:0.35rem;">
              <label class="hub-check-row" style="margin:0;">
                <input type="checkbox" name="recentPostsEnabled" ${sc.recentPostsEnabled !== false ? "checked" : ""}>
                <span>Show Recent Posts on Home by default</span>
              </label>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:0.75rem;">
            <button type="submit" class="btn primary">💾 Save Branding</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="hub-card-head">
          <h3>❓ Custom Help &amp; FAQ Guides (${Array.isArray(sc.customHelpItems) ? sc.customHelpItems.length : 0})</h3>
          <button class="btn primary" onclick="openCustomHelpEditorModal()">+ Add Help Guide</button>
        </div>
        <p style="font-size:0.83rem;color:var(--text-dim);margin:0 0 0.7rem;">Custom guides added here appear automatically on the Help Center page (#/help) and inside Quick Search.</p>
        ${Array.isArray(sc.customHelpItems) && sc.customHelpItems.length ? sc.customHelpItems.map((h, idx) => `
          <div class="hub-row">
            <div class="hub-row-info">
              <div class="hub-row-title">${esc(h.icon || "📘")} ${esc(h.title)} <span class="chip">${esc(h.category || "Server Guide")}</span> ${h.device && h.device !== "all" ? `<span class="chip">${h.device === "mobile" ? "📱 Phone" : "🖥️ Desktop"}</span>` : ""}</div>
              <div class="hub-row-meta">${esc(String(h.body || "").slice(0, 110))}</div>
            </div>
            <div class="hub-row-actions">
              <button class="btn" onclick="openCustomHelpEditorModal(${idx})">✏️ Edit</button>
              <button class="btn danger" onclick="confirmAdminDelete('help guide &quot;${escJs(h.title)}&quot;',()=>adminDeleteCustomHelp(${idx}))">🗑️ Delete</button>
            </div>
          </div>
        `).join("") : `<div class="hub-empty">No custom Help / FAQ guides yet. Click &ldquo;+ Add Help Guide&rdquo; to publish one.</div>`}
      </div>

      <div class="card">
        <div class="hub-card-head"><h3>🎨 Visuals &amp; Site Controls</h3></div>
        <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
          <button class="btn" onclick="openEmojiEditor()">🎨 Edit Game Emojis &amp; Sprites</button>
          <button class="btn ${maint ? "danger" : ""}" onclick="toggleMaintenanceMode()">${maint ? "🟢 Turn Off Maintenance Mode" : "🚧 Turn On Maintenance Mode"}</button>
          <button class="btn" onclick="forceSyncLiveD1()">☁️ Force Sync to D1</button>
        </div>
      </div>
    </div>
  `;
}

// 15. Accounts (Owner Only)
function renderHubAccounts(q) {
  const list = (state.admins || []).map((a, idx) => ({ a, idx })).filter(({ a }) => !q || `${a.username} ${a.label} ${a.roleTier}`.toLowerCase().includes(q));
  return `
    ${renderHubSectionHeader("👥", "Accounts", "Owner only — add friends as Admin or Member, change roles, reset passwords, or remove accounts.", "", true)}
    <div class="hub-stack">
      <div class="card">
        <div class="hub-card-head"><h3>➕ Create Account</h3></div>
        <form onsubmit="adminCreateAccount(event)">
          <div class="grid-2" style="gap:0.6rem;">
            <div>
              <label class="field-label">Username *</label>
              <input class="input" name="username" required pattern="[A-Za-z0-9_.-]{3,32}" placeholder="e.g. alex201">
            </div>
            <div>
              <label class="field-label">Display Name *</label>
              <input class="input" name="label" required placeholder="e.g. Alex [HAV]">
            </div>
            <div>
              <label class="field-label">Password *</label>
              <input class="input" type="password" name="pass" required minlength="8" placeholder="Min 8 characters">
            </div>
            <div>
              <label class="field-label">Role</label>
              <select class="select" name="roleTier">
                <option value="admin">🛡️ Admin (Inbox + Add/Edit)</option>
                <option value="member">👤 Member (VIP Lounge)</option>
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:0.75rem;">
            <button type="submit" class="btn primary">+ Create Account</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="hub-card-head"><h3>📋 Existing Accounts (${list.length})</h3></div>
        ${(() => {
          const wardensList = typeof getWardens === "function" ? getWardens() : [];
          return list.map(({ a, idx }) => {
            const tier = getAdminTier(a);
            const isOwn = tier === "owner";
            const susp = Boolean(a.isSuspended || a.suspended);
            const uKey = String(a.username || "").toLowerCase();
            const aRank = (state.accountRanks && state.accountRanks[uKey]) || "";
            const linkedWardenId = (state.accountWardens && state.accountWardens[uKey]) || "";
            const linkedWarden = wardensList.find(w => w && String(w.id || "").toLowerCase() === String(linkedWardenId).toLowerCase()) || null;
            const prof = (state.accountProfiles && state.accountProfiles[uKey]) || null;
            const profParts = [`@${esc(a.username)}`];
            if (prof) {
              if (prof.alliance) profParts.push(`⚔️ ${esc(prof.alliance)}`);
              if (prof.serverNo) profParts.push(`🌐 Server #${esc(prof.serverNo)}`);
              if (prof.gameId) profParts.push(`🪪 ID: ${esc(prof.gameId)}`);
              if (prof.joinedAt) profParts.push(`📅 ${esc(String(prof.joinedAt).slice(0, 10))}`);
            }
            const wardenSelectHtml = `
              <select class="select hub-role-sel" aria-label="Link Warden Card for ${esc(a.username)}" onchange="adminLinkAccountWarden('${escJs(uKey)}',this.value)">
                <option value="" ${!linkedWardenId ? "selected" : ""}>Warden: None</option>
                ${wardensList.map(w => `<option value="${esc(w.id)}" ${String(linkedWardenId).toLowerCase() === String(w.id).toLowerCase() ? "selected" : ""}>👑 ${esc(w.name)} (${esc(w.alliance)})</option>`).join("")}
              </select>`;
            return `<div class="hub-row">
              <div class="hub-row-info">
                <div class="hub-row-title">
                  ${isOwn ? "👑" : (tier === "admin" ? "🛡️" : "👤")} ${esc(a.label || a.username)}
                  <span class="chip">${isOwn ? "Owner" : (tier === "admin" ? "Admin" : "Member")}</span>
                  ${aRank ? `<span class="chip gold">${aRank === "R5" ? "👑 R5" : "⚔️ R4"}</span>` : ""}
                  ${linkedWarden ? `<span class="chip gold">🔗 ${esc(linkedWarden.name)}</span>` : ""}
                  ${susp ? `<span class="chip" style="color:var(--rose);border-color:var(--rose);">Suspended</span>` : ""}
                </div>
                <div class="hub-row-meta">${profParts.join(" · ")}</div>
              </div>
              <div class="hub-row-actions">
                ${wardenSelectHtml}
                <button class="btn" onclick="openOwnerEditProfileModal('${escJs(uKey)}','${escJs(a.label || a.username)}')">✏️ Profile</button>
                ${!isOwn ? `
                  <select class="select hub-role-sel" aria-label="Role for ${esc(a.username)}" onchange="adminChangeRole(${idx},this.value)">
                    <option value="admin" ${tier === "admin" ? "selected" : ""}>Admin</option>
                    <option value="member" ${tier === "member" ? "selected" : ""}>Member</option>
                  </select>
                  <select class="select hub-role-sel" aria-label="Alliance Rank for ${esc(a.username)}" onchange="adminChangeAllianceRank('${escJs(uKey)}',this.value)">
                    <option value="" ${!aRank ? "selected" : ""}>Rank: Member</option>
                    <option value="R4" ${aRank === "R4" ? "selected" : ""}>⚔️ R4</option>
                    <option value="R5" ${aRank === "R5" ? "selected" : ""}>👑 R5</option>
                  </select>
                  <button class="btn" onclick="openResetAdminPassModal(${idx})">🔑 Reset</button>
                  <button class="btn" onclick="adminToggleSuspend(${idx})">${susp ? "▶ Unsuspend" : "⏸ Suspend"}</button>
                  <button class="btn danger" onclick="confirmAdminDelete('account @${escJs(a.username)}',()=>adminRemoveAccount(${idx}))">🗑️ Delete</button>
                ` : `<span class="chip" style="color:var(--gold);border-color:var(--gold);">Protected Owner</span>`}
              </div>
            </div>`;
          }).join("");
        })()}
      </div>
    </div>
  `;
}

// 16. Backup & Reset (Owner Only)
function renderHubBackup() {
  return `
    ${renderHubSectionHeader("💾", "Backup & Reset", "Owner only — export or restore a full JSON backup, or reset arcade counters.")}
    <div class="hub-stack">
      <div class="card">
        <div class="hub-card-head"><h3>📦 Full JSON Backup</h3></div>
        <p style="font-size:0.84rem;color:var(--text-muted);margin:0 0 0.8rem;">Download a clean JSON copy of all site content, or restore from a previous backup file.</p>
        <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
          <button class="btn primary" onclick="exportAllSiteData()">⬇️ Export JSON Backup</button>
          <label class="btn" style="cursor:pointer;">⬆️ Import JSON Backup<input type="file" accept=".json" style="display:none;" onchange="importAllSiteData(event)"></label>
        </div>
      </div>

      <div class="card">
        <div class="hub-card-head">
          <h3>📜 Recent Activity &amp; Audit Log</h3>
          <button type="button" class="btn" onclick="loadHubAuditLogs(true)">${ui.auditLogsLoading ? "⏳ Loading..." : "🔄 Load Latest"}</button>
        </div>
        ${(() => {
          const logs = Array.isArray(ui.serverAuditLogs) && ui.serverAuditLogs.length ? ui.serverAuditLogs : (Array.isArray(state.auditLog) ? state.auditLog : []);
          if (!logs.length) return `<div class="hub-empty">Click "Load Latest" to inspect server activity, staff edits, and member sign-ups.</div>`;
          return `<div style="max-height:360px;overflow:auto;display:flex;flex-direction:column;gap:0.45rem;">${logs.slice(0, 40).map(l => {
            const actor = l.actorLabel || l.actorUsername || l.by || "System";
            const act = l.action || l.msg || "Action";
            const detail = l.summary || l.detail || l.targetItem || "";
            const when = l.at || l.date || l.time || "";
            return `<div class="hub-row" style="padding:0.5rem 0.65rem;">
              <div class="hub-row-info">
                <div class="hub-row-title" style="font-size:0.84rem;">${esc(act)} ${l.category ? `<span class="chip" style="font-size:0.68rem;">${esc(l.category)}</span>` : ""}</div>
                <div class="hub-row-meta">By <strong>${esc(actor)}</strong>${when ? ` · ${esc(when)}` : ""}${detail ? ` · ${esc(String(detail).slice(0, 110))}` : ""}</div>
              </div>
            </div>`;
          }).join("")}</div>`;
        })()}
      </div>

      <div class="card">
        <div class="hub-card-head"><h3>🎮 Arcade Counter Reset</h3></div>
        <p style="font-size:0.84rem;color:var(--text-muted);margin:0 0 0.8rem;">Reset the live Ducky chomp counter, BOD whip counter, and Rally best score back to 0.</p>
        <button class="btn danger" onclick="confirmAdminDelete('all arcade counters (reset to 0)',()=>adminResetArcadeScores())">↺ Reset Arcade Counters</button>
      </div>
    </div>
  `;
}

async function loadHubAuditLogs(showToast) {
  if (!isOwner()) return;
  ui.auditLogsLoading = true;
  render();
  try {
    const res = typeof apiGetAuditLogs === "function" ? await apiGetAuditLogs(40) : null;
    if (res && res.ok && Array.isArray(res.logs)) {
      ui.serverAuditLogs = res.logs;
      if (showToast) toast(`📜 Loaded ${res.logs.length} recent activity logs.`);
    } else if (showToast) {
      toast("Showing local activity log.");
    }
  } catch (e) {
    if (showToast) toast("Could not load server audit log.");
  } finally {
    ui.auditLogsLoading = false;
    render();
  }
}

// --- Board Post Add Modal (Used from Hub Board section) ---
function openAddBoardPostModal() {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  openModal(`
    <h3>💬 Add Board Post</h3>
    <form onsubmit="adminAddBoardPost(event)">
      <label class="field-label">Channel</label>
      <select class="select" name="channel">
        <option value="announcements">#announcements</option>
        <option value="rules">#rules</option>
        <option value="strategies">#strategies</option>
        <option value="global-chat">#global-chat</option>
      </select>
      <label class="field-label">Message *</label>
      <textarea class="textarea" name="text" required placeholder="Write your message..."></textarea>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">Publish Post</button>
      </div>
    </form>
  `);
}
function adminAddBoardPost(e) {
  e.preventDefault();
  if (!isSamAdmin()) return;
  const fd = new FormData(e.target);
  const channel = String(fd.get("channel") || "announcements").trim();
  const text = String(fd.get("text") || "").trim();
  if (!text) { toast("Message is required."); return; }
  const adm = getActiveAdmin();
  const rawStaffName = (adm && adm.label) || (state.vipUser && state.vipUser.name) || "Member";
  const staffUname = (adm && adm.username) || (state.vipUser && state.vipUser.username) || "";
  const formattedAuthor = typeof formatCommentAuthorTag === "function"
    ? formatCommentAuthorTag(rawStaffName, "", staffUname)
    : rawStaffName;
  state.boardPosts = state.boardPosts || [];
  state.boardPosts.unshift({
    id: "bp-" + Date.now(),
    channel,
    author: formattedAuthor,
    date: formatShortDate(),
    text
  });
  saveState();
  if (typeof syncKV === "function") syncKV("boardPosts");
  closeModal();
  toast("💬 Board post published!");
  render();
}

// --- Core Admin / Owner Handlers ---
function adminSaveSiteConfig(e) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const rawLim = Math.round(Number(fd.get("recentPostsHomeLimit")));
  const recentPostsHomeLimit = Number.isFinite(rawLim) ? Math.min(16, Math.max(2, rawLim)) : 6;
  state.siteConfig = Object.assign({}, state.siteConfig || {}, {
    siteName: String(fd.get("siteName") || "Cellblock 201").trim(),
    siteTag: String(fd.get("siteTag") || "Server 201 · Original Community Hub").trim(),
    heroKicker: String(fd.get("heroKicker") || "").trim(),
    heroTitleEn: String(fd.get("heroTitleEn") || "Welcome to Cellblock 201").trim(),
    heroDescEn: String(fd.get("heroDescEn") || "").trim(),
    recentPostsHomeLimit,
    recentPostsEnabled: fd.get("recentPostsEnabled") === "on",
    omarChannel: typeof LOCKED_OMAR_CHANNEL_URL !== "undefined" ? LOCKED_OMAR_CHANNEL_URL : ((state.siteConfig && state.siteConfig.omarChannel) || "")
  });
  saveState();
  if (typeof syncKV === "function") syncKV("siteConfig");
  toast("💾 Site branding & feed defaults saved!");
  render();
}

function adminDeleteNewsComment(articleId, commentIdx) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  if (!state.newsNotes || !Array.isArray(state.newsNotes[articleId])) return;
  state.newsNotes[articleId].splice(commentIdx, 1);
  saveState();
  if (typeof syncKV === "function") syncKV("newsNotes");
  toast("🗑️ News comment removed.");
  render();
}

function openCustomHelpEditorModal(editIdx) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const list = (state.siteConfig && Array.isArray(state.siteConfig.customHelpItems)) ? state.siteConfig.customHelpItems : [];
  const item = (typeof editIdx === "number" && list[editIdx]) ? list[editIdx] : null;
  openModal(`
    ${uiModalHeader(item ? "✏️ Edit Help / FAQ Guide" : "➕ Add Help / FAQ Guide")}
    <form onsubmit="adminSaveCustomHelp(event,${item ? editIdx : -1})">
      <div class="grid-2" style="gap:0.6rem;">
        <div>
          <label class="field-label">Title *</label>
          <input class="input" name="title" required maxlength="90" value="${esc(item ? item.title : "")}" placeholder="e.g. SvS Shield Rules">
        </div>
        <div>
          <label class="field-label">Category</label>
          <input class="input" name="category" maxlength="40" value="${esc(item ? (item.category || "Server Guide") : "Server Guide")}" placeholder="e.g. Events, Alliance, Rules">
        </div>
      </div>
      <div class="grid-2" style="gap:0.6rem;">
        <div>
          <label class="field-label">Icon (Emoji)</label>
          <input class="input" name="icon" maxlength="8" value="${esc(item ? (item.icon || "📘") : "📘")}">
        </div>
        <div>
          <label class="field-label">Show On</label>
          <select class="select" name="device">
            <option value="all" ${!item || item.device === "all" ? "selected" : ""}>📱🖥️ Both Phone &amp; Desktop</option>
            <option value="mobile" ${item && item.device === "mobile" ? "selected" : ""}>📱 Phone Only</option>
            <option value="desktop" ${item && item.device === "desktop" ? "selected" : ""}>🖥️ Desktop Only</option>
          </select>
        </div>
      </div>
      <label class="field-label">Guide Content / Answer *</label>
      <textarea class="textarea" name="body" required maxlength="800" style="min-height:110px;" placeholder="Write clear steps or FAQ answer...">${esc(item ? (item.body || "") : "")}</textarea>
      <label class="field-label">Search Keywords (optional)</label>
      <input class="input" name="tags" maxlength="140" value="${esc(item ? (item.tags || "") : "")}" placeholder="e.g. shield svs bubble rules">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Guide</button>
      </div>
    </form>
  `);
}

function adminSaveCustomHelp(e, editIdx) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim().slice(0, 90);
  const body = String(fd.get("body") || "").trim().slice(0, 800);
  if (!title || !body) { toast("Title and content are required."); return; }
  const entry = {
    id: "ch-" + Date.now(),
    title,
    category: String(fd.get("category") || "Server Guide").trim().slice(0, 40) || "Server Guide",
    icon: String(fd.get("icon") || "📘").trim().slice(0, 8) || "📘",
    device: ["all", "mobile", "desktop"].includes(String(fd.get("device"))) ? String(fd.get("device")) : "all",
    body,
    tags: String(fd.get("tags") || "").trim().slice(0, 140),
    updatedAt: new Date().toISOString().slice(0, 10)
  };
  const sc = Object.assign({}, state.siteConfig || {});
  const list = Array.isArray(sc.customHelpItems) ? sc.customHelpItems.slice() : [];
  if (typeof editIdx === "number" && editIdx >= 0 && list[editIdx]) {
    entry.id = list[editIdx].id || entry.id;
    list[editIdx] = entry;
  } else {
    list.unshift(entry);
  }
  sc.customHelpItems = list.slice(0, 40);
  state.siteConfig = sc;
  saveState();
  if (typeof syncKV === "function") syncKV("siteConfig");
  closeModal();
  toast("✅ Help guide saved!");
  render();
}

function adminDeleteCustomHelp(idx) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const sc = Object.assign({}, state.siteConfig || {});
  const list = Array.isArray(sc.customHelpItems) ? sc.customHelpItems.slice() : [];
  list.splice(idx, 1);
  sc.customHelpItems = list;
  state.siteConfig = sc;
  saveState();
  if (typeof syncKV === "function") syncKV("siteConfig");
  toast("🗑️ Help guide removed.");
  render();
}

function openOwnerEditProfileModal(username, fallbackLabel) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const uKey = String(username || "").trim().toLowerCase();
  if (!uKey) return;
  const prof = (state.accountProfiles && state.accountProfiles[uKey]) || {};
  const displayName = prof.displayName || fallbackLabel || uKey;
  const curAl = prof.alliance || "HAV";
  const alliances = ["HAV", "SoA", "ROF", "NBD", "201"];
  if (curAl && !alliances.includes(curAl)) alliances.unshift(curAl);
  openModal(`
    ${uiModalHeader(`✏️ Edit Member Profile (@${esc(uKey)})`)}
    <p style="font-size:0.82rem;color:var(--text-dim);margin:0 0 0.7rem;">Owner override — update display name, alliance, bio, or fix a locked Game ID typo.</p>
    <form onsubmit="ownerSaveMemberProfile(event,'${escJs(uKey)}')">
      <div class="grid-2" style="gap:0.6rem;">
        <div>
          <label class="field-label">Display Name *</label>
          <input class="input" name="displayName" required maxlength="60" value="${esc(displayName)}">
        </div>
        <div>
          <label class="field-label">Alliance</label>
          <select class="select" name="alliance">
            ${alliances.map(al => `<option value="${esc(al)}" ${curAl === al ? "selected" : ""}>${esc(al)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="grid-2" style="gap:0.6rem;">
        <div>
          <label class="field-label">Game ID (Owner Can Fix)</label>
          <input class="input" name="gameId" maxlength="40" value="${esc(prof.gameId || "")}" placeholder="e.g. 201948512">
        </div>
        <div>
          <label class="field-label">Server #</label>
          <input class="input" name="serverNo" maxlength="24" value="${esc(prof.serverNo || prof.server || "201")}">
        </div>
      </div>
      <label class="field-label">Bio</label>
      <textarea class="textarea" name="bio" maxlength="240" style="min-height:76px;" placeholder="Member bio...">${esc(prof.bio || "")}</textarea>
      ${prof.avatar ? `<label class="hub-check-row" style="margin-top:0.55rem;"><input type="checkbox" name="clearAvatar"><span>Remove current custom profile photo (cleans up R2 storage)</span></label>` : ""}
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Member Profile</button>
      </div>
    </form>
  `);
}

async function ownerSaveMemberProfile(e, uKey) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const payload = {
    username: uKey,
    displayName: String(fd.get("displayName") || "").trim(),
    alliance: String(fd.get("alliance") || "").trim(),
    gameId: String(fd.get("gameId") || "").trim(),
    serverNo: String(fd.get("serverNo") || "").trim(),
    bio: String(fd.get("bio") || "").trim(),
    clearAvatar: fd.get("clearAvatar") === "on"
  };
  if (typeof _apiLive !== "undefined" && _apiLive && typeof apiOwnerUpdateMemberProfile === "function") {
    const res = await apiOwnerUpdateMemberProfile(payload);
    if (!res || !res.ok) { toast("⚠️ " + ((res && res.error) || "Could not save profile.")); return; }
    if (res.accountProfiles) state.accountProfiles = res.accountProfiles;
    if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
  } else {
    state.accountProfiles = state.accountProfiles || {};
    const cur = Object.assign({}, state.accountProfiles[uKey] || {});
    cur.displayName = payload.displayName;
    cur.alliance = payload.alliance;
    cur.gameId = payload.gameId;
    cur.serverNo = payload.serverNo;
    cur.server = payload.serverNo;
    cur.bio = payload.bio;
    if (payload.clearAvatar) cur.avatar = "";
    state.accountProfiles[uKey] = cur;
  }
  const acc = (state.admins || []).find(a => a && String(a.username || "").toLowerCase() === uKey);
  if (acc && getAdminTier(acc) !== "owner" && payload.displayName) acc.label = payload.displayName;
  saveState();
  closeModal();
  toast(`✅ Updated profile for @${uKey}!`);
  render();
}

function adminSaveMemberPhotoLimit(e) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const parsed = Math.round(Number(fd.get("memberPhotoLimit")));
  if (!Number.isFinite(parsed) || parsed < 10 || parsed > 500) {
    toast("⚠️ Photo limit must be between 10 and 500.");
    return;
  }
  state.siteConfig = Object.assign({}, state.siteConfig || {}, { memberPhotoLimit: parsed });
  saveState();
  if (typeof syncKV === "function") syncKV("siteConfig");
  toast(`✅ Member photo limit set to ${parsed} photos per account!`);
  render();
}

function adminSaveAlliance(e, code) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  state.allianceEdits = state.allianceEdits || {};
  state.allianceEdits[code] = {
    name: String(fd.get("name") || "").trim(),
    lead: String(fd.get("lead") || "").trim(),
    cage: String(fd.get("cage") || "").trim(),
    turmoil: String(fd.get("turmoil") || "").trim(),
    crystal: String(fd.get("crystal") || "").trim(),
    sandsea: String(fd.get("sandsea") || "").trim(),
    blurb: String(fd.get("blurb") || "").trim()
  };
  saveState();
  if (typeof syncKV === "function") syncKV("allianceEdits");
  closeModal();
  toast(`💾 Saved alliance ${code}!`);
  render();
}

function adminSaveWarden(e, id) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  state.wardenEdits = state.wardenEdits || {};
  state.wardenEdits[id] = {
    name: String(fd.get("name") || "").trim(),
    role: String(fd.get("role") || "").trim(),
    duties: String(fd.get("duties") || "").trim(),
    notes: String(fd.get("notes") || "").trim()
  };
  saveState();
  if (typeof syncKV === "function") syncKV("wardenEdits");
  closeModal();
  toast("💾 Warden saved!");
  render();
}

function toggleMaintenanceMode() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const cur = (state.maintenance && typeof state.maintenance === "object") ? state.maintenance : { active: false, message: "Server 201 Council is updating schedules and intel — back in a few minutes!" };
  state.maintenance = { active: !cur.active, message: cur.message || "Server 201 Council is updating schedules and intel — back in a few minutes!" };
  saveState();
  if (typeof syncKV === "function") syncKV("maintenance");
  toast(state.maintenance.active ? "🚧 Maintenance Mode ON" : "🟢 Maintenance Mode OFF");
  render();
}

function buildBackupKvPatch(src) {
  const keys = Array.isArray(BACKUP_SITE_KEYS) ? BACKUP_SITE_KEYS : [];
  const kv = {};
  keys.forEach(k => { if (src && src[k] !== undefined) kv[k] = src[k]; });
  return kv;
}

async function forceSyncLiveD1() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && typeof apiRestoreBatch === "function") {
    toast("☁️ Syncing to D1...");
    const r = await apiRestoreBatch(buildBackupKvPatch(state), "sync", "Force Sync to D1");
    if (r && r.ok) {
      if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
      toast("✅ Full state synced to D1!");
    } else {
      toast(`⚠️ ${(r && r.error) || "D1 sync failed — check connection."}`);
    }
  } else {
    toast("Offline mode — saved locally.");
  }
}

async function adminCreateAccount(e) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const username = String(fd.get("username") || "").trim();
  const label = String(fd.get("label") || "").trim();
  const pass = String(fd.get("pass") || "");
  const roleTier = fd.get("roleTier") === "admin" ? "admin" : "member";
  const rank = roleTier === "admin" ? 50 : 10;
  if (!username || !label || pass.length < 8) {
    toast("Username, display name, and an 8+ char password are required.");
    return;
  }
  if ((state.admins || []).some(a => a.username.toLowerCase() === username.toLowerCase())) {
    toast(`Username @${username} already exists.`);
    return;
  }
  if (typeof _apiLive === "undefined" || !_apiLive || typeof hasAuthSession !== "function" || !hasAuthSession()) {
    toast("⚠️ Account creation requires a live server connection.");
    return;
  }
  const r = await apiCall("admin/admins", {
    method: "POST",
    body: JSON.stringify({ username, label, pass, roleTier })
  });
  if (!r.ok) { toast(`⛔ ${r.error || "Could not create account."}`); return; }
  if (typeof syncAdminsFromCloud === "function") await syncAdminsFromCloud();
  toast(`✅ Created ${roleTier} account @${username}!`);
  render();
}

async function adminChangeRole(idx, tier) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const target = (state.admins || [])[idx];
  if (!target || getAdminTier(target) === "owner") return;
  const nextTier = tier === "admin" ? "admin" : "member";
  const nextRank = nextTier === "admin" ? 50 : 10;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const r = await apiCall(`admin/admins/${encodeURIComponent(target.username)}`, {
      method: "PATCH",
      body: JSON.stringify({ roleTier: nextTier })
    });
    if (!r.ok) { toast(`⛔ ${r.error || "Could not update role."}`); render(); return; }
    if (typeof syncAdminsFromCloud === "function") await syncAdminsFromCloud();
    toast(`Updated @${target.username} to ${nextTier}.`);
    render();
    return;
  }
  target.roleTier = nextTier;
  target.rank = nextRank;
  saveState();
  toast(`Updated @${target.username} to ${nextTier}.`);
  render();
}

async function adminChangeAllianceRank(usernameKey, nextRank) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const uKey = String(usernameKey || "").trim().toLowerCase();
  if (!uKey) return;
  const rk = (nextRank === "R4" || nextRank === "R5") ? nextRank : "";
  const prev = Object.assign({}, state.accountRanks || {});
  const next = Object.assign({}, prev);
  if (rk) next[uKey] = rk;
  else delete next[uKey];
  state.accountRanks = next;
  saveState();
  if (typeof syncKV === "function") {
    const ok = await syncKV("accountRanks");
    if (!ok) {
      state.accountRanks = prev;
      saveState();
      render();
      return;
    }
  }
  toast(rk ? `✅ Assigned ${rk === "R5" ? "👑 R5" : "⚔️ R4"} to @${uKey}!` : `Updated @${uKey} rank to Member.`);
  render();
}

async function adminLinkAccountWarden(usernameKey, wardenId) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const uKey = String(usernameKey || "").trim().toLowerCase();
  if (!uKey) return;
  const wid = String(wardenId || "").trim();
  const prev = Object.assign({}, state.accountWardens || {});
  const next = Object.assign({}, prev);
  if (wid) {
    for (const [k, v] of Object.entries(next)) {
      if (String(v || "").toLowerCase() === wid.toLowerCase()) delete next[k];
    }
    next[uKey] = wid;
  } else {
    delete next[uKey];
  }
  state.accountWardens = next;
  saveState();
  if (typeof syncKV === "function") {
    const ok = await syncKV("accountWardens");
    if (!ok) {
      state.accountWardens = prev;
      saveState();
      render();
      return;
    }
  }
  const wObj = (typeof getWardens === "function" ? getWardens() : []).find(w => w && String(w.id || "").toLowerCase() === wid.toLowerCase());
  toast(wObj ? `🔗 Linked @${uKey} to ${wObj.name}!` : `Unlinked @${uKey} from Warden card.`);
  render();
}

function openResetAdminPassModal(idx) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const target = (state.admins || [])[idx];
  if (!target || getAdminTier(target) === "owner") return;
  openModal(`
    <h3>🔑 Reset Password — @${esc(target.username)}</h3>
    <form onsubmit="adminResetAdminPass(event,${idx})">
      <label class="field-label">New Password (min 8 chars) *</label>
      <input class="input" type="password" name="newPass" required minlength="8" placeholder="Enter new password">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">🔑 Update Password</button>
      </div>
    </form>
  `);
}

async function adminResetAdminPass(e, idx) {
  e.preventDefault();
  if (!isOwner()) return;
  const target = (state.admins || [])[idx];
  if (!target || getAdminTier(target) === "owner") return;
  const newPass = String(new FormData(e.target).get("newPass") || "");
  if (newPass.length < 8) { toast("Password must be at least 8 characters."); return; }
  if (typeof _apiLive === "undefined" || !_apiLive || typeof hasAuthSession !== "function" || !hasAuthSession()) {
    toast("⚠️ Password resets require a live server connection.");
    return;
  }
  const r = await apiCall(`admin/admins/${encodeURIComponent(target.username)}`, {
    method: "PATCH",
    body: JSON.stringify({ newPass })
  });
  if (!r.ok) { toast(`⛔ ${r.error || "Password reset failed."}`); return; }
  closeModal();
  toast(`🔑 Password updated for @${target.username}.`);
}

async function adminToggleSuspend(idx) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const target = (state.admins || [])[idx];
  if (!target || getAdminTier(target) === "owner") return;
  const next = !(target.isSuspended || target.suspended);
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && typeof apiSetAdminSuspended === "function") {
    const r = await apiSetAdminSuspended(target.username, next);
    if (!r || !r.ok) { toast(`⛔ ${(r && r.error) || "Failed to update account."}`); return; }
    if (typeof syncAdminsFromCloud === "function") await syncAdminsFromCloud();
    toast(next ? `⏸ Suspended @${target.username}.` : `▶ Unsuspended @${target.username}.`);
    render();
    return;
  }
  target.isSuspended = next;
  target.suspended = next;
  saveState();
  toast(next ? `⏸ Suspended @${target.username}.` : `▶ Unsuspended @${target.username}.`);
  render();
}

async function adminRemoveAccount(idx) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const target = (state.admins || [])[idx];
  if (!target || getAdminTier(target) === "owner") return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const r = await apiCall(`admin/admins/${encodeURIComponent(target.username)}`, { method: "DELETE" });
    if (!r.ok) { toast(`⛔ ${r.error || "Could not remove account."}`); return; }
    if (typeof syncAdminsFromCloud === "function") await syncAdminsFromCloud();
    toast(`🗑️ Removed @${target.username}.`);
    render();
    return;
  }
  state.admins.splice(idx, 1);
  saveState();
  toast(`🗑️ Removed @${target.username}.`);
  render();
}

async function adminSignOut() {
  if (typeof apiAuthLogout === "function") {
    try { await apiAuthLogout(); } catch (e) {}
  }
  if (typeof clearAuthSession === "function") {
    clearAuthSession(true);
  } else {
    state.vipUser = null;
    saveState();
  }
  toast("Signed out.");
  navigate("hub");
}

async function vipSignOut() {
  return adminSignOut();
}

async function adminApproveVip(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const r = (state.vipRequests || [])[idx];
  if (!r) return;
  const m = parseVipRequestMeta(r);
  const entry = {
    playerId: m.playerId,
    name: r.name,
    alliance: r.alliance || "201",
    t11: m.t11 || "Standard",
    shield: m.shield,
    bomber: m.bomber,
    shooter: m.shooter,
    troops: m.troops,
    heroes: m.heroes,
    power: m.power || "Active",
    updatedAt: typeof formatShortDate === "function" ? formatShortDate() : "",
    lastChanges: "Approved from VIP request"
  };
  state.roster = state.roster || [];
  state.roster.unshift(entry);
  state.vipRequests.splice(idx, 1);
  saveState();
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const saved = typeof syncKV === "function" ? await syncKV("roster") : true;
    if (!saved) { toast("⚠️ Could not sync roster to D1."); return; }
    if (r.id && typeof apiDeleteVipRequest === "function") await apiDeleteVipRequest(r.id);
    if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
  }
  toast(`✅ Added ${r.name} to VIP Roster!`);
  render();
}

async function adminDismissVip(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const r = (state.vipRequests || [])[idx];
  if (!r) return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && r.id && typeof apiDeleteVipRequest === "function") {
    const res = await apiDeleteVipRequest(r.id);
    if (!res || !res.ok) { toast(`⛔ ${(res && res.error) || "Dismiss failed."}`); return; }
    if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
    toast("Dismissed VIP request.");
    render();
    return;
  }
  state.vipRequests.splice(idx, 1);
  saveState();
  toast("Dismissed VIP request.");
  render();
}

async function adminSetReceipt(code, status) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  if (!code) return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && typeof apiUpdateSubmissionStatus === "function") {
    const res = await apiUpdateSubmissionStatus(code, status);
    if (!res || !res.ok) { toast(`⛔ ${(res && res.error) || "Status update failed."}`); return; }
    if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
    toast(`Updated receipt ${code} → ${status}`);
    render();
    return;
  }
  if (state.submissions && state.submissions[code]) {
    state.submissions[code].status = status;
    saveState();
    toast(`Updated receipt ${code} → ${status}`);
    render();
  }
}

async function adminDelItem(key, idx) {
  if (!isOwner()) { toast("⛔ Owner access required to delete items."); return; }
  if (!Array.isArray(state[key]) || !state[key][idx]) return;
  const rem = state[key].splice(idx, 1)[0];
  saveState();
  const saved = typeof syncKV === "function" ? await syncKV(key) : true;
  if (saved && rem && rem.img && String(rem.img).startsWith("/api/media/") && typeof apiDeleteMedia === "function") {
    apiDeleteMedia(rem.img);
  }
  toast("Item deleted.");
  render();
}

function exportAllSiteData() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const payload = Object.assign({}, state);
  delete payload.admins;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `cellblock-201-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast("⬇️ Backup downloaded!");
}

function importAllSiteData(e) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON");
      const keepAdmins = state.admins;
      const keepUser = state.vipUser;
      Object.assign(state, parsed);
      state.admins = keepAdmins;
      state.vipUser = keepUser;
      saveState();
      if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && typeof apiRestoreBatch === "function") {
        const res = await apiRestoreBatch(buildBackupKvPatch(state), "import", "JSON Backup Restore");
        if (!res || !res.ok) {
          toast(`⚠️ Restored locally, but D1 sync failed: ${(res && res.error) || "unknown error"}`);
          render();
          return;
        }
        if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
      }
      toast("✅ Backup restored!");
      render();
    } catch (err) {
      toast("⛔ Invalid backup JSON file.");
    }
  };
  reader.readAsText(f);
  e.target.value = "";
}

function openChangePasswordModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in first."); return; }
  openModal(`
    <h3>🔑 Change Password</h3>
    <form onsubmit="submitChangePassword(event)">
      <label class="field-label">Current Password *</label>
      <input class="input" type="password" name="currentPass" required>
      <label class="field-label">New Password (min 8 chars) *</label>
      <input class="input" type="password" name="newPass" required minlength="8" placeholder="Min 8 characters">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">🔑 Update Password</button>
      </div>
    </form>
  `);
}

async function submitChangePassword(e) {
  e.preventDefault();
  if (!isLoggedIn()) return;
  const fd = new FormData(e.target);
  const currentPassword = String(fd.get("currentPass") || "");
  const newPassword = String(fd.get("newPass") || "");
  if (newPassword.length < 8) { toast("New password must be at least 8 characters."); return; }
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && typeof apiChangePassword === "function") {
    const r = await apiChangePassword(currentPassword, newPassword);
    if (!r || !r.ok) { toast(`⛔ ${(r && r.error) || "Could not change password."}`); return; }
    closeModal();
    toast("🔑 Password changed!");
    return;
  }
  const uname = (state.vipUser && (state.vipUser.adminUsername || state.vipUser.username)) || "";
  const acc = (state.admins || []).find(a => a.username.toLowerCase() === uname.toLowerCase());
  if (!acc || acc.pass !== currentPassword) { toast("⛔ Current password is incorrect."); return; }
  acc.pass = newPassword;
  saveState();
  closeModal();
  toast("🔑 Password changed!");
}
