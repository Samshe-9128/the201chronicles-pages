// ---------------------------------------------------------------------------
// CHRONICLES / NEWSROOM ENGINE (Home Edition + Newsroom + Article Reader)
// ---------------------------------------------------------------------------
function nt(k) { return typeof t === "function" ? t("news." + k, k) : k; }

function canManageNews() {
  return typeof isSamAdmin === "function" && isSamAdmin();
}
function getNewsArticles() {
  if (!Array.isArray(state.newsArticles) || !state.newsArticles.length) {
    state.newsArticles = JSON.parse(JSON.stringify(DEFAULT_STATE.newsArticles));
  }
  return state.newsArticles;
}
function getNewsMeta(id) {
  const m = (state.newsMeta && Object.prototype.hasOwnProperty.call(state.newsMeta, id) && state.newsMeta[id]) || {};
  return { reactions: m.reactions || {}, notes: Array.isArray(m.notes) ? m.notes : [] };
}
function renderNewsReactions(id) {
  const meta = getNewsMeta(id);
  const mine = (state.myNewsReacts && Object.prototype.hasOwnProperty.call(state.myNewsReacts, id) && state.myNewsReacts[id]) || {};
  return `<div class="news-reacts" onclick="event.stopPropagation()">${NEWS_EMOJIS.map(em => {
    const count = Number(meta.reactions[em] || 0);
    const active = Boolean(mine[em]);
    return `<button type="button" class="news-react-btn${active ? " active" : ""}" aria-pressed="${active ? "true" : "false"}" onclick="reactNews('${escJs(id)}','${escJs(em)}',event)"><span>${em}</span>${count ? `<span>${count}</span>` : ""}</button>`;
  }).join("")}</div>`;
}
function renderNewsCard(art) {
  const meta = getNewsMeta(art.id);
  const noteCount = meta.notes.length;
  const _tr = (s) => (typeof getDynamicTranslated === "function" && getDynamicTranslated("article:" + art.id, s)) || s;
  const _ta = (s) => typeof trAttr === "function" ? trAttr(s, "article:" + art.id) : "";
  const tagRaw = art.tag || "Server News";
  return `
    <article class="news-card">
      ${art.img ? `<img class="news-card-img" src="${esc(art.img)}" alt="${esc(art.title)}" loading="lazy" decoding="async" onclick="openNewsArticle('${escJs(art.id)}')">` : ""}
      <div class="news-card-body">
        <span class="news-tag" ${_ta(tagRaw)}>${esc(_tr(tagRaw))}</span>
        <h3 class="news-card-title news-serif" ${_ta(art.title)} onclick="openNewsArticle('${escJs(art.id)}')">${esc(_tr(art.title))}</h3>
        <p class="news-card-excerpt" ${_ta(art.excerpt)}>${esc(_tr(art.excerpt))}</p>
        <div class="news-meta notranslate">${esc(art.date || "")} · ${esc(art.author || "Cellblock 201 Desk")}</div>
        ${renderNewsReactions(art.id)}
        <button type="button" class="news-note-link" onclick="openNewsArticle('${escJs(art.id)}', true)">💬 ${noteCount ? noteCount : nt("note")}</button>
      </div>
    </article>`;
}
function renderHomeNewsSection() {
  const list = getNewsArticles();
  if (!list.length) return "";
  const featured = list.find(a => a.featured) || list[0];
  const around = list.filter(a => a.id !== featured.id).slice(0, 3);
  const meta = getNewsMeta(featured.id);
  const noteCount = meta.notes.length;
  return `
    <section aria-label="The Latest Edition">
      <div class="news-issue">
        <span>${nt("latest")}</span>
        <span class="news-issue-line"></span>
        <span class="news-issue-date">${esc(featured.date || "Server 201")}</span>
        ${!isLoggedIn() ? `<button class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;letter-spacing:0;text-transform:none;" onclick="navigate('vip')">🔒 Sign In</button>` : `<button class="btn gold" style="padding:0.25rem 0.6rem;font-size:0.74rem;letter-spacing:0;text-transform:none;" onclick="openSuggestNewsModal()">📩 Suggest Story</button>`}
      </div>
      <article class="news-hero">
        <div class="news-hero-copy">
          <span class="news-tag" ${typeof trAttr === "function" ? trAttr(featured.tag || "Server News", "article:" + featured.id) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("article:" + featured.id, featured.tag || "Server News")) || featured.tag || "Server News")}</span>
          <h2 class="news-serif" style="cursor:pointer;" ${typeof trAttr === "function" ? trAttr(featured.title, "article:" + featured.id) : ""} onclick="openNewsArticle('${escJs(featured.id)}')">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("article:" + featured.id, featured.title)) || featured.title)}</h2>
          <p class="news-hero-excerpt" ${typeof trAttr === "function" ? trAttr(featured.excerpt, "article:" + featured.id) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("article:" + featured.id, featured.excerpt)) || featured.excerpt)}</p>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.65rem;margin-top:0.2rem;">
            <button class="btn gold" onclick="openNewsArticle('${escJs(featured.id)}')">${nt("read")}</button>
            <button type="button" class="news-note-link" style="padding:0;" onclick="openNewsArticle('${escJs(featured.id)}', true)">💬 ${noteCount ? noteCount : nt("note")}</button>
          </div>
          <div class="news-meta notranslate">${esc(featured.author || "By the Chronicles desk · Server 201")}</div>
          ${renderNewsReactions(featured.id)}
        </div>
        <div class="news-hero-media" onclick="openNewsArticle('${escJs(featured.id)}')">
          <img src="${esc(featured.img || "./assets/hero-bg.jpg")}" alt="${esc(featured.title)}" decoding="async">
        </div>
      </article>
      <div class="section-head" style="margin-top:1.75rem;">
        <h2 class="news-serif" style="font-size:1.5rem;">${nt("around")}</h2>
        <button class="btn" onclick="ui.activeNewsId=null;navigate('news')">${nt("all")}</button>
      </div>
      <div class="news-grid">
        ${around.map(renderNewsCard).join("")}
      </div>
    </section>`;
}
function renderNews() {
  const list = getNewsArticles();
  if (ui.activeNewsId) {
    const art = list.find(a => a.id === ui.activeNewsId);
    if (art) return renderArticleReader(art, list);
    if (typeof _cloudSyncDone !== "undefined" && !_cloudSyncDone) {
      return `<section><div class="card" style="text-align:center;padding:2.5rem 1rem;color:var(--text-dim);">📰 Loading story…</div></section>`;
    }
    ui.activeNewsId = null;
  }
  const cat = ui.newsCat || "All";
  const q = String(ui.newsQ || "").trim().toLowerCase();
  const filtered = list.filter(a => {
    if (cat !== "All" && String(a.tag || "").toLowerCase() !== cat.toLowerCase()) return false;
    if (!q) return true;
    return [a.title, a.excerpt, a.body, a.tag, a.author].filter(Boolean).join(" ").toLowerCase().includes(q);
  });
  const topStory = filtered.find(a => a.featured) || filtered[0] || null;
  const restStories = topStory ? filtered.filter(a => a.id !== topStory.id) : [];
  const _sumReacts = (id) => {
    const m = getNewsMeta(id);
    const total = Object.values(m.reactions || {}).reduce((s, v) => s + Number(v || 0), 0);
    return { total, notes: m.notes.length };
  };
  const _renderMobCover = (art) => {
    const sr = _sumReacts(art.id);
    const _tr = (s) => (typeof getDynamicTranslated === "function" && getDynamicTranslated("article:" + art.id, s)) || s;
    const _ta = (s) => typeof trAttr === "function" ? trAttr(s, "article:" + art.id) : "";
    return `<article class="mob-news-cover" onclick="openNewsArticle('${escJs(art.id)}')">
      <img src="${esc(art.img || "./assets/hero-bg.jpg")}" alt="${esc(art.title)}" decoding="async">
      <div class="mob-news-cover-scrim">
        <span class="news-tag" ${_ta(art.tag || "Server News")}>${esc(_tr(art.tag || "Server News"))}</span>
        <h2 class="news-serif" ${_ta(art.title)}>${esc(_tr(art.title))}</h2>
        <div class="mob-news-cover-meta">
          <span class="notranslate">${esc(art.date || "")}</span>
          <span class="mob-react-pill">🔥 ${sr.total} · 💬 ${sr.notes}</span>
        </div>
      </div>
    </article>`;
  };
  const _renderMobRow = (art) => {
    const sr = _sumReacts(art.id);
    const _tr = (s) => (typeof getDynamicTranslated === "function" && getDynamicTranslated("article:" + art.id, s)) || s;
    const _ta = (s) => typeof trAttr === "function" ? trAttr(s, "article:" + art.id) : "";
    return `<article class="mob-news-row" onclick="openNewsArticle('${escJs(art.id)}')">
      <img class="mob-news-thumb" src="${esc(art.img || "./assets/hero-bg.jpg")}" alt="${esc(art.title)}" loading="lazy" decoding="async">
      <div class="mob-news-row-body">
        <span class="news-tag" ${_ta(art.tag || "Server News")}>${esc(_tr(art.tag || "Server News"))}</span>
        <h3 class="news-serif mob-news-row-title" ${_ta(art.title)}>${esc(_tr(art.title))}</h3>
        <div class="mob-news-row-meta">
          <span class="notranslate">${esc(art.date || "")}</span>
          <span class="mob-react-pill">🔥 ${sr.total} · 💬 ${sr.notes}</span>
        </div>
      </div>
    </article>`;
  };
  return `
    <section>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:0.75rem;">
        <div>
          <div class="kicker">${nt("kicker")}</div>
          <h1 class="news-serif" style="font-size:clamp(1.9rem,4vw,2.6rem);margin:0.2rem 0 0.35rem;">Cellblock 201 Chronicles</h1>
          <p class="desk-only" style="color:var(--text-dim);margin:0;max-width:620px;font-size:0.92rem;">${esc(nt("sub"))}</p>
        </div>
        ${!isLoggedIn() ? `<button class="btn gold" onclick="navigate('vip')">${esc(nt("signInSuggestStory"))}</button>` : `<button class="btn gold" onclick="openSuggestNewsModal()">${esc(nt("suggestStory"))}</button>`}
      </div>
      <div class="news-filter-bar">
        <div class="news-cat-pills mob-scroll-strip">
          ${NEWS_CATS.map(c => {
            const isAct = cat === c;
            const nIc = ({ All: "all", "Server News": "news", "Battle Report": "swords", Gossip: "flame", Recruitment: "users", "Prison Life": "shield", "Art & Entertainment": "sparkles" })[c] || "news";
            return `<button type="button" class="news-pill${isAct ? " active" : ""}" onclick="cancelPendingSearchRender();ui.newsCat='${c}';render()"><span class="mob-only mob-tab-inner"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg(nIc, isAct, "mob-ic-svg") : ""}</span><span>${esc(c)}</span></span><span class="desk-only">${esc(c)}</span></button>`;
          }).join("")}
        </div>
        <input id="news-search-inp" class="input" style="max-width:270px;" placeholder="${esc(nt("searchPh"))}" aria-label="${esc(nt("searchPh"))}" value="${esc(ui.newsQ || "")}" oninput="ui.newsQ=this.value;renderKeepFocusDebounced(this,150)">
      </div>
      ${filtered.length
        ? `<div class="mob-only mob-news-feed">${topStory ? _renderMobCover(topStory) : ""}${restStories.map(_renderMobRow).join("")}</div><div class="news-grid desk-only-grid">${filtered.map(renderNewsCard).join("")}</div>`
        : `<div class="card" style="text-align:center;padding:2.2rem 1rem;color:var(--text-muted);">${esc(nt("noMatch"))}</div>`}
    </section>`;
}
function renderArticleReader(art, list) {
  const meta = getNewsMeta(art.id);
  const more = list.filter(a => a.id !== art.id).slice(0, 5);
  const grp = "article:" + art.id;
  const _tr = (s) => (typeof getDynamicTranslated === "function" && getDynamicTranslated(grp, s)) || s;
  const _ta = (s, br) => typeof trAttr === "function" ? trAttr(s, grp, br) : "";
  const tagRaw = art.tag || "Server News";
  const trTitle = _tr(art.title);
  const trExcerpt = _tr(art.excerpt);
  const rawParas = String(art.body || art.excerpt || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const topReactEmoji = (NEWS_EMOJIS && NEWS_EMOJIS[0]) || "🔥";
  const totalReacts = Object.values(meta.reactions || {}).reduce((s, v) => s + Number(v || 0), 0);
  return `
    <section>
      <div id="article-read-progress" class="mob-read-progress" aria-hidden="true"><div class="mob-read-progress-fill"></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;margin-bottom:1rem;flex-wrap:wrap;">
        <button class="btn" onclick="ui.activeNewsId=null;try{window.history.replaceState(null,'','#/news');}catch(e){}render()">${nt("backNews")}</button>
        <div style="display:flex;gap:0.45rem;align-items:center;flex-wrap:wrap;">
          ${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("article", art.id, "") : ""}
          <button class="btn" onclick="shareNewsArticle('${escJs(art.id)}')">${nt("shareBtn")}</button>
        </div>
      </div>
      <div class="article-layout">
        <article class="card" style="padding:1.5rem 1.4rem;">
          <span class="news-tag" ${_ta(tagRaw)}>${esc(_tr(tagRaw))}</span>
          <h1 class="news-serif" ${_ta(art.title)} style="font-size:clamp(1.65rem,3.4vw,2.35rem);line-height:1.18;margin:0.45rem 0 0.6rem;color:#f5f0e6;">${esc(trTitle)}</h1>
          <p ${_ta(art.excerpt)} style="font-size:1.02rem;color:var(--text-dim);line-height:1.55;margin:0 0 0.7rem;">${esc(trExcerpt)}</p>
          <div class="news-meta notranslate" style="margin-bottom:0.85rem;">${esc(art.date || "")} · ${esc(art.author || "By the Chronicles desk · Server 201")}</div>
          ${art.img ? `<img class="article-hero-img" src="${esc(art.img)}" alt="${esc(trTitle)}" decoding="async">` : ""}
          <div class="article-body">${rawParas.map(p => `<p ${_ta(p, true)}>${esc(_tr(p)).replace(/\n/g, "<br>")}</p>`).join("")}</div>
          <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--border);">
            <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:0.45rem;">${nt("reactTitle")}</div>
            ${renderNewsReactions(art.id)}
          </div>
          <div id="article-notes-box" style="margin-top:1.5rem;padding-top:1.15rem;border-top:1px solid var(--border);">
            <h3 class="news-serif" style="margin:0 0 0.35rem;font-size:1.25rem;">${nt("dropNote")} (${meta.notes.length})</h3>
            <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 0.8rem;">${esc(nt("dropSub"))}</p>
            <form onsubmit="submitNewsNote(event,'${escJs(art.id)}')" style="display:flex;flex-direction:column;gap:0.55rem;margin-bottom:1.1rem;">
              ${(typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser)
                ? `<div style="font-size:0.8rem;color:var(--text-dim);">Commenting as <strong class="notranslate" style="color:var(--gold-soft);">${esc(typeof formatCommentAuthorTag === "function" ? formatCommentAuthorTag(state.vipUser.name, "", state.vipUser.username) : state.vipUser.name)}</strong></div>`
                : `<div style="display:grid;grid-template-columns:1fr 110px;gap:0.5rem;">
                <input class="input" name="author" placeholder="${esc(nt("namePh"))}" maxlength="48">
                <select class="select" name="alliance"><option value="201">201</option><option value="HAV">HAV</option><option value="SoA">SoA</option><option value="ROF">ROF</option><option value="NBD">NBD</option></select>
              </div>`}
              <textarea class="textarea" name="text" required placeholder="${esc(nt("notePh"))}" maxlength="420" style="min-height:78px;"></textarea>
              <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn gold">${nt("postNote")}</button></div>
            </form>
            <div style="display:flex;flex-direction:column;gap:0.65rem;">
              ${meta.notes.length ? meta.notes.map(n => {
                const nDisplay = typeof formatCommentAuthorTag === "function" ? formatCommentAuthorTag(n.author, n.alliance || "201") : `${n.alliance ? `[${n.alliance}] ` : ""}${n.author}`;
                return `
                <div style="padding:0.75rem 0.9rem;border-radius:12px;background:var(--bg-2);border:1px solid var(--border);position:relative;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
                    <div class="notranslate"><strong style="color:var(--gold-soft);">${typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(nDisplay) : esc(nDisplay)}</strong></div>
                    <div style="display:flex;align-items:center;gap:0.35rem;">${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("note", n.id) : ""}<span class="notranslate" style="font-size:0.72rem;color:var(--text-muted);">${esc(n.date || "")}</span>${typeof isOwner === "function" && isOwner() ? `<button type="button" class="btn danger" style="padding:0.16rem 0.42rem;font-size:0.7rem;min-height:26px;min-width:26px;" title="Delete note" aria-label="Delete note" onclick="deleteNewsNote('${escJs(art.id)}','${escJs(n.id)}')">🗑️</button>` : ""}</div>
                  </div>
                  <div ${typeof trAttr === "function" ? trAttr(n.text, "note:" + n.id) : ""} style="font-size:0.88rem;color:var(--text-dim);line-height:1.48;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("note:" + n.id, n.text)) || n.text)}</div>
                </div>`;
              }).join("") : `<div style="font-size:0.84rem;color:var(--text-muted);padding:0.5rem 0;">${esc(nt("noNotes"))}</div>`}
            </div>
          </div>
        </article>
        <aside class="card" style="padding:1.15rem 1.2rem;">
          <div class="kicker" style="margin-bottom:0.35rem;">${nt("more201")}</div>
          <div>
            ${more.map(m => `
              <div class="more-list-item" onclick="openNewsArticle('${escJs(m.id)}')">
                <span class="news-tag" style="font-size:0.64rem;" ${typeof trAttr === "function" ? trAttr(m.tag || "Server News") : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", m.tag || "Server News")) || m.tag || "Server News")}</span>
                <div class="more-list-title news-serif" ${typeof trAttr === "function" ? trAttr(m.title) : ""} style="font-size:0.96rem;font-weight:700;line-height:1.3;margin:0.2rem 0;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", m.title)) || m.title)}</div>
                <div class="news-meta notranslate" style="font-size:0.72rem;">${esc(m.date || "")}</div>
              </div>`).join("")}
          </div>
        </aside>
      </div>
      <div id="article-quick-bar" class="mob-article-bar" role="toolbar" aria-label="Article Quick Actions">
        <button type="button" class="mob-ab-btn" aria-label="Back" onclick="ui.activeNewsId=null;try{window.history.replaceState(null,'','#/news');}catch(e){}render()">${typeof mobIconSvg === "function" ? mobIconSvg("arrow-left", false, "mob-ic-svg") : "←"}</button>
        <button type="button" class="mob-ab-btn" aria-label="React" onclick="reactNews('${escJs(art.id)}','${escJs(topReactEmoji)}',event)">${typeof mobIconSvg === "function" ? mobIconSvg("flame", totalReacts > 0, "mob-ic-svg") : topReactEmoji} <span>${totalReacts}</span></button>
        <button type="button" class="mob-ab-btn" aria-label="Notes" onclick="const b=document.getElementById('article-notes-box');if(b)b.scrollIntoView({behavior:'smooth'});">${typeof mobIconSvg === "function" ? mobIconSvg("message", meta.notes.length > 0, "mob-ic-svg") : "💬"} <span>${meta.notes.length}</span></button>
        <button type="button" class="mob-ab-btn" aria-label="Share" onclick="shareNewsArticle('${escJs(art.id)}')">${typeof mobIconSvg === "function" ? mobIconSvg("share", false, "mob-ic-svg") : "🔗"}</button>
      </div>
    </section>`;
}
function openNewsArticle(id, scrollToNotes) {
  if (typeof cleanupBeforeRouteChange === "function") cleanupBeforeRouteChange("news");
  ui.activeNewsId = id;
  ui.route = "news";
  try { window.history.replaceState(null, "", "#/news/" + encodeURIComponent(id)); } catch (e) {}
  render();
  if (scrollToNotes) {
    setTimeout(() => {
      const el = document.getElementById("article-notes-box");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  } else {
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
  }
}
async function shareNewsArticle(id) {
  const art = getNewsArticles().find(a => a.id === id);
  const base = (location.origin && location.origin !== "null") ? (location.origin + location.pathname) : location.href.split("#")[0];
  const url = base + "#/news/" + encodeURIComponent(id);
  const title = art ? art.title : "Cellblock 201 Chronicles";
  if (navigator.share) {
    try { await navigator.share({ title, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  if (typeof copyTextValue === "function") { copyTextValue(url, nt("linkCopied")); return; }
  try { await navigator.clipboard.writeText(url); toast(nt("linkCopied")); } catch (e) { toast(url); }
}
let _newsReactSeq = 0;
async function reactNews(id, emoji, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  state.newsMeta = state.newsMeta || {};
  if (!Object.prototype.hasOwnProperty.call(state.newsMeta, id) || !state.newsMeta[id]) state.newsMeta[id] = { reactions: {}, notes: [] };
  state.newsMeta[id].reactions = state.newsMeta[id].reactions || {};
  state.myNewsReacts = state.myNewsReacts || {};
  if (!Object.prototype.hasOwnProperty.call(state.myNewsReacts, id) || !state.myNewsReacts[id]) state.myNewsReacts[id] = {};
  const had = Boolean(state.myNewsReacts[id][emoji]);
  const delta = had ? -1 : 1;
  mutateSilent(() => {
    state.myNewsReacts[id][emoji] = !had;
    state.newsMeta[id].reactions[emoji] = Math.max(0, Number(state.newsMeta[id].reactions[emoji] || 0) + delta);
  });
  render();
  if (typeof _apiLive === "undefined" || !_apiLive) return;
  const seq = ++_newsReactSeq;
  try {
    const d = await apiNewsInteract({ id, action: "react", emoji, delta });
    if (d && d.ok && seq === _newsReactSeq && d.newsMeta) {
      mutateSilent(() => { state.newsMeta = d.newsMeta; });
      render();
    } else if (!d || !d.ok) {
      toast("⚠️ Couldn't save your reaction. " + ((d && d.error) || "Please try again."));
      if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
    }
  } catch (err) {
    toast("⚠️ Couldn't save your reaction. Check your internet connection and try again.");
    if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
  }
}
async function submitNewsNote(e, id) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const text = String(fd.get("text") || "").trim();
  if (!text) return;
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser;
  const rawAuthor = signedIn ? (state.vipUser.name || state.vipUser.username || "Member") : (String(fd.get("author") || "").trim() || "Anonymous Inmate");
  const author = typeof cleanPublicDisplayName === "function" ? (cleanPublicDisplayName(rawAuthor) || "Anonymous Inmate") : rawAuthor;
  const profAl = signedIn && typeof getUserProfileAlliance === "function" ? getUserProfileAlliance(state.vipUser.username) : "";
  const alliance = String(signedIn ? (profAl || state.vipUser.alliance || "201") : (fd.get("alliance") || "201")).trim();
  mutateSilent(() => {
    state.newsMeta = state.newsMeta || {};
    if (!state.newsMeta[id]) state.newsMeta[id] = { reactions: {}, notes: [] };
    state.newsMeta[id].notes = state.newsMeta[id].notes || [];
    state.newsMeta[id].notes.unshift({
      id: "n-" + Date.now(), author, alliance, text,
      date: formatShortDate()
    });
  });
  toast("✉️ Note posted!");
  render();
  if (typeof _apiLive === "undefined" || !_apiLive) return;
  try {
    const d = await apiNewsInteract({ id, action: "note", author, alliance, text });
    if (d && d.ok && d.newsMeta) {
      mutateSilent(() => { state.newsMeta = d.newsMeta; });
      render();
    } else if (d && !d.ok) {
      toast("⚠️ Note could not be saved: " + (d.error || "Server rejected request"));
      if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
    }
  } catch (err) {}
}
async function deleteNewsNote(articleId, noteId) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const meta = state.newsMeta && state.newsMeta[articleId];
  if (!meta || !Array.isArray(meta.notes)) return;
  const note = meta.notes.find(n => n.id === noteId);
  if (!note) return;
  const ok = typeof uiConfirmModal === "function"
    ? await uiConfirmModal({
        title: "Delete Reader Note?",
        message: `Remove this note by ${note.author || "Visitor"}?`,
        confirmText: "Delete",
        cancelText: "Cancel",
        danger: true
      })
    : true;
  if (!ok) return;
  meta.notes = meta.notes.filter(n => n.id !== noteId);
  logAudit("Deleted reader note on news article " + articleId, "", "delete");
  saveState();
  if (typeof syncKV === "function") await syncKV("newsMeta");
  toast("🗑️ Note removed.");
  render();
}
let _pendingNewsImg = "";
function handleNewsImgFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const st = document.getElementById("news-img-status");
  uploadImageSmart(file, {
    maxDim: 1280,
    quality: 0.84,
    folder: "news",
    onStatus: (msg) => { if (st) st.textContent = msg; },
    onDone: (src, info) => {
      _pendingNewsImg = src;
      const pv = document.getElementById("news-img-prev");
      if (pv) { pv.src = src; pv.style.display = "block"; }
      const urlInp = document.getElementById("news-img-url");
      if (urlInp && src.startsWith("/api/media/")) urlInp.value = src;
      if (st) st.textContent = "Ready (" + info + ")";
    }
  });
}
function openNewsEditorModal(id) {
  if (!canManageNews()) { toast("⛔ Staff access required."); return; }
  const list = getNewsArticles();
  const art = id ? list.find(a => a.id === id) : null;
  _pendingNewsImg = art ? (art.img || "") : "";
  const today = formatShortDate();
  openModal(`
    <h3>${art ? "✏️ Edit News Story" : "📰 Publish News Story"}</h3>
    <form onsubmit="submitNewsEditor(event,'${art ? escJs(art.id) : ""}')">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;">
        <div>
          <label class="field-label">Category *</label>
          <select class="select" name="tag">
            ${NEWS_CATS.filter(c => c !== "All").map(c => `<option value="${esc(c)}"${art && art.tag === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="field-label">Publish Date</label>
          <input class="input" name="date" value="${esc((art && art.date) || today)}" placeholder="18 Dec 2026">
        </div>
      </div>
      <label class="field-label">Headline *</label>
      <input class="input" name="title" required value="${esc(art ? art.title : "")}" placeholder="e.g. Server 201 Wins SvS in Record Time!">
      <label class="field-label">Short Excerpt (shown on Home &amp; cards) *</label>
      <textarea class="textarea" name="excerpt" required style="min-height:66px;" placeholder="1-2 sentence hook for the front page...">${esc(art ? art.excerpt : "")}</textarea>
      <label class="field-label">Full Story Body (blank lines make new paragraphs) *</label>
      <textarea class="textarea" name="body" required style="min-height:125px;" placeholder="Write the full article here...">${esc(art ? art.body : "")}</textarea>
      <label class="field-label">Byline / Author</label>
      <input class="input" name="author" value="${esc((art && art.author) || ("By " + ((getActiveAdmin() && getActiveAdmin().label) || "the Chronicles desk") + " · Server 201"))}">
      <label class="field-label">Cover Image (upload photo, paste URL, or pick a 201 asset)</label>
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;">
        <input type="file" accept="image/*" onchange="handleNewsImgFile(event)" style="font-size:0.8rem;max-width:210px;">
        <select class="select" style="flex:1;min-width:150px;" onchange="if(this.value){_pendingNewsImg=this.value;const u=document.getElementById('news-img-url');if(u)u.value=this.value;const p=document.getElementById('news-img-prev');if(p){p.src=this.value;p.style.display='block';}}">
          <option value="">— Quick pick 201 artwork —</option>
          <option value="./assets/hero-bg.jpg">Server 201 Banner</option>
          <option value="./assets/news-omar-glasses.jpg">Omar Needs Glasses Illustration</option>
          <option value="./assets/bloomin-poster.jpg">Queen Bloomin Poster</option>
          <option value="./assets/omar-poster.jpg">Omar Poster</option>
          <option value="./assets/sam-poster.jpg">Sam — Lazy &amp; Cute Poster</option>
          <option value="./assets/squeak-poster.jpg">Squeak Poster</option>
          <option value="./assets/bloomin-avatar.jpg">Queen Bloomin Portrait</option>
        </select>
      </div>
      <input id="news-img-url" class="input" name="imgUrl" style="margin-top:0.45rem;" value="${esc(art ? (art.img || "") : "")}" placeholder="Or paste image URL (optional)" oninput="_pendingNewsImg=this.value.trim()">
      <div id="news-img-status" style="font-size:0.74rem;color:var(--mint);margin-top:0.25rem;"></div>
      <img id="news-img-prev" decoding="async" src="${esc(art ? (art.img || "") : "")}" style="display:${art && art.img ? "block" : "none"};max-height:130px;border-radius:10px;margin-top:0.45rem;border:1px solid var(--border);">
      <label style="display:flex;align-items:center;gap:0.45rem;margin-top:0.7rem;font-size:0.84rem;cursor:pointer;">
        <input type="checkbox" name="featured" ${art ? (art.featured ? "checked" : "") : "checked"}>
        <span>⭐ Feature as main Home Page Lead Story (THE LATEST EDITION)</span>
      </label>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.95rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn gold">${art ? "Save Changes" : "Publish Story"}</button>
      </div>
    </form>
  `);
}
async function submitNewsEditor(e, id) {
  e.preventDefault();
  if (!canManageNews()) return;
  const form = e.target;
  const fd = new FormData(form);
  const list = getNewsArticles();
  const title = String(fd.get("title") || "").trim();
  const excerpt = String(fd.get("excerpt") || "").trim();
  const body = String(fd.get("body") || "").trim();
  const tag = String(fd.get("tag") || "Server News").trim();
  const author = String(fd.get("author") || "By the Chronicles desk · Server 201").trim();
  const date = String(fd.get("date") || "").trim() || formatShortDate();
  const img = _pendingNewsImg || String(fd.get("imgUrl") || "").trim();
  const featured = fd.get("featured") === "on";
  if (!title || !excerpt || !body) { toast("⚠️ Please enter a headline, excerpt, and full story."); return; }
  if (img && typeof isSafeImageUrl === "function" && !isSafeImageUrl(img)) { toast("⚠️ Please use a valid http(s), relative, or raster image URL."); return; }
  await withButtonBusy(form, id ? "Saving..." : "Publishing...", async () => {
    let prevImg = "";
    if (id) {
      const idx = list.findIndex(a => a.id === id);
      if (idx < 0) {
        closeModal(true);
        toast("⚠️ Story no longer exists.");
        render();
        return;
      }
      if (featured) list.forEach(a => { a.featured = false; });
      const prevTitle = list[idx].title;
      prevImg = list[idx].img || "";
      list[idx] = Object.assign({}, list[idx], { tag, title, excerpt, body, author, date, img, featured });
      logAudit("Edited news story: " + title.slice(0, 60), prevTitle !== title ? `${prevTitle} → ${title}` : `Category: ${tag}`, "edit");
    } else {
      if (featured) list.forEach(a => { a.featured = false; });
      const newId = "news-" + Date.now();
      list.unshift({ id: newId, tag, title, excerpt, body, author, date, img, featured });
      logAudit("Published news story: " + title.slice(0, 60), `Category: ${tag}${featured ? " · Featured" : ""}`, "add");
    }
    saveState();
    const saved = typeof syncKV === "function" ? await syncKV("newsArticles") : true;
    if (saved && prevImg && prevImg !== img && prevImg.startsWith("/api/media/") && typeof apiDeleteMedia === "function") {
      apiDeleteMedia(prevImg);
    }
    if (typeof markModalClean === "function") markModalClean();
    closeModal(true);
    toast(id ? "✏️ Story updated!" : "📰 Story published live!");
    render();
  });
}
function openSuggestNewsModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in first to suggest a news story!"); navigate("vip"); return; }
  openModal(`
    <h3>📩 Suggest a News Story for Approval</h3>
    <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 0.65rem;">Your story goes to the Admin Inbox — once approved, it publishes live in Cellblock 201 Chronicles!</p>
    <form onsubmit="submitSuggestedNews(event)">
      <label class="field-label">Category *</label>
      <select class="select" name="tag">
        ${NEWS_CATS.filter(c => c !== "All").map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
      </select>
      <label class="field-label">Headline *</label>
      <input class="input" name="title" required placeholder="e.g. Server 201 Wins SvS in Record Time!">
      <label class="field-label">Short Excerpt *</label>
      <textarea class="textarea" name="excerpt" required style="min-height:60px;" placeholder="1–2 sentence hook..."></textarea>
      <label class="field-label">Full Story *</label>
      <textarea class="textarea" name="body" required style="min-height:110px;" placeholder="Write your report, gossip, or alliance highlight..."></textarea>
      <label class="field-label">Cover Image (optional)</label>
      <select class="select" name="img">
        <option value="./assets/hero-bg.jpg">Server 201 Banner</option>
        <option value="./assets/bloomin-poster.jpg">Queen Bloomin Poster</option>
        <option value="./assets/omar-poster.jpg">Omar Poster</option>
        <option value="./assets/sam-poster.jpg">Sam — Lazy &amp; Cute Poster</option>
        <option value="./assets/squeak-poster.jpg">Squeak Poster</option>
      </select>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn gold">📩 Send for Approval</button>
      </div>
    </form>
  `);
}
function submitSuggestedNews(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim();
  const excerpt = String(fd.get("excerpt") || "").trim();
  const body = String(fd.get("body") || "").trim() || excerpt;
  const tag = String(fd.get("tag") || "Server News").trim();
  const rawImg = String(fd.get("img") || "./assets/hero-bg.jpg").trim();
  const img = (typeof isSafeImageUrl === "function" && isSafeImageUrl(rawImg)) ? rawImg : "./assets/hero-bg.jpg";
  if (!title || !excerpt) { toast("⚠️ Please enter a headline and excerpt."); return; }
  const art = {
    id: "news-" + Date.now(),
    tag, title, excerpt, body,
    author: `By ${(state.vipUser && state.vipUser.name) || "Server 201 Member"} · Server 201`,
    date: formatShortDate(),
    img,
    featured: false
  };
  closeModal();
  submitToQueue("news", art, "board", () => {
    const list = getNewsArticles();
    list.unshift(art);
    logAudit("Published news story: " + title.slice(0, 60), `Category: ${tag}`, "add");
    saveState();
    if (typeof syncKV === "function") syncKV("newsArticles");
    toast("📰 Story published live!");
    render();
  });
}
function setFeaturedNews(id) {
  if (!canManageNews()) return;
  const list = getNewsArticles();
  if (!list.some(a => a.id === id)) return;
  let title = "";
  list.forEach(a => { a.featured = (a.id === id); if (a.featured) title = a.title; });
  logAudit("Featured lead news story: " + title.slice(0, 60), "", "edit");
  saveState();
  if (typeof syncKV === "function") syncKV("newsArticles");
  toast("⭐ Set as Home Page Lead Story!");
  render();
}
async function deleteNewsArticle(id) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const list = getNewsArticles();
  const idx = list.findIndex(a => a.id === id);
  if (idx < 0) return;
  const removed = list.splice(idx, 1)[0];
  if (removed) {
    logAudit("Deleted news story: " + removed.title.slice(0, 60), "", "delete");
  }
  if (ui.activeNewsId === id) {
    ui.activeNewsId = null;
    try { window.history.replaceState(null, "", "#/news"); } catch (e) {}
  }
  saveState();
  const saved = typeof syncKV === "function" ? await syncKV("newsArticles") : true;
  if (saved && removed && removed.img && String(removed.img).startsWith("/api/media/") && typeof apiDeleteMedia === "function") {
    apiDeleteMedia(removed.img).catch(() => {});
  }
  toast("🗑️ Story deleted.");
  render();
}

