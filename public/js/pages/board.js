// Community Board Page (extracted verbatim from features/pages.js — Phase 3B)
function renderBoard() {
  if (ui.activeChannel === "turkish-chat") ui.activeChannel = "global-chat";
  const channels = [
    { id: "announcements", label: t("chAnnouncements") },
    { id: "rules", label: t("chRules") },
    { id: "strategies", label: t("chStrategies") },
    { id: "global-chat", label: t("chGlobal") }
  ];
  const posts = (state.boardPosts || []).filter(p => p.channel === ui.activeChannel || (ui.activeChannel === "global-chat" && p.channel === "turkish-chat"));
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("boardKicker"))}</div>
      <h1>${esc(t("boardTitle"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${esc(t("boardDesc"))}</p>
    </div>
  </div>
  <div class="discord-shell">
    <div class="card">
      <div style="font-size:0.74rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.5rem;">${esc(t("channelsLabel"))}</div>
      <div class="channel-list">
        ${channels.map(c => {
          const isAct = ui.activeChannel === c.id;
          const cIc = ({ announcements: "megaphone", rules: "shield", strategies: "book", "global-chat": "globe" })[c.id] || "board";
          const cleanLbl = String(c.label || "").replace(/^#\s*/, "");
          const mobLbl = typeof mobStripEmoji === "function" ? mobStripEmoji(cleanLbl) : cleanLbl;
          return `<button type="button" class="channel-btn ${isAct?"active":""}" onclick="ui.activeChannel='${c.id}';render()"><span class="mob-only mob-tab-inner"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg(cIc, isAct, "mob-ic-svg") : ""}</span><span>${esc(mobLbl)}</span></span><span class="desk-only">${esc(c.label)}</span></button>`;
        }).join("")}
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:0.85rem;">
      ${posts.map(p => {
        const pIdx = state.boardPosts.indexOf(p);
        const trText = typeof getDynamicTranslated === "function" ? getDynamicTranslated("board:" + pIdx, p.text) : null;
        const authorClean = typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(p.author || "Member") : (p.author || "Member");
        return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);margin-bottom:0.35rem;gap:0.5rem;flex-wrap:wrap;">
            <strong class="notranslate" style="color:var(--emerald);">${typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(authorClean) : esc(authorClean)}</strong>
            <span style="display:flex;align-items:center;gap:0.35rem;">${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("board", pIdx) : ""}<span class="notranslate">${esc(p.date)}</span></span>
          </div>
          <p ${typeof trAttr === "function" ? trAttr(p.text, "board:" + pIdx) : ""} style="margin:0;color:var(--text-dim);">${esc(trText || p.text)}</p>
        </div>`;
      }).join("")}
      <div class="card">
        ${!isLoggedIn()
          ? `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.6rem;">
               <span style="color:var(--text-dim);font-size:0.88rem;">${esc(t("signInToPost"))}</span>
               <button type="button" class="btn gold" onclick="navigate('vip')">${esc(t("signInBtn"))}</button>
             </div>`
          : `<form onsubmit="addBoardPost(event)">
          <label class="field-label" style="margin-top:0;">Post to #${esc(ui.activeChannel)} as <strong>${esc(typeof formatCommentAuthorTag === "function" ? formatCommentAuthorTag(state.vipUser.name, "", state.vipUser.username) : state.vipUser.name)}</strong></label>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <input class="input" style="flex:1;" name="text" placeholder="${esc(t("postPlaceholder"))}" required>
            <button type="submit" class="btn primary">${esc(hasPerm("board") ? t("publishBtn") : t("sendApprovalBtn"))}</button>
          </div>
        </form>`}
      </div>
    </div>
  </div>`;
}

// Community Board Post Submission (extracted verbatim from roster-community.js — Phase 5D)
function addBoardPost(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const text = String(fd.get("text") || "").trim();
  if (!text) { toast("Please write a message before posting."); return; }
  const today = formatShortDate();
  const boardAuthor = state.vipUser
    ? (typeof formatCommentAuthorTag === "function" ? formatCommentAuthorTag(state.vipUser.name, "", state.vipUser.username) : state.vipUser.name)
    : "Member";
  const post = { channel: ui.activeChannel, author: boardAuthor, date: today, text };
  e.target.reset();
  submitToQueue("board", post, "board", () => {
    state.boardPosts = state.boardPosts || [];
    state.boardPosts.push(post);
    logAudit(`Posted to #${ui.activeChannel}`, text.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("boardPosts");
    toast("Posted to #" + ui.activeChannel);
    render();
  });
}
