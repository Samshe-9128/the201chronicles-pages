// Omar TV Renderer, Watch Page, Video Upload & Feed Sync (extracted verbatim — Phase 5A)
function getOmarVideoSlug(v) {
  return String((v && (v.youtubeId || v.id)) || "").trim();
}

function getOmarShareUrl(slug) {
  const base = (location.origin && location.origin !== "null")
    ? (location.origin + location.pathname)
    : location.href.split("#")[0];
  return base + "#/omar/" + encodeURIComponent(String(slug || "").trim());
}

function openOmarWatch(slug) {
  const clean = String(slug || "").trim();
  if (!clean) return;
  if (typeof cleanupBeforeRouteChange === "function") cleanupBeforeRouteChange("omar");
  ui.activeOmarVideoId = clean;
  ui.route = "omar";
  try { window.history.pushState(null, "", "#/omar/" + encodeURIComponent(clean)); } catch (e) {
    try { window.history.replaceState(null, "", "#/omar/" + encodeURIComponent(clean)); } catch (_) {}
  }
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
}

function closeOmarWatch() {
  ui.activeOmarVideoId = null;
  try { window.history.replaceState(null, "", "#/omar"); } catch (e) {}
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
}

function toggleOmarCinemaMode() {
  ui.omarCinemaMode = !ui.omarCinemaMode;
  render();
}

function copyOmarShareLink(slug, btnEl) {
  const url = getOmarShareUrl(slug);
  const doneMsg = "🔗 Shareable Omar TV link copied!";
  if (typeof copyTextValue === "function") {
    copyTextValue(url, doneMsg);
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => toast(doneMsg)).catch(() => toast(url));
  } else {
    toast(url);
  }
  if (btnEl && btnEl.isConnected) {
    const prev = btnEl.dataset.origLabel || btnEl.innerHTML;
    btnEl.dataset.origLabel = prev;
    btnEl.classList.add("is-copied");
    btnEl.innerHTML = "✓ Copied!";
    clearTimeout(btnEl._cpTimer);
    btnEl._cpTimer = setTimeout(() => {
      if (btnEl.isConnected) {
        btnEl.classList.remove("is-copied");
        btnEl.innerHTML = prev;
      }
    }, 1800);
  }
}

async function shareOmarVideo(slug, title) {
  const url = getOmarShareUrl(slug);
  const shareTitle = title ? `${title} · Omar TV · Cellblock 201` : "Omar TV · Cellblock 201";
  if (navigator.share) {
    try { await navigator.share({ title: shareTitle, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  copyOmarShareLink(slug);
}

function renderOmarWatchPage(video, list, activeIdx) {
  const isLocalFile = location.protocol === "file:";
  const slug = getOmarVideoSlug(video);
  const ytId = typeof safeYtId === "function" ? safeYtId(video.youtubeId) : String(video.youtubeId || "").trim();
  const shareUrl = getOmarShareUrl(slug);
  const prevVid = list.length > 1 ? list[(activeIdx - 1 + list.length) % list.length] : null;
  const nextVid = list.length > 1 ? list[(activeIdx + 1) % list.length] : null;
  const cinema = Boolean(ui.omarCinemaMode);
  const embedSrc = ytId ? `https://www.youtube-nocookie.com/embed/${esc(ytId)}?autoplay=1&rel=0` : "";

  return `
  <section class="omar-watch-page">
    <div class="omar-watch-topbar">
      <button type="button" class="btn omar-back-btn" onclick="closeOmarWatch()">
        <span aria-hidden="true">←</span>
        <span>All Omar Videos</span>
      </button>
      <div class="omar-watch-top-actions">
        <button type="button" class="btn desk-only ${cinema ? "primary" : ""}" onclick="toggleOmarCinemaMode()" title="${cinema ? "Switch to Standard View" : "Expand Cinema Wide Player"}">${cinema ? "◫ Standard" : "🖥️ Cinema Mode"}</button>
        <button type="button" class="btn gold" onclick="copyOmarShareLink('${escJs(slug)}', this)">🔗 Copy Link</button>
        <button type="button" class="btn" onclick="shareOmarVideo('${escJs(slug)}','${escJs(video.title || "Omar TV")}')">📤 Share</button>
      </div>
    </div>

    <div class="omar-watch-layout ${cinema ? "is-cinema" : ""}">
      <div class="omar-watch-main">
        <div class="omar-player-stage">
          <div class="omar-player-glow" aria-hidden="true"></div>
          <div class="omar-player-frame">
            ${isLocalFile
              ? `<div class="omar-local-fallback">
                  ${ytId ? `<img src="https://i.ytimg.com/vi/${esc(ytId)}/hqdefault.jpg" alt="${esc(video.title)}" class="omar-local-bg">` : ""}
                  <div class="omar-local-scrim">
                    <div class="omar-local-badge">📺 Built-In Cinema Player</div>
                    <h3>${esc(video.title)}</h3>
                    <p>YouTube blocks inline embeds on <code>file://</code>. Open via <code>OPEN-IN-CHROME.bat</code> or the live website to play directly inside this cinema player.</p>
                    <div style="display:flex;gap:0.55rem;flex-wrap:wrap;justify-content:center;">
                      ${ytId ? `<a class="btn gold" href="https://www.youtube.com/watch?v=${esc(ytId)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">▶ Watch on YouTube ↗</a>` : ""}
                      <button type="button" class="btn" onclick="copyOmarShareLink('${escJs(slug)}', this)">🔗 Copy Website Link</button>
                    </div>
                  </div>
                </div>`
              : (ytId
                ? `<iframe class="omar-player-iframe" src="${embedSrc}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen title="${esc(video.title)}"></iframe>`
                : `<div class="omar-local-fallback"><div class="omar-local-scrim"><div style="font-size:2rem;">📺</div><h3>Video link unavailable</h3><p>This slot does not have a YouTube video ID yet.</p></div></div>`)}
          </div>
        </div>

        <div class="card omar-now-playing">
          <div class="omar-np-head">
            <div class="omar-np-badges">
              <span class="omar-live-pill"><span class="omar-live-dot" aria-hidden="true"></span>NOW PLAYING</span>
              ${activeIdx >= 0 ? `<span class="chip">Video ${activeIdx + 1} of ${list.length}</span>` : `<span class="chip">Shared Video</span>`}
            </div>
            ${list.length > 1 ? `<div class="omar-np-nav">
              <button type="button" class="btn omar-step-btn" onclick="openOmarWatch('${escJs(getOmarVideoSlug(prevVid))}')">← Prev</button>
              <button type="button" class="btn omar-step-btn" onclick="openOmarWatch('${escJs(getOmarVideoSlug(nextVid))}')">Next →</button>
            </div>` : ""}
          </div>

          <h1 class="omar-np-title">${esc(video.title || "Omar TV Video")}</h1>
          ${video.note ? `<p class="omar-np-note">${esc(video.note)}</p>` : ""}

          <div class="omar-share-box">
            <div class="omar-share-label">
              <span>🔗 Direct Shareable Link</span>
              <span class="omar-share-hint">Anyone with this link lands right on this video</span>
            </div>
            <div class="omar-share-row">
              <input type="text" class="input omar-share-url" value="${esc(shareUrl)}" readonly aria-label="Shareable video link" onclick="this.select()">
              <button type="button" class="btn gold omar-copy-btn" onclick="copyOmarShareLink('${escJs(slug)}', this)">📋 Copy Link</button>
              ${ytId ? `<a class="btn omar-yt-btn" href="https://www.youtube.com/watch?v=${esc(ytId)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">YouTube ↗</a>` : ""}
            </div>
          </div>

          <div class="omar-creator-strip">
            <img src="./assets/omar-poster.jpg" alt="OmarTawGaming" class="omar-creator-avatar" onclick="openOmarPosterModal()">
            <div class="omar-creator-meta">
              <div class="omar-creator-name">OmarTawGaming <span class="chip" style="font-size:0.68rem;padding:0.1rem 0.45rem;">SoA · Server 201</span></div>
              <div class="omar-creator-sub">@omartaw1 · Lands of Jail Guides, SvS Battles &amp; Highlights</div>
            </div>
            <a class="btn primary" href="${esc(LOCKED_OMAR_CHANNEL_URL)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">📺 Channel ↗</a>
          </div>
        </div>
      </div>

      <aside class="card omar-upnext-panel" aria-label="Up Next Playlist">
        <div class="omar-upnext-head">
          <div>
            <div class="kicker" style="margin-bottom:0.15rem;">OMAR TV PLAYLIST</div>
            <h3>Up Next</h3>
          </div>
          <span class="chip">${list.length} ${list.length === 1 ? "video" : "videos"}</span>
        </div>
        <div class="omar-upnext-list">
          ${list.map((v, i) => {
            const vSlug = getOmarVideoSlug(v);
            const isCurr = vSlug === slug;
            return `
            <button type="button" class="omar-upnext-item ${isCurr ? "is-active" : ""}" onclick="openOmarWatch('${escJs(vSlug)}')">
              <div class="omar-upnext-thumb">
                ${v.youtubeId
                  ? `<img loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${esc(v.youtubeId)}/mqdefault.jpg" alt="${esc(v.title)}">`
                  : `<div class="omar-upnext-ph">📺</div>`}
                <span class="omar-upnext-badge">${isCurr ? "▶ Playing" : `#${i + 1}`}</span>
              </div>
              <div class="omar-upnext-info">
                <div class="omar-upnext-title">${esc(v.title)}</div>
                ${v.note ? `<div class="omar-upnext-note">${esc(v.note)}</div>` : ""}
              </div>
            </button>`;
          }).join("")}
        </div>
      </aside>
    </div>
  </section>`;
}

function renderOmarTV() {
  const list = Array.isArray(state.omarVideos) ? state.omarVideos : [];
  if (ui.activeOmarVideoId) {
    const target = String(ui.activeOmarVideoId).trim();
    const activeIdx = list.findIndex(v => v && (String(v.youtubeId || "") === target || String(v.id || "") === target));
    if (activeIdx >= 0) {
      return renderOmarWatchPage(list[activeIdx], list, activeIdx);
    }
    if (typeof _cloudSyncDone !== "undefined" && !_cloudSyncDone) {
      return `<section><div class="card" style="text-align:center;padding:2.5rem 1rem;color:var(--text-dim);">📺 Loading Omar TV player…</div></section>`;
    }
    if (/^[A-Za-z0-9_-]{11}$/.test(target)) {
      return renderOmarWatchPage({
        id: "yt-" + target,
        youtubeId: target,
        title: "Omar TV — Featured Video",
        note: "OmarTawGaming (@omartaw1) · Shared Server 201 Video"
      }, list, -1);
    }
    ui.activeOmarVideoId = null;
  }

  const isLocalFile = location.protocol === "file:";
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("omar.kicker"))}</div>
      <h1>${esc(t("omar.title"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${isLocalFile ? "Double-click <code>OPEN-IN-CHROME.bat</code> in your project folder to play videos directly inside the built-in player (YouTube blocks inline embeds on <code>file://</code>)." : esc(t("omar.desc"))}</p>
    </div>
    <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
      <a class="btn primary" href="${esc(LOCKED_OMAR_CHANNEL_URL)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">📺 @omartaw1 ↗</a>
      ${!isLoggedIn() ? `<button class="btn gold" onclick="navigate('vip')">🔒 ${esc(t("signInBtn"))}</button>` : `<button class="btn gold" onclick="openAddVideoModal()">${esc(t("hub.suggest"))}</button>`}
    </div>
  </div>
  <div class="card" style="display:flex;gap:1.1rem;align-items:center;flex-wrap:wrap;margin-bottom:1.15rem;border-color:rgba(245,196,81,0.38);">
    <img loading="lazy" decoding="async" src="./assets/omar-poster.jpg" data-edit-img="poster-omar" alt="Omar — The 'NO' King Poster" style="width:130px;height:130px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--gold);cursor:pointer;flex-shrink:0;" onclick="openOmarPosterModal()">
    <div style="flex:1;min-width:220px;">
      <div class="kicker" style="margin-bottom:0.2rem;">${esc(t("omar.posterKicker"))}</div>
      <h3 style="margin:0 0 0.3rem;font-size:1.2rem;">${esc(t("omar.posterTitle"))}</h3>
      <p style="margin:0 0 0.55rem;font-size:0.86rem;color:var(--text-dim);">${esc(t("omar.posterDesc"))}</p>
      <button class="btn gold" style="padding:0.32rem 0.75rem;font-size:0.78rem;" onclick="openOmarPosterModal()">${esc(t("omar.posterBtn"))}</button>
    </div>
  </div>
  ${ui.omarFeedError ? `<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;margin-bottom:1rem;border-color:rgba(251,113,133,0.45);background:rgba(251,113,133,0.08);"><span style="font-size:0.86rem;color:var(--text-dim);">📺 Couldn't load latest videos right now.</span><button type="button" class="btn gold" style="padding:0.32rem 0.78rem;font-size:0.78rem;" onclick="syncOmarFeed(true)">🔄 Tap to retry</button></div>` : ""}
  <div class="grid-3">
    ${list.map((v, vIdx) => {
      const slug = getOmarVideoSlug(v);
      return `
      <div class="card omar-grid-card">
        <div class="video-box omar-grid-thumb" ${slug ? `style="cursor:pointer;position:relative;overflow:hidden;padding:0;" onclick="openOmarWatch('${escJs(slug)}')"` : ""}>
          ${v.youtubeId
            ? `<img loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg" onerror="this.onerror=null;this.src='./assets/omar-poster.jpg';" alt="${esc(v.title)}" style="width:100%;height:100%;object-fit:cover;display:block;">
               <div class="omar-thumb-overlay">
                 <div class="omar-play-orb" aria-hidden="true">▶</div>
                 <span class="omar-watch-tag">Watch in Cinema Player</span>
               </div>`
            : `<div style="font-size:2rem;margin-bottom:0.4rem;">▶️</div><strong>YouTube Embed Slot</strong><span style="font-size:0.8rem;margin-top:0.25rem;">Click "+ Add YouTube Video" or send Omar's link to embed here.</span>`}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.45rem;margin-top:0.75rem;">
          <h3 style="margin:0;font-size:1.08rem;${slug ? "cursor:pointer;" : ""}" ${slug ? `onclick="openOmarWatch('${escJs(slug)}')"` : ""}>${esc(v.title)}</h3>
        </div>
        <p style="font-size:0.84rem;color:var(--text-dim);margin:0.38rem 0 0.72rem;">${esc(v.note)}</p>
        ${slug ? `<div class="omar-card-actions">
          <button type="button" class="btn gold" style="padding:0.34rem 0.78rem;font-size:0.78rem;" onclick="openOmarWatch('${escJs(slug)}')">▶ Watch</button>
          <button type="button" class="btn" style="padding:0.34rem 0.72rem;font-size:0.78rem;" onclick="copyOmarShareLink('${escJs(slug)}', this)">🔗 Share Link</button>
          ${v.youtubeId ? `<a class="omar-yt-inline-link" href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener noreferrer" style="font-size:0.76rem;color:var(--gold);text-decoration:none;font-weight:600;white-space:nowrap;margin-left:auto;">YouTube ↗</a>` : ""}
        </div>` : ""}
      </div>`;
    }).join("")}
  </div>`;
}


async function syncOmarFeed(manual) {
  const ch = LOCKED_OMAR_CHANNEL_ID;
  try {
    const res = await apiGetOmarVideos(ch);
    if (res && res.ok && Array.isArray(res.videos) && res.videos.length) {
      ui.omarFeedError = false;
      const manualVids = (state.omarVideos || []).filter(v => v && !String(v.id || "").startsWith("yt-") && v.youtubeId);
      mutateSilent(() => { state.omarVideos = [...res.videos, ...manualVids]; });
      if (typeof hasPerm === "function" && hasPerm("omar") && typeof syncKV === "function") {
        const saved = await syncKV("omarVideos");
        if (!saved) {
          if (manual) toast("⚠️ Loaded videos locally, but couldn't save to cloud. Please try again.");
          render();
          return;
        }
      }
      if (manual) toast(`📺 Loaded ${res.videos.length} latest videos from Omar's YouTube!`);
      render();
    } else {
      ui.omarFeedError = true;
      if (manual) toast("⚠️ Couldn't load latest videos right now. Please try again.");
      if (ui.route === "omar") render();
    }
  } catch (e) {
    ui.omarFeedError = true;
    if (manual) toast("⚠️ Couldn't load latest videos right now. Please try again.");
    if (ui.route === "omar") render();
  }
}

function openAddVideoModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  openModal(`
    <h3>${hasPerm("omar") ? "📺 Add Omar YouTube Video" : "📩 Suggest Omar YouTube Video"}</h3>
    <form onsubmit="addVideo(event)">
      <label class="field-label">Video Title *</label><input class="input" name="title" required>
      <label class="field-label">YouTube URL or Video ID *</label><input class="input" name="url" required placeholder="Paste YouTube link or 11-char video ID">
      <label class="field-label">Short Note</label><input class="input" name="note" placeholder="Optional caption">
      <div style="margin-top:0.9rem;display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn gold">${hasPerm("omar") ? "Add Video" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function extractYT(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(s) ? s : "");
}
function addVideo(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim();
  if (!title) { toast("Video title is required."); return; }
  const id = extractYT(fd.get("url"));
  if (!id) { toast("⚠️ Please paste a valid YouTube link or 11-character video ID."); return; }
  const vid = { id: "vid-" + Date.now(), title, note: String(fd.get("note") || "").trim(), youtubeId: id };
  closeModal();
  submitToQueue("video", vid, "omar", () => {
    state.omarVideos = state.omarVideos || [];
    state.omarVideos.unshift(vid);
    logAudit("Added Omar TV video", title.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("omarVideos");
    toast("📺 Video embedded!");
    render();
  });
}
