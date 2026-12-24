// Gallery, Wardens, R4 Gallery & Member Profiles (extracted verbatim from features/pages.js — Phase 3C)
function getLinkedUsernameForWarden(wardenId) {
  const wId = String(wardenId || "").trim().toLowerCase();
  if (!wId || !state.accountWardens || typeof state.accountWardens !== "object") return "";
  for (const [uname, wid] of Object.entries(state.accountWardens)) {
    if (String(wid || "").trim().toLowerCase() === wId) return String(uname || "").trim().toLowerCase();
  }
  return "";
}

function findMatchingMemberProfileForWarden(w) {
  if (!w) return null;
  const profiles = typeof buildMemberGalleryProfiles === "function" ? buildMemberGalleryProfiles(state.memberGallery || []) : [];
  const wId = String(w.id || "").trim().toLowerCase();
  const linkedUser = getLinkedUsernameForWarden(wId);
  if (linkedUser) {
    const exact = profiles.find(p => String(p.ownerUsername || "").trim().toLowerCase() === linkedUser || p.ownerKey === linkedUser);
    if (exact) return exact;
    return null;
  }
  const wName = String(w.name || "").trim().toLowerCase();
  return profiles.find(p => {
    const pUser = String(p.ownerUsername || "").trim().toLowerCase();
    const pName = String(p.name || "").trim().toLowerCase();
    return (pUser && (pUser === wId || wName.includes(pUser) || pUser.includes(wId))) || (pName && (pName === wName || pName.includes(wId)));
  }) || null;
}

function openWardenDetailSheet(id) {
  const w = getWardens().find(x => x.id === id);
  if (!w) return;
  openProfileByIdentity("", w.name, w.id);
}

function openPosterDetailSheet(title, imgSrc) {
  openModal(`
    ${uiModalHeader(esc(title))}
    <img src="${esc(imgSrc)}" alt="${esc(title)}" style="width:100%;max-height:62dvh;object-fit:contain;border-radius:14px;border:1px solid var(--gold);background:#090b10;display:block;margin:0 auto 0.8rem;">
    <div class="modal-actions" style="display:flex;justify-content:flex-end;">
      <button type="button" class="btn" onclick="closeModal()">${esc(t("common.close"))}</button>
    </div>
  `);
}

function renderGallery() {
  const activeTab = ui.galleryTab || "wardens";
  const aColors = { HAV: "#36d6a0", SoA: "#f5c451", ROF: "#ff6b81", NBD: "#68b5ff" };
  getAlliances().forEach(a => { if (a.code && a.color) aColors[a.code] = a.color; });
  const wardens = getWardens();
  const basePosters = [
    { id: "poster-bloomin", title: "WANTED: New Inmates — Queen Bloomin", img: "./assets/bloomin-poster.jpg", fn: "openPosterModal()" },
    { id: "poster-omar", title: "👑 OMAR: The 'NO' King — SoA R5", img: "./assets/omar-poster.jpg", fn: "openOmarPosterModal()" },
    { id: "poster-sam", title: "🙄 SAM: Lazy & Cute — ROF R5", img: "./assets/sam-poster.jpg", fn: "openSamPosterModal()" },
    { id: "poster-squeak", title: "⚔️ SQUEAK: Never Bow Down — NBD R5", img: "./assets/squeak-poster.jpg", fn: "openSqueakPosterModal()" }
  ];
  const extraPosters = state.galleryExtra || [];
  const r4List = Array.isArray(state.r4Gallery) ? state.r4Gallery : [];
  const memberList = Array.isArray(state.memberGallery) ? state.memberGallery : [];
  const r4Filter = ui.r4GalleryFilter || "All";
  const memFilter = ui.memberGalleryFilter || "All";
  const filteredR4 = r4Filter === "All" ? r4List : r4List.filter(x => x && x.alliance === r4Filter);
  const memberProfiles = typeof buildMemberGalleryProfiles === "function" ? buildMemberGalleryProfiles(memberList) : [];
  const filteredProfiles = memberProfiles.filter(p => {
    if (memFilter === "All") return true;
    if (memFilter === "R4" || memFilter === "R5") return p.rank === memFilter;
    return p.alliance === memFilter;
  });
  const curUserLower = (state.vipUser && state.vipUser.username) ? String(state.vipUser.username).toLowerCase() : "";
  const ownerCanManageR4 = typeof isOwner === "function" && isOwner();
  const isUserSignedIn = typeof isLoggedIn === "function" && isLoggedIn();
  const myMemberCards = curUserLower ? memberList.filter(x => x && String(x.ownerUsername || "").toLowerCase() === curUserLower) : [];
  const alPillColor = (code) => code === "HAV" ? "#36d6a0" : "#f5c451";

  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("gallery.kicker"))}</div>
      <h1>${esc(t("gallery.title"))}</h1>
    </div>
  </div>
  <div class="mob-seg-tabs mob-seg-4" role="tablist" aria-label="Gallery Sections">
    <button type="button" role="tab" data-tab="wardens" aria-selected="${activeTab === "wardens"}" class="mob-seg-btn ${activeTab === "wardens" ? "active" : ""}" onclick="ui.galleryTab='wardens';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("crown", activeTab === "wardens", "mob-ic-svg") : "👑"}</span><span>${esc(t("gallery.title").split(" ")[0] || "Wardens")} (${wardens.length})</span></button>
    <button type="button" role="tab" data-tab="posters" aria-selected="${activeTab === "posters"}" class="mob-seg-btn ${activeTab === "posters" ? "active" : ""}" onclick="ui.galleryTab='posters';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("image", activeTab === "posters", "mob-ic-svg") : "🖼️"}</span><span>${esc((t("gallery.postersTitle") || "Posters").split("&")[0].replace(/^Featured\s+/i, "").trim() || "Posters")} (${basePosters.length + extraPosters.length})</span></button>
    <button type="button" role="tab" data-tab="r4" aria-selected="${activeTab === "r4"}" class="mob-seg-btn ${activeTab === "r4" ? "active" : ""}" onclick="ui.galleryTab='r4';render()"><span>⚔️</span><span>R4 Squads (${r4List.length})</span></button>
    <button type="button" role="tab" data-tab="members" aria-selected="${activeTab === "members"}" class="mob-seg-btn ${activeTab === "members" ? "active" : ""}" onclick="ui.galleryTab='members';render()"><span>📸</span><span>Members (${memberList.length})</span></button>
  </div>
  <div class="mob-tab-wrap" data-active-tab="${esc(activeTab)}">
    <div class="mob-tab-panel" data-panel="wardens">
      <div class="mob-only mob-gallery-grid">
        ${wardens.map(w => {
          const col = aColors[w.alliance] || "#e6b85c";
          return `
          <button type="button" class="mob-gal-card" style="--ldr:${esc(col)};" onclick="openWardenDetailSheet('${escJs(w.id)}')">
            <img loading="lazy" decoding="async" src="${esc(w.img)}" alt="${esc(w.name)}">
            <div class="mob-gal-overlay">
              <span class="mob-gal-tag notranslate">${esc(w.alliance)}</span>
              <strong class="mob-gal-name notranslate">${esc(w.name)}</strong>
            </div>
          </button>`;
        }).join("")}
      </div>
      <div class="grid-4 desk-only-grid">
        ${wardens.map(w => {
          const col = aColors[w.alliance] || "#e6b85c";
          return `
          <div class="card leader-card" style="--ldr:${esc(col)};cursor:pointer;" onclick="openProfileByIdentity('', '${escJs(w.name)}', '${escJs(w.id)}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openProfileByIdentity('','${escJs(w.name)}','${escJs(w.id)}');}">
            <img loading="lazy" decoding="async" class="leader-portrait" data-edit-img="warden-${esc(w.id)}" src="${esc(w.img)}" alt="${esc(w.name)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem;margin-top:0.2rem;">
              <span class="leader-badge">✦ ${esc(w.alliance)} · ${esc(w.role)}</span>
              <span class="ig-profile-pill">👤 Profile</span>
            </div>
            <h3 class="leader-name notranslate">${esc(w.name)}</h3>
            <p class="leader-duties" ${typeof trAttr === "function" ? trAttr(w.duties) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", w.duties)) || w.duties)}</p>
            <p class="leader-notes">“<span ${typeof trAttr === "function" ? trAttr(w.notes) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", w.notes)) || w.notes)}</span>”</p>
          </div>`;
        }).join("")}
      </div>
    </div>
    <div class="mob-tab-panel" data-panel="posters">
      <div class="section-head">
        <h2 class="desk-only">${esc(t("gallery.postersTitle"))}</h2>
        ${!isUserSignedIn ? `<button class="btn gold" onclick="navigate('vip')">${esc(t("gallery.signInSuggest"))}</button>` : `<button class="btn gold" onclick="openSuggestPosterModal()">${esc(t("gallery.suggestPoster"))}</button>`}
      </div>
      <div class="mob-only mob-gallery-grid">
        ${basePosters.map(p => `
          <button type="button" class="mob-gal-card mob-poster-card" onclick="openPosterDetailSheet('${escJs(p.title)}','${escJs(p.img)}')">
            <img loading="lazy" decoding="async" src="${esc(p.img)}" alt="${esc(p.title)}">
            <div class="mob-gal-overlay"><strong class="mob-gal-name">${esc(p.title)}</strong></div>
          </button>`).join("")}
        ${extraPosters.map(g => `
          <button type="button" class="mob-gal-card mob-poster-card" onclick="openPosterDetailSheet('${escJs(g.title)}','${escJs(g.img)}')">
            <img loading="lazy" decoding="async" src="${esc(g.img)}" alt="${esc(g.title)}">
            <div class="mob-gal-overlay"><strong class="mob-gal-name">${esc(g.title)}</strong></div>
          </button>`).join("")}
      </div>
      <div class="grid-4 desk-only-grid">
        ${basePosters.map(p => `
          <div class="card">
            <img loading="lazy" decoding="async" src="${esc(p.img)}" data-edit-img="${esc(p.id)}" alt="${esc(p.title)}" style="width:100%;height:300px;object-fit:cover;object-position:top center;border-radius:12px;cursor:pointer;border:1px solid var(--gold);" onclick="${p.fn}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-top:0.65rem;"><h3 style="margin:0;font-size:1.05rem;">${esc(p.title)}</h3></div>
          </div>`).join("")}
        ${extraPosters.map((g) => `<div class="card"><img loading="lazy" decoding="async" src="${esc(g.img)}" alt="${esc(g.title)}" style="width:100%;height:300px;object-fit:cover;object-position:top center;border-radius:12px;border:1px solid var(--gold);"><div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-top:0.65rem;"><h3 style="margin:0;font-size:1.05rem;">${esc(g.title)}</h3></div></div>`).join("")}
      </div>
    </div>

    <div class="mob-tab-panel" data-panel="r4">
      <div class="section-head" style="margin-top:1.75rem;flex-wrap:wrap;gap:0.65rem;">
        <div>
          <div class="kicker">HAV &amp; SoA · R4 LEADERSHIP GROUPS</div>
          <h2 style="margin:0.15rem 0 0;">⚔️ R4 Squads Gallery</h2>
        </div>
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          ${["All", "HAV", "SoA"].map(f => `<button type="button" class="btn ${r4Filter === f ? "gold" : ""}" style="padding:0.36rem 0.78rem;font-size:0.8rem;" onclick="ui.r4GalleryFilter='${f}';render()">${f === "All" ? `All (${r4List.length})` : `${f} (${r4List.filter(x => x && x.alliance === f).length})`}</button>`).join("")}
          ${ownerCanManageR4 ? `<button type="button" class="btn primary" onclick="openR4GalleryModal()">➕ Add R4 Section</button>` : ""}
        </div>
      </div>
      ${filteredR4.length ? `
        <div class="grid-3">
          ${filteredR4.map(item => {
            const col = alPillColor(item.alliance);
            const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(item.img, "./assets/hero-bg.jpg") : item.img;
            return `
            <div class="card leader-card" style="--ldr:${esc(col)};gap:0.6rem;">
              <img loading="lazy" decoding="async" src="${esc(imgSrc)}" alt="${esc(item.groupName)}" style="width:100%;aspect-ratio:1/1;object-fit:cover;object-position:top center;border-radius:13px;border:2px solid ${esc(col)};cursor:pointer;display:block;" onclick="openR4DetailSheet('${escJs(item.id)}')">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;">
                <span class="leader-badge" style="--ldr:${esc(col)};">⚔️ ${esc(item.alliance)} · R4</span>
                ${ownerCanManageR4 ? `
                  <div style="display:flex;gap:0.35rem;">
                    <button type="button" class="btn" style="padding:0.28rem 0.62rem;font-size:0.76rem;min-height:34px;" onclick="openR4GalleryModal('${escJs(item.id)}')">✏️ Edit</button>
                    <button type="button" class="btn danger" style="padding:0.28rem 0.62rem;font-size:0.76rem;min-height:34px;" onclick="deleteR4GalleryItem('${escJs(item.id)}')">🗑️</button>
                  </div>` : ""}
              </div>
              <h3 class="leader-name notranslate">${esc(item.groupName)}</h3>
              ${item.caption ? `<p class="leader-duties">${esc(item.caption)}</p>` : ""}
            </div>`;
          }).join("")}
        </div>
      ` : `
        <div class="card" style="text-align:center;padding:1.6rem 1.2rem;border-style:dashed;">
          <div style="font-size:1.65rem;margin-bottom:0.35rem;">⚔️</div>
          <p style="margin:0 0 0.75rem;color:var(--text-dim);font-size:0.9rem;">R4 pictures here${r4Filter !== "All" ? ` (${esc(r4Filter)})` : ""}.</p>
          ${ownerCanManageR4 ? `<button type="button" class="btn primary" onclick="openR4GalleryModal()">➕ Add R4 Picture</button>` : ""}
        </div>
      `}
    </div>

    <div class="mob-tab-panel" data-panel="members">
      <div class="section-head" style="margin-top:1.75rem;flex-wrap:wrap;gap:0.65rem;">
        <div>
          <div class="kicker">${ownerCanManageR4 ? `HAV &amp; SoA · COMMUNITY WALL (UP TO ${getMemberPhotoLimit()} PHOTOS PER ACCOUNT)` : "HAV &amp; SoA · COMMUNITY WALL"}</div>
          <h2 style="margin:0.15rem 0 0;">📸 Member Gallery</h2>
        </div>
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          ${["All", "HAV", "SoA", "R4", "R5"].map(f => {
            const cnt = f === "All"
              ? memberProfiles.length
              : ((f === "R4" || f === "R5") ? memberProfiles.filter(p => p.rank === f).length : memberProfiles.filter(p => p.alliance === f).length);
            const lbl = f === "R4" ? "⚔️ R4" : (f === "R5" ? "👑 R5" : f);
            return `<button type="button" class="btn ${memFilter === f ? "gold" : ""}" style="padding:0.36rem 0.72rem;font-size:0.78rem;" onclick="ui.memberGalleryFilter='${f}';render()">${lbl} (${cnt})</button>`;
          }).join("")}
          ${!isUserSignedIn
            ? `<button type="button" class="btn gold" onclick="navigate('vip')">🔒 Sign In to Upload Photos</button>`
            : `<button type="button" class="btn primary" onclick="openMemberGalleryModal()">📸 ${myMemberCards.length ? (ownerCanManageR4 ? `Add Photo (${myMemberCards.length}/${getMemberPhotoLimit()})` : "Add Photo") : "Upload My Photo"}</button>`}
        </div>
      </div>
      ${filteredProfiles.length ? `
        <div class="grid-4">
          ${filteredProfiles.map(p => {
            const col = alPillColor(p.alliance);
            const coverSrc = typeof safeImgSrc === "function" ? safeImgSrc(p.cover.img, "./assets/hero-bg.jpg") : p.cover.img;
            const isMine = Boolean(curUserLower && p.ownerUsername && p.ownerUsername === curUserLower);
            const isSamCard = typeof isSamIdentity === "function" && isSamIdentity(p.name, p.ownerUsername);
            const rankTag = p.rank ? (p.rank === "R5" ? " · 👑 R5" : " · ⚔️ R4") : "";
            return `
            <div class="card leader-card ${isSamCard ? "sam-profile-card" : ""}" style="--ldr:${esc(col)};gap:0.55rem;cursor:pointer;" onclick="openMemberProfileModal('${escJs(p.ownerKey)}')">
              <div class="ig-cover-wrap" style="border:2px solid ${esc(col)};">
                <img loading="lazy" decoding="async" src="${esc(coverSrc)}" alt="${esc(p.name)}">
                <span class="ig-count-pill">📸 ${p.photos.length}</span>
                ${(p.totalLikes || p.totalComments) ? `<span class="ig-stats-pill"><span>❤️ ${p.totalLikes}</span><span>💬 ${p.totalComments}</span></span>` : ""}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem;flex-wrap:wrap;">
                <span class="leader-badge" style="--ldr:${esc(col)};">✦ ${esc(p.alliance)}${rankTag}${isMine ? " · You" : ""}</span>
              </div>
              <h3 class="leader-name notranslate" style="font-size:1.15rem;">${typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(p.name, p.ownerUsername) : esc(p.name)}</h3>
              ${p.bio ? `<p class="leader-duties">${esc(p.bio)}</p>` : ""}
            </div>`;
          }).join("")}
        </div>
      ` : `
        <div class="card" style="text-align:center;padding:1.6rem 1.2rem;border-style:dashed;">
          <div style="font-size:1.65rem;margin-bottom:0.35rem;">📸</div>
          <p style="margin:0 0 0.75rem;color:var(--text-dim);font-size:0.9rem;">No member albums yet${memFilter !== "All" ? ` for ${esc(memFilter)}` : ""}. Signed-in members, R4s, R5s, and staff can upload ${ownerCanManageR4 ? "up to <strong>30 photos</strong>" : "photos"}, pick their top cover picture, and like &amp; comment on posts.</p>
          ${!isUserSignedIn
            ? `<button type="button" class="btn gold" onclick="navigate('vip')">🔒 Sign In to Upload Photos</button>`
            : `<button type="button" class="btn primary" onclick="openMemberGalleryModal()">📸 Upload My First Photo</button>`}
        </div>
      `}
    </div>
  </div>`;
}

function openR4DetailSheet(id) {
  const item = (state.r4Gallery || []).find(x => x && x.id === id);
  if (!item) return;
  const col = item.alliance === "HAV" ? "#36d6a0" : "#f5c451";
  const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(item.img, "./assets/hero-bg.jpg") : item.img;
  const canEdit = typeof isOwner === "function" && isOwner();
  openModal(`
    ${uiModalHeader(`⚔️ ${esc(item.groupName)}`)}
    <img src="${esc(imgSrc)}" alt="${esc(item.groupName)}" style="width:100%;max-height:64dvh;object-fit:contain;border-radius:14px;border:1.5px solid ${esc(col)};background:#090b10;display:block;margin-bottom:0.75rem;">
    <div style="margin-bottom:0.45rem;"><span class="leader-badge" style="--ldr:${esc(col)};">⚔️ ${esc(item.alliance)} · R4 Squad</span></div>
    ${item.caption ? `<p style="margin:0 0 0.85rem;color:var(--text-dim);font-size:0.9rem;line-height:1.55;">${esc(item.caption)}</p>` : ""}
    <div class="modal-actions" style="display:flex;justify-content:flex-end;gap:0.5rem;flex-wrap:wrap;">
      ${canEdit ? `<button type="button" class="btn" onclick="openR4GalleryModal('${escJs(item.id)}')">✏️ Edit Section</button>` : ""}
      <button type="button" class="btn primary" onclick="closeModal()">${esc(t("common.close"))}</button>
    </div>
  `);
}

function openR4GalleryModal(editId) {
  if (!(typeof isOwner === "function" && isOwner())) {
    toast("🔒 Only the Server 201 Owner can manage R4 Squads.");
    return;
  }
  const existing = editId ? (state.r4Gallery || []).find(x => x && x.id === editId) : null;
  const curAlliance = existing ? existing.alliance : "SoA";
  const curImg = existing ? existing.img : "";
  openModal(`
    ${uiModalHeader(existing ? "✏️ Edit R4 Squad Section" : "⚔️ Add R4 Squad Section")}
    <form id="r4-gal-form" style="display:flex;flex-direction:column;gap:0.85rem;">
      <div>
        <label for="r4-alliance-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.3rem;">Alliance (HAV &amp; SoA)</label>
        <select id="r4-alliance-inp" class="select" required>
          <option value="SoA" ${curAlliance === "SoA" ? "selected" : ""}>SoA · Sons of Anarchy</option>
          <option value="HAV" ${curAlliance === "HAV" ? "selected" : ""}>HAV · Haven</option>
        </select>
      </div>
      <div>
        <label for="r4-group-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.3rem;">R4 Name / Title</label>
        <input id="r4-group-inp" class="input" type="text" maxlength="80" required placeholder="Enter R4 name or title" value="${esc(existing ? existing.groupName : "")}">
      </div>
      <div>
        <label for="r4-caption-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.3rem;">Caption / Description (optional)</label>
        <textarea id="r4-caption-inp" class="textarea" rows="3" maxlength="320" placeholder="Add a short shoutout or squad description...">${esc(existing ? (existing.caption || "") : "")}</textarea>
      </div>
      <div>
        <label for="r4-file-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.3rem;">${existing ? "Change Picture (optional)" : "Upload Squad Picture"}</label>
        <input id="r4-file-inp" class="input" type="file" accept="image/png,image/jpeg,image/webp,image/gif">
        <input id="r4-img-val" type="hidden" value="${esc(curImg)}">
        <div id="r4-upload-status" style="font-size:0.78rem;color:var(--gold-soft);margin-top:0.3rem;"></div>
        <img id="r4-img-preview" src="${curImg ? esc(curImg) : ""}" alt="Preview" style="display:${curImg ? "block" : "none"};width:100%;max-height:220px;object-fit:contain;background:#090b10;border-radius:12px;border:1px solid var(--border);margin-top:0.5rem;">
      </div>
      <div class="modal-actions" style="display:flex;justify-content:flex-end;gap:0.5rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${existing ? "Save Changes" : "Add Section"}</button>
      </div>
    </form>
  `);
  const fileInp = document.getElementById("r4-file-inp");
  const imgVal = document.getElementById("r4-img-val");
  const prevImg = document.getElementById("r4-img-preview");
  const statusEl = document.getElementById("r4-upload-status");
  if (fileInp) {
    fileInp.onchange = () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      uploadImageSmart(f, {
        folder: "r4",
        maxDim: 1400,
        quality: 0.86,
        onStatus: (msg) => { if (statusEl) statusEl.textContent = msg; },
        onDone: (url) => {
          if (imgVal) imgVal.value = url;
          if (prevImg) { prevImg.src = url; prevImg.style.display = "block"; }
        }
      });
    };
  }
  const form = document.getElementById("r4-gal-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const alliance = (document.getElementById("r4-alliance-inp").value === "HAV") ? "HAV" : "SoA";
      const groupName = document.getElementById("r4-group-inp").value.trim().slice(0, 80);
      const caption = document.getElementById("r4-caption-inp").value.trim().slice(0, 320);
      const img = (imgVal ? imgVal.value : "").trim();
      if (!groupName) { toast("⚠️ Please enter a group section name."); return; }
      if (!img) { toast("⚠️ Please upload a picture for this R4 section."); return; }
      const today = new Date().toISOString().slice(0, 10);
      const list = Array.isArray(state.r4Gallery) ? state.r4Gallery.slice() : [];
      if (existing) {
        const idx = list.findIndex(x => x && x.id === existing.id);
        if (idx !== -1) list[idx] = Object.assign({}, list[idx], { alliance, groupName, caption, img, updatedAt: today });
      } else {
        list.unshift({ id: "r4-" + Date.now(), alliance, groupName, caption, img, updatedAt: today });
      }
      state.r4Gallery = list;
      saveState();
      const ok = typeof syncKV === "function" ? await syncKV("r4Gallery") : true;
      if (ok) {
        closeModal(true);
        ui.galleryTab = "r4";
        render();
        toast(existing ? "✅ R4 section updated!" : "✅ R4 section added to Gallery!");
      }
    };
  }
}

async function deleteR4GalleryItem(id) {
  if (!(typeof isOwner === "function" && isOwner())) return;
  const item = (state.r4Gallery || []).find(x => x && x.id === id);
  if (!item) return;
  const confirmed = typeof openConfirm === "function"
    ? await new Promise(res => openConfirm({ title: "Remove R4 Section?", message: `Delete "${item.groupName}" from the R4 Squads gallery?`, confirmLabel: "Delete", danger: true, onConfirm: () => res(true), onCancel: () => res(false) }))
    : true;
  if (!confirmed) return;
  state.r4Gallery = (state.r4Gallery || []).filter(x => x && x.id !== id);
  saveState();
  if (typeof syncKV === "function") await syncKV("r4Gallery");
  render();
  toast("🗑️ R4 section removed.");
}

function getAccountRank(username) {
  const uKey = String(username || "").trim().toLowerCase();
  if (!uKey || !state.accountRanks || typeof state.accountRanks !== "object") return "";
  const rk = String(state.accountRanks[uKey] || "").toUpperCase();
  return (rk === "R4" || rk === "R5") ? rk : "";
}

function buildMemberGalleryProfiles(list) {
  const map = new Map();
  for (const item of (list || [])) {
    if (!item || !item.img) continue;
    const ownerKey = String(item.ownerUsername || item.name || item.id).trim().toLowerCase();
    if (!map.has(ownerKey)) {
      map.set(ownerKey, {
        ownerKey,
        ownerUsername: String(item.ownerUsername || "").trim().toLowerCase(),
        name: item.name || item.ownerUsername || "Member",
        alliance: item.alliance === "SoA" ? "SoA" : "HAV",
        rank: getAccountRank(item.ownerUsername),
        photos: []
      });
    }
    const prof = map.get(ownerKey);
    prof.photos.push(item);
  }
  const out = [];
  for (const prof of map.values()) {
    const cover = prof.photos.find(p => p && p.isCover) || prof.photos[0];
    prof.cover = cover;
    prof.name = cover.name || prof.name;
    prof.alliance = cover.alliance === "SoA" ? "SoA" : "HAV";
    prof.bio = cover.description || (prof.photos.find(p => p && p.description) || {}).description || "";
    prof.totalLikes = prof.photos.reduce((sum, p) => sum + (Array.isArray(p.likes) ? p.likes.length : 0), 0);
    prof.totalComments = prof.photos.reduce((sum, p) => sum + (Array.isArray(p.comments) ? p.comments.length : 0), 0);
    out.push(prof);
  }
  return out;
}

function openProfileByIdentity(usernameOrKey, displayName, wardenId) {
  if (ui.route && ui.route !== "profile") ui.profileReturnRoute = ui.route;
  ui.activeProfile = {
    username: String(usernameOrKey || "").trim().toLowerCase(),
    displayName: String(displayName || "").trim(),
    wardenId: String(wardenId || "").trim()
  };
  if (typeof closeModal === "function") closeModal(true);
  navigate("profile");
}

function openMemberProfileModal(ownerKey) {
  const profiles = buildMemberGalleryProfiles(state.memberGallery || []);
  const prof = profiles.find(p => p.ownerKey === String(ownerKey || "").toLowerCase());
  openProfileByIdentity((prof && (prof.ownerUsername || prof.ownerKey)) || ownerKey, (prof && prof.name) || ownerKey, "");
}

function renderProfilePage() {
  const req = ui.activeProfile || {};
  const backRoute = ui.profileReturnRoute || "gallery";
  const key = String(req.username || "").trim().toLowerCase();
  const dName = String(req.displayName || "").trim();
  const dLower = dName.toLowerCase();
  const wardens = typeof getWardens === "function" ? getWardens() : [];
  const profiles = buildMemberGalleryProfiles(state.memberGallery || []);
  const aColors = { HAV: "#36d6a0", SoA: "#f5c451", ROF: "#ff6b81", NBD: "#68b5ff" };
  if (typeof getAlliances === "function") getAlliances().forEach(a => { if (a.code && a.color) aColors[a.code] = a.color; });

  let warden = null;
  if (req.wardenId) {
    warden = wardens.find(x => x && String(x.id || "").toLowerCase() === String(req.wardenId).toLowerCase()) || null;
  }
  if (!warden && key && state.accountWardens && state.accountWardens[key]) {
    const wid = String(state.accountWardens[key]).toLowerCase();
    warden = wardens.find(x => x && String(x.id || "").toLowerCase() === wid) || null;
  }
  let prof = null;
  if (warden) {
    prof = findMatchingMemberProfileForWarden(warden);
  } else {
    prof = (key ? profiles.find(p => p.ownerKey === key || p.ownerUsername === key) : null) ||
           (dLower ? profiles.find(p => String(p.name || "").trim().toLowerCase() === dLower) : null);
    if (!prof) {
      warden = wardens.find(w => {
        const wId = String(w.id || "").trim().toLowerCase();
        const wName = String(w.name || "").trim().toLowerCase();
        return (key && (key === wId || wName.includes(key))) || (dLower && (dLower === wName || wName.includes(dLower)));
      }) || null;
      if (warden) prof = findMatchingMemberProfileForWarden(warden);
    }
  }

  if (!warden && !prof && !key && !dName) {
    return `
    <div class="ig-profile-page">
      <div class="card gold" style="text-align:center;padding:2.2rem 1.4rem;max-width:540px;margin:2rem auto;">
        <div style="font-size:2.1rem;margin-bottom:0.4rem;">📸</div>
        <h2 style="margin:0 0 0.4rem;">Member Profile</h2>
        <p style="color:var(--text-dim);margin:0 0 1rem;font-size:0.88rem;">Pick any Warden or Member in the Gallery to view their full profile and photos.</p>
        <button type="button" class="btn primary" onclick="navigate('gallery')">← Open Gallery</button>
      </div>
    </div>`;
  }

  const linkedUser = warden ? getLinkedUsernameForWarden(warden.id) : "";
  const username = (prof && prof.ownerUsername) || linkedUser || key || "";
  const accProf = (username && state.accountProfiles && state.accountProfiles[username]) || {};
  const rawTitle = accProf.displayName || (warden && warden.name) || (prof && prof.name) || dName || (username ? "@" + username : "Member");
  const displayTitle = typeof cleanPublicDisplayName === "function" ? (cleanPublicDisplayName(rawTitle) || rawTitle) : rawTitle;
  const alliance = accProf.alliance || (warden && warden.alliance) || (prof && prof.alliance) || "";
  const col = typeof safeHexColor === "function" ? safeHexColor(aColors[alliance], "#e6b85c") : (aColors[alliance] || "#e6b85c");
  const rank = getAccountRank(username);
  const badgeText = warden
    ? `✦ ${alliance || warden.alliance} · ${warden.role}`
    : `✦ ${alliance || "Server 201"}${rank ? (rank === "R5" ? " · 👑 R5" : " · ⚔️ R4") : " · Member"}`;
  const customAvatar = accProf.avatar ? (typeof safeImgSrc === "function" ? safeImgSrc(accProf.avatar, "") : accProf.avatar) : "";
  const avatarSrc = customAvatar || (warden
    ? (typeof safeImgSrc === "function" ? safeImgSrc(warden.img, "./assets/hero-bg.jpg") : warden.img)
    : (prof && prof.cover ? (typeof safeImgSrc === "function" ? safeImgSrc(prof.cover.img, "./assets/hero-bg.jpg") : prof.cover.img) : ""));
  const photos = prof ? prof.photos : [];
  const totalLikes = prof ? prof.totalLikes : 0;
  const totalComments = prof ? prof.totalComments : 0;
  const curUserLower = (state.vipUser && state.vipUser.username) ? String(state.vipUser.username).toLowerCase() : "";
  const isSignedIn = typeof isLoggedIn === "function" && isLoggedIn();
  const isMine = Boolean(
    curUserLower && (
      (username && curUserLower === username) ||
      (warden && !linkedUser && curUserLower === String(warden.id || "").toLowerCase())
    )
  );
  const dutiesText = warden ? ((typeof getDynamicTranslated === "function" && getDynamicTranslated("", warden.duties)) || warden.duties) : "";
  const notesText = warden ? ((typeof getDynamicTranslated === "function" && getDynamicTranslated("", warden.notes)) || warden.notes) : "";
  const bioText = accProf.bio || ((!warden && prof && prof.bio) ? prof.bio : "");

  const isOwnerViewer = typeof isOwner === "function" && isOwner();
  const isSamProfile = typeof isSamIdentity === "function" && isSamIdentity(displayTitle, username);
  const photoLimit = getMemberPhotoLimit();
  const fmtSamRich = (raw) => {
    const safe = esc(raw);
    return isSamProfile ? safe.replace(/([\p{Extended_Pictographic}\uFE0F\u200D]+)/gu, '<span class="sam-emoji">$1</span>') : safe;
  };
  return `
  <div class="ig-profile-page ${isSamProfile ? "sam-profile-page" : ""}">
    <div class="ig-profile-topbar">
      <button type="button" class="btn ig-back-btn" onclick="navigate('${escJs(backRoute)}')">← Back</button>
      <div class="ig-profile-actions">
        ${isMine ? `<button type="button" class="btn" onclick="openEditMyProfileModal()">✏️ Edit Profile</button><button type="button" class="btn primary" ${photos.length >= photoLimit ? "disabled" : ""} onclick="openMemberGalleryModal()">${photos.length >= photoLimit ? (isOwnerViewer ? `Max ${photoLimit}` : "Limit Reached") : "➕ Add Photo"}</button>` : (!isSignedIn ? `<button type="button" class="btn gold" onclick="navigate('vip')">🔒 Sign In</button>` : "")}
      </div>
    </div>

    <div class="card ig-profile-page-head ${isSamProfile ? "sam-profile-head" : ""}" style="--ldr:${esc(col)};">
      <div class="ig-profile-avatar-col">
        ${avatarSrc
          ? `<img class="ig-profile-avatar-lg" src="${esc(avatarSrc)}" alt="${esc(displayTitle)}" style="border-color:${esc(col)};">`
          : `<div class="ig-profile-avatar-lg" style="display:grid;place-items:center;font-size:2.3rem;background:var(--bg-2);border-color:${esc(col)};">👤</div>`}
      </div>
      <div class="ig-profile-info-col">
        <div class="ig-profile-badges">
          <span class="leader-badge" style="--ldr:${esc(col)};">${esc(badgeText)}</span>
          ${username ? `<span class="chip notranslate" style="font-size:0.75rem;">@${esc(username)}</span>` : ""}
        </div>
        <h1 class="leader-name notranslate" style="margin:0.35rem 0 0.25rem;font-size:clamp(1.55rem,4.5vw,2.1rem);">${typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(displayTitle, username) : esc(displayTitle)}</h1>
        <div class="ig-profile-stats">
          <span><strong>${photos.length}</strong>${isOwnerViewer ? ` / ${photoLimit}` : ""} ${photos.length === 1 ? "Photo" : "Photos"}</span>
          <span>❤️ <strong>${totalLikes}</strong> Likes</span>
          <span>💬 <strong>${totalComments}</strong> Comments</span>
        </div>
        ${dutiesText ? `<p class="leader-duties" style="--ldr:${esc(col)};margin:0.65rem 0 0.45rem;">${fmtSamRich(dutiesText)}</p>` : ""}
        ${notesText ? `<p class="leader-notes" style="--ldr:${esc(col)};margin:0;">“${fmtSamRich(notesText)}”</p>` : ""}
        ${bioText ? `<p class="ig-profile-bio" style="margin:0.45rem 0 0;font-size:0.9rem;color:var(--text-dim);line-height:1.5;">${fmtSamRich(bioText)}</p>` : ""}
      </div>
    </div>

    <div class="${isSamProfile ? "sam-photos-shell" : ""}">
      <div class="section-head" style="margin-top:${isSamProfile ? "0" : "1.25rem"};">
        <div>
          <div class="kicker">GALLERY POSTS</div>
          <h2 style="margin:0.15rem 0 0;">📸 Photos (${photos.length}${isOwnerViewer ? ` / ${photoLimit}` : ""})</h2>
        </div>
      </div>

      ${photos.length ? `
        <div class="ig-grid ig-grid-page">
          ${photos.map(p => {
            const src = typeof safeImgSrc === "function" ? safeImgSrc(p.img, "./assets/hero-bg.jpg") : p.img;
            const lk = Array.isArray(p.likes) ? p.likes.length : 0;
            const cm = Array.isArray(p.comments) ? p.comments.length : 0;
            return `
            <button type="button" class="ig-tile" onclick="openMemberPostModal('${escJs(p.id)}')" aria-label="View photo post">
              <img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(p.description || displayTitle)}">
              ${p.isCover ? `<span class="ig-cover-badge">⭐ Cover</span>` : ""}
              ${(lk || cm) ? `<span class="ig-tile-meta">❤️${lk} 💬${cm}</span>` : ""}
            </button>`;
          }).join("")}
        </div>
      ` : `
        <div class="card ig-empty-card" style="text-align:center;padding:1.6rem 1.2rem;border-style:dashed;">
          ${warden && avatarSrc ? `<img src="${esc(avatarSrc)}" alt="${esc(displayTitle)}" style="width:100%;max-width:420px;max-height:420px;object-fit:cover;object-position:top center;border-radius:14px;border:2px solid ${esc(col)};margin:0 auto 0.9rem;display:block;">` : `<div style="font-size:1.8rem;margin-bottom:0.35rem;">📸</div>`}
          <p style="margin:0;font-size:0.9rem;color:var(--text-dim);">No gallery posts yet for <strong class="notranslate">${typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(displayTitle, username) : esc(displayTitle)}</strong>.</p>
          ${isMine ? `<div style="margin-top:0.8rem;"><button type="button" class="btn primary" onclick="openMemberGalleryModal()">➕ Upload First Photo</button></div>` : ""}
        </div>
      `}
    </div>
  </div>`;
}

function openMemberPostModal(id) {
  const m = (state.memberGallery || []).find(x => x && x.id === id);
  if (!m) return;
  const ownerKey = String(m.ownerUsername || m.name || m.id).trim().toLowerCase();
  const col = m.alliance === "HAV" ? "#36d6a0" : "#f5c451";
  const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(m.img, "./assets/hero-bg.jpg") : m.img;
  const curUserLower = (state.vipUser && state.vipUser.username) ? String(state.vipUser.username).toLowerCase() : "";
  const isSignedIn = typeof isLoggedIn === "function" && isLoggedIn();
  const isMine = Boolean(curUserLower && m.ownerUsername && String(m.ownerUsername).toLowerCase() === curUserLower);
  const canEdit = Boolean(isMine || (typeof isSamAdmin === "function" && isSamAdmin()));
  const canDel = Boolean(isMine || (typeof isOwner === "function" && isOwner()));
  const rank = getAccountRank(m.ownerUsername);
  const rankBadge = rank ? (rank === "R5" ? " · 👑 R5" : " · ⚔️ R4") : "";
  const likes = Array.isArray(m.likes) ? m.likes : [];
  const likedByMe = Boolean(curUserLower && likes.includes(curUserLower));
  const comments = Array.isArray(m.comments) ? m.comments : [];
  const isSamPost = typeof isSamIdentity === "function" && isSamIdentity(m.name, m.ownerUsername);
  const authorNameHtml = typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(m.name, m.ownerUsername) : esc(m.name);

  openModal(`
    <div class="${isSamPost ? "sam-post-modal" : ""}">
      ${uiModalHeader(`📸 <button type="button" class="ig-author-btn notranslate" style="font-size:inherit;" onclick="openProfileByIdentity('${escJs(m.ownerUsername || ownerKey)}','${escJs(m.name)}')">${authorNameHtml}</button>`)}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.45rem;flex-wrap:wrap;margin-bottom:0.65rem;">
        <button type="button" class="btn" style="padding:0.32rem 0.7rem;font-size:0.78rem;" onclick="openProfileByIdentity('${escJs(m.ownerUsername || ownerKey)}','${escJs(m.name)}')">← View Profile &amp; All Photos</button>
        <span class="leader-badge" style="--ldr:${esc(col)};">✦ ${esc(m.alliance)}${rankBadge}</span>
      </div>
      <div class="ig-post-stage">
        <img class="ig-post-img" src="${esc(imgSrc)}" alt="${esc(m.description || m.name)}" style="border-color:${esc(col)};">
      </div>
      <div class="ig-actions-row">
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          <button type="button" class="btn ${likedByMe ? "gold" : ""}" style="padding:0.36rem 0.75rem;font-size:0.82rem;" onclick="toggleMemberPhotoLike('${escJs(m.id)}')">${likedByMe ? "❤️" : "🤍"} ${likes.length} ${likes.length === 1 ? "Like" : "Likes"}</button>
          <span class="chip" style="font-size:0.76rem;">💬 ${comments.length} ${comments.length === 1 ? "Comment" : "Comments"}</span>
          ${m.createdAt ? `<span style="font-size:0.74rem;color:var(--text-muted);">${esc(m.createdAt)}</span>` : ""}
        </div>
        <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
          ${canEdit && !m.isCover ? `<button type="button" class="btn gold" style="padding:0.32rem 0.65rem;font-size:0.76rem;" onclick="setMemberCoverPhoto('${escJs(m.id)}')">⭐ Set as Cover</button>` : (m.isCover ? `<span class="chip gold" style="font-size:0.72rem;">⭐ Cover Photo</span>` : "")}
          ${canEdit ? `<button type="button" class="btn" style="padding:0.32rem 0.62rem;font-size:0.76rem;" onclick="openMemberGalleryModal('${escJs(m.id)}')">✏️ Edit</button>` : ""}
          ${canDel ? `<button type="button" class="btn danger" style="padding:0.32rem 0.62rem;font-size:0.76rem;" onclick="deleteMemberGalleryItem('${escJs(m.id)}')">🗑️</button>` : ""}
        </div>
      </div>
      ${m.description ? `<p class="leader-duties" style="margin:0 0 0.75rem;">${esc(m.description)}</p>` : ""}
      <div class="ig-comments" id="ig-comments-box">
        ${comments.length ? comments.map(c => {
          const canDelC = Boolean(
            (curUserLower && String(c.username || "").toLowerCase() === curUserLower) ||
            isMine ||
            (typeof isOwner === "function" && isOwner())
          );
          const cClean = typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(c.author || c.username || "Member") : (c.author || c.username || "Member");
          const cDisplay = typeof formatCommentAuthorTag === "function" ? formatCommentAuthorTag(c.author || c.username, c.alliance, c.username) : cClean;
          return `
          <div class="ig-comment-row">
            <div style="min-width:0;flex:1;">
              <button type="button" class="ig-author-btn notranslate" onclick="openProfileByIdentity('${escJs(c.username || "")}','${escJs(cClean)}')">${typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(cDisplay, c.username) : esc(cDisplay)}</button>
              <span style="color:var(--text-dim);margin-left:0.35rem;word-break:break-word;">${esc(c.text)}</span>
              ${c.createdAt ? `<div style="font-size:0.68rem;color:var(--text-muted);margin-top:0.12rem;">${esc(c.createdAt)}</div>` : ""}
            </div>
            ${canDelC ? `<button type="button" class="btn danger" style="padding:0.14rem 0.42rem;font-size:0.68rem;min-height:26px;" onclick="deleteMemberPhotoComment('${escJs(m.id)}','${escJs(c.id)}')" aria-label="Delete comment">✕</button>` : ""}
          </div>`;
        }).join("") : `<div style="font-size:0.82rem;color:var(--text-muted);text-align:center;padding:0.35rem 0;">No comments yet — be the first to drop a comment!</div>`}
      </div>
      ${isSignedIn ? `
        <form class="ig-comment-form" onsubmit="submitMemberPhotoComment(event,'${escJs(m.id)}')">
          <input id="ig-comment-inp" class="input" type="text" maxlength="240" required placeholder="Write a comment..." style="flex:1;">
          <button type="submit" class="btn primary" style="padding:0.5rem 0.9rem;">Post</button>
        </form>
      ` : `<div style="text-align:center;margin-bottom:0.4rem;"><button type="button" class="btn gold" style="font-size:0.8rem;" onclick="closeModal();navigate('vip')">🔒 Sign in to Like &amp; Comment</button></div>`}
      <div class="modal-actions" style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:0.7rem;">
        <button type="button" class="btn" onclick="openMemberProfileModal('${escJs(ownerKey)}')">← Profile</button>
        <button type="button" class="btn primary" onclick="closeModal()">${esc(t("common.close"))}</button>
      </div>
    </div>
  `);
}

function openMemberGalleryDetail(id) {
  openMemberPostModal(id);
}

async function toggleMemberPhotoLike(id, keepInFeed) {
  if (!(typeof isLoggedIn === "function" && isLoggedIn())) {
    toast("🔒 Please sign in to like photos.");
    return;
  }
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const res = await apiInteractMemberGallery({ id, action: "like" });
    if (!res || !res.ok) { toast("⚠️ " + ((res && res.error) || "Could not update like.")); return; }
    if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
  } else {
    const uname = String((state.vipUser && state.vipUser.username) || "member").toLowerCase();
    const m = (state.memberGallery || []).find(x => x && x.id === id);
    if (!m) return;
    const likes = Array.isArray(m.likes) ? m.likes.slice() : [];
    const likeMeta = (m.likeMeta && typeof m.likeMeta === "object" && !Array.isArray(m.likeMeta)) ? Object.assign({}, m.likeMeta) : {};
    const idx = likes.indexOf(uname);
    if (idx >= 0) {
      likes.splice(idx, 1);
      delete likeMeta[uname];
    } else {
      likes.push(uname);
      const cleanName = typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName((state.vipUser && state.vipUser.name) || uname) : uname;
      const al = typeof getUserProfileAlliance === "function" ? getUserProfileAlliance(uname) : "";
      likeMeta[uname] = { at: new Date().toISOString(), name: cleanName, alliance: al };
    }
    m.likes = likes;
    m.likeMeta = likeMeta;
  }
  saveState();
  render();
  if (!keepInFeed) openMemberPostModal(id);
}

async function submitMemberPhotoComment(e, id) {
  e.preventDefault();
  if (!(typeof isLoggedIn === "function" && isLoggedIn())) {
    toast("🔒 Please sign in to comment.");
    return;
  }
  const inp = document.getElementById("ig-comment-inp");
  const text = inp ? inp.value.trim().slice(0, 240) : "";
  if (!text) return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const res = await apiInteractMemberGallery({ id, action: "comment", text });
    if (!res || !res.ok) { toast("⚠️ " + ((res && res.error) || "Could not post comment.")); return; }
    if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
  } else {
    const m = (state.memberGallery || []).find(x => x && x.id === id);
    if (!m) return;
    const user = state.vipUser || {};
    const comments = Array.isArray(m.comments) ? m.comments.slice() : [];
    const uKey = String(user.username || "member").toLowerCase();
    comments.push({
      id: "c-" + Date.now(),
      username: uKey,
      author: typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(user.name || user.username || "Member") : String(user.name || user.username || "Member").replace(/\s*\([^)]*\)\s*$/, "").trim(),
      alliance: typeof getUserProfileAlliance === "function" ? getUserProfileAlliance(uKey) : (user.alliance || ""),
      text,
      createdAt: new Date().toISOString().slice(0, 10),
      at: new Date().toISOString()
    });
    m.comments = comments.slice(-50);
  }
  saveState();
  openMemberPostModal(id);
}

async function deleteMemberPhotoComment(id, commentId, keepInPlace) {
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const res = await apiInteractMemberGallery({ id, action: "delete_comment", commentId });
    if (!res || !res.ok) { toast("⚠️ " + ((res && res.error) || "Could not delete comment.")); return; }
    if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
  } else {
    const m = (state.memberGallery || []).find(x => x && x.id === id);
    if (m && Array.isArray(m.comments)) m.comments = m.comments.filter(c => c && c.id !== commentId);
  }
  saveState();
  if (keepInPlace) { toast("🗑️ Photo comment removed."); render(); return; }
  openMemberPostModal(id);
}

async function setMemberCoverPhoto(id) {
  const m = (state.memberGallery || []).find(x => x && x.id === id);
  if (!m) return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const res = await apiUpdateMemberGallery(id, { isCover: true });
    if (!res || !res.ok) { toast("⚠️ " + ((res && res.error) || "Could not update cover photo.")); return; }
    if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
  } else {
    const ownerKey = String(m.ownerUsername || "").toLowerCase();
    (state.memberGallery || []).forEach(x => {
      if (x && String(x.ownerUsername || "").toLowerCase() === ownerKey) x.isCover = (x.id === id);
    });
  }
  saveState();
  render();
  openMemberPostModal(id);
  toast("⭐ Updated as your top Gallery Cover Photo!");
}

function openMemberGalleryModal(editId) {
  if (!(typeof isLoggedIn === "function" && isLoggedIn())) {
    toast("🔒 Please sign in first to upload your gallery photo.");
    navigate("vip");
    return;
  }
  const existing = editId ? (state.memberGallery || []).find(x => x && x.id === editId) : null;
  const user = state.vipUser || {};
  const unameLower = String(user.username || "").toLowerCase();
  const ownCount = unameLower ? (state.memberGallery || []).filter(x => x && String(x.ownerUsername || "").toLowerCase() === unameLower).length : 0;
  const isOwnerViewer = typeof isOwner === "function" && isOwner();
  const photoLimit = getMemberPhotoLimit();
  if (!existing && ownCount >= photoLimit) {
    toast(isOwnerViewer ? `⚠️ You've reached the ${photoLimit}-picture limit. Delete an older photo to add a new one.` : "⚠️ Photo upload limit reached. Delete an older photo to add a new one.");
    return;
  }
  const defaultName = existing ? existing.name : (typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(user.name || user.username || "") : String(user.name || user.username || "").replace(/\s*\([^)]*\)\s*$/, "").trim());
  const profileAl = (typeof getUserProfileAlliance === "function" ? getUserProfileAlliance(unameLower) : "") || (existing && existing.alliance) || (user.alliance || "HAV");
  const curImg = existing ? existing.img : "";
  const defaultCover = existing ? Boolean(existing.isCover) : ownCount === 0;
  openModal(`
    ${uiModalHeader(existing ? "✏️ Edit Photo Post" : (isOwnerViewer ? `📸 Add Gallery Photo (${ownCount}/${photoLimit})` : "📸 Add Gallery Photo"))}
    <form id="member-gal-form" style="display:flex;flex-direction:column;gap:0.85rem;">
      <div>
        <label for="mg-name-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.3rem;">Your Name / In-Game Name</label>
        <input id="mg-name-inp" class="input" type="text" maxlength="60" required placeholder="Enter your display name" value="${esc(defaultName)}">
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;padding:0.55rem 0.75rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);font-size:0.82rem;">
        <span style="color:var(--text-dim);">Alliance (from your profile)</span>
        <span class="chip gold notranslate" style="font-size:0.76rem;">🛡️ ${esc(profileAl)}</span>
        <input id="mg-alliance-val" type="hidden" value="${esc(profileAl)}">
      </div>
      <div>
        <label for="mg-desc-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.3rem;">Caption / Bio</label>
        <textarea id="mg-desc-inp" class="textarea" rows="3" maxlength="320" placeholder="Add a caption for this post or a line about yourself...">${esc(existing ? (existing.description || "") : "")}</textarea>
      </div>
      <div>
        <label for="mg-file-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.3rem;">${existing ? "Change Picture (optional)" : "Upload Your Picture"}</label>
        <input id="mg-file-inp" class="input" type="file" accept="image/png,image/jpeg,image/webp,image/gif">
        <input id="mg-img-val" type="hidden" value="${esc(curImg)}">
        <div id="mg-upload-status" style="font-size:0.78rem;color:var(--gold-soft);margin-top:0.3rem;"></div>
        <img id="mg-img-preview" src="${curImg ? esc(curImg) : ""}" alt="Preview" style="display:${curImg ? "block" : "none"};width:100%;max-height:220px;object-fit:contain;background:#090b10;border-radius:12px;border:1px solid var(--border);margin-top:0.5rem;">
      </div>
      <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.84rem;color:var(--gold-soft);cursor:pointer;">
        <input id="mg-cover-inp" type="checkbox" ${defaultCover ? "checked" : ""}>
        <span>⭐ Use as my top Cover Photo in the Member Gallery</span>
      </label>
      <div class="modal-actions" style="display:flex;justify-content:flex-end;gap:0.5rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${existing ? "Save Changes" : "Publish Photo"}</button>
      </div>
    </form>
  `);
  const fileInp = document.getElementById("mg-file-inp");
  const imgVal = document.getElementById("mg-img-val");
  const prevImg = document.getElementById("mg-img-preview");
  const statusEl = document.getElementById("mg-upload-status");
  if (fileInp) {
    fileInp.onchange = () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      uploadImageSmart(f, {
        memberUpload: true,
        folder: "members",
        maxDim: 1200,
        quality: 0.84,
        onStatus: (msg) => { if (statusEl) statusEl.textContent = msg; },
        onDone: (url) => {
          if (imgVal) imgVal.value = url;
          if (prevImg) { prevImg.src = url; prevImg.style.display = "block"; }
        }
      });
    };
  }
  const form = document.getElementById("member-gal-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById("mg-name-inp").value.trim().slice(0, 60);
      const allianceEl = document.getElementById("mg-alliance-val");
      const alliance = String((allianceEl && allianceEl.value) || profileAl || "HAV").trim().slice(0, 12);
      const description = document.getElementById("mg-desc-inp").value.trim().slice(0, 320);
      const img = (imgVal ? imgVal.value : "").trim();
      const isCover = Boolean(document.getElementById("mg-cover-inp") && document.getElementById("mg-cover-inp").checked);
      if (!name) { toast("⚠️ Please enter your name."); return; }
      if (!img) { toast("⚠️ Please upload a picture first."); return; }

      if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
        const res = existing
          ? await apiUpdateMemberGallery(existing.id, { name, alliance, description, img, isCover })
          : await apiCreateMemberGallery({ name, alliance, description, img, isCover });
        if (!res || !res.ok) {
          toast("⚠️ " + ((res && res.error) || "Could not save your gallery photo. Please try again."));
          return;
        }
        if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
        saveState();
      } else {
        const today = new Date().toISOString().slice(0, 10);
        const list = Array.isArray(state.memberGallery) ? state.memberGallery.slice() : [];
        const uname = String((state.vipUser && state.vipUser.username) || "member").toLowerCase();
        if (isCover) {
          list.forEach(x => { if (x && String(x.ownerUsername || "").toLowerCase() === uname) x.isCover = false; });
        }
        if (existing) {
          const idx = list.findIndex(x => x && x.id === existing.id);
          if (idx !== -1) list[idx] = Object.assign({}, list[idx], { name, alliance, description, img, isCover: isCover || Boolean(list[idx].isCover), updatedAt: today });
        } else {
          list.unshift({ id: "mg-" + Date.now(), ownerUsername: uname, name, alliance, description, img, isCover, likes: [], comments: [], createdAt: today, updatedAt: today });
        }
        state.memberGallery = list;
        saveState();
      }
      closeModal(true);
      ui.galleryTab = "members";
      render();
      toast(existing ? "✅ Photo post updated!" : "✅ Photo published to your gallery!");
    };
  }
}

async function deleteMemberGalleryItem(id) {
  const m = (state.memberGallery || []).find(x => x && x.id === id);
  if (!m) return;
  const ownerKey = String(m.ownerUsername || m.name || m.id).trim().toLowerCase();
  const confirmed = typeof openConfirm === "function"
    ? await new Promise(res => openConfirm({ title: "Remove Photo?", message: `Delete this photo from ${m.name}'s gallery?`, confirmLabel: "Delete", danger: true, onConfirm: () => res(true), onCancel: () => res(false) }))
    : true;
  if (!confirmed) return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
    const res = await apiDeleteMemberGallery(id);
    if (!res || !res.ok) {
      toast("⚠️ " + ((res && res.error) || "Could not remove photo."));
      return;
    }
    if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
    else state.memberGallery = (state.memberGallery || []).filter(x => x && x.id !== id);
  } else {
    state.memberGallery = (state.memberGallery || []).filter(x => x && x.id !== id);
  }
  saveState();
  closeModal(true);
  render();
  const remaining = (state.memberGallery || []).some(x => x && String(x.ownerUsername || x.name || x.id).trim().toLowerCase() === ownerKey);
  if (remaining) openMemberProfileModal(ownerKey);
  toast("🗑️ Photo removed from Member Gallery.");
}

// --- Self-Profile Editor (Name, Profile Picture, Alliance, Bio, Server — Game ID stays permanent) ---
function openEditMyProfileModal() {
  if (!(typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username)) {
    toast("🔒 Please sign in first to edit your profile.");
    navigate("vip");
    return;
  }
  const uKey = String(state.vipUser.username || "").trim().toLowerCase();
  const accProf = (state.accountProfiles && state.accountProfiles[uKey]) || {};
  const curName = accProf.displayName || (typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(state.vipUser.name || uKey) : (state.vipUser.name || uKey));
  const curAlliance = accProf.alliance || state.vipUser.alliance || "HAV";
  const curBio = accProf.bio || "";
  const curServer = accProf.server || accProf.serverNo || "201";
  const curAvatar = accProf.avatar || "";
  const gameId = accProf.gameId || state.vipUser.gameId || "";
  const allianceOpts = ["HAV", "SoA", "ROF", "NBD", "201"];
  if (curAlliance && !allianceOpts.includes(curAlliance)) allianceOpts.unshift(curAlliance);

  openModal(`
    ${uiModalHeader("✏️ Edit My Profile")}
    <form id="edit-profile-form" style="display:flex;flex-direction:column;gap:0.8rem;">
      <div style="display:flex;align-items:center;gap:0.85rem;padding:0.65rem 0.8rem;border-radius:12px;background:var(--bg-2);border:1px solid var(--border);">
        <img id="ep-avatar-preview" src="${curAvatar ? esc(curAvatar) : ""}" alt="Avatar" style="display:${curAvatar ? "block" : "none"};width:62px;height:62px;border-radius:50%;object-fit:cover;border:2px solid var(--gold);flex-shrink:0;">
        <div id="ep-avatar-fallback" style="display:${curAvatar ? "none" : "grid"};place-items:center;width:62px;height:62px;border-radius:50%;background:var(--bg-1);border:2px solid var(--border);font-size:1.6rem;flex-shrink:0;">👤</div>
        <div style="flex:1;min-width:0;">
          <label for="ep-avatar-file" style="display:block;font-size:0.8rem;font-weight:700;color:var(--text);margin-bottom:0.25rem;">Profile Picture</label>
          <input id="ep-avatar-file" class="input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" style="padding:0.35rem;font-size:0.78rem;">
          <input id="ep-avatar-val" type="hidden" value="${esc(curAvatar)}">
          <div id="ep-avatar-status" style="font-size:0.74rem;color:var(--gold-soft);margin-top:0.25rem;"></div>
        </div>
      </div>
      <div>
        <label for="ep-name-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.25rem;">Display Name / In-Game Name *</label>
        <input id="ep-name-inp" class="input" type="text" maxlength="60" minlength="2" required value="${esc(curName)}" placeholder="Your name">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem;">
        <div>
          <label for="ep-al-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.25rem;">Alliance</label>
          <select id="ep-al-inp" class="select">
            ${allianceOpts.map(a => `<option value="${esc(a)}" ${curAlliance === a ? "selected" : ""}>${esc(a)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label for="ep-srv-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.25rem;">Server #</label>
          <input id="ep-srv-inp" class="input" type="text" maxlength="24" value="${esc(curServer)}" placeholder="201">
        </div>
      </div>
      <div>
        <label for="ep-bio-inp" style="display:block;font-size:0.8rem;color:var(--text-dim);margin-bottom:0.25rem;">Bio / Status</label>
        <textarea id="ep-bio-inp" class="textarea" rows="2" maxlength="240" placeholder="Write a short bio for your profile...">${esc(curBio)}</textarea>
      </div>
      ${gameId ? `<div style="display:flex;align-items:center;justify-content:space-between;padding:0.5rem 0.75rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);font-size:0.8rem;"><span style="color:var(--text-muted);">🪪 Permanent Game ID (locked)</span><strong class="notranslate" style="color:var(--gold-soft);">${esc(gameId)}</strong></div>` : ""}
      <div class="modal-actions" style="display:flex;justify-content:flex-end;gap:0.5rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Profile</button>
      </div>
    </form>
  `);

  const fileInp = document.getElementById("ep-avatar-file");
  const valInp = document.getElementById("ep-avatar-val");
  const prevImg = document.getElementById("ep-avatar-preview");
  const fbEl = document.getElementById("ep-avatar-fallback");
  const stEl = document.getElementById("ep-avatar-status");
  if (fileInp) {
    fileInp.onchange = () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      uploadImageSmart(f, {
        memberUpload: true,
        folder: "members",
        maxDim: 512,
        quality: 0.85,
        onStatus: (msg) => { if (stEl) stEl.textContent = msg; },
        onDone: (url) => {
          if (valInp) valInp.value = url;
          if (prevImg) { prevImg.src = url; prevImg.style.display = "block"; }
          if (fbEl) fbEl.style.display = "none";
        }
      });
    };
  }
  const form = document.getElementById("edit-profile-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const displayName = String((document.getElementById("ep-name-inp") || {}).value || "").trim().slice(0, 60);
      const alliance = String((document.getElementById("ep-al-inp") || {}).value || "HAV").trim().slice(0, 12);
      const server = String((document.getElementById("ep-srv-inp") || {}).value || "201").trim().slice(0, 24);
      const bio = String((document.getElementById("ep-bio-inp") || {}).value || "").trim().slice(0, 240);
      const avatar = String((valInp && valInp.value) || "").trim();
      if (displayName.length < 2) { toast("⚠️ Display name must be at least 2 characters."); return; }
      if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession()) {
        const res = await apiUpdateMemberProfile({ displayName, alliance, server, bio, avatar });
        if (!res || !res.ok) {
          toast("⚠️ " + ((res && res.error) || "Could not save profile."));
          return;
        }
        if (res.accountProfiles) state.accountProfiles = res.accountProfiles;
        if (Array.isArray(res.memberGallery)) state.memberGallery = res.memberGallery;
      } else {
        state.accountProfiles = state.accountProfiles || {};
        state.accountProfiles[uKey] = Object.assign({}, state.accountProfiles[uKey] || {}, { displayName, alliance, server, bio, avatar });
        if (Array.isArray(state.memberGallery)) {
          state.memberGallery.forEach(item => {
            if (item && String(item.ownerUsername || "").toLowerCase() === uKey) {
              item.name = displayName;
              item.alliance = alliance;
            }
          });
        }
      }
      if (state.vipUser) {
        state.vipUser.name = displayName;
        state.vipUser.alliance = alliance;
      }
      saveState();
      closeModal(true);
      render();
      toast("✅ Profile updated & synced online!");
    };
  }
}

// Gallery Poster Modals & Submission (extracted verbatim from roster-community.js — Phase 5D)
function openSuggestPosterModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  window._memberPosterData = "";
  openModal(`
    <h3>${hasPerm("gallery") ? "🖼️ Add Gallery Poster / Meme" : "📩 Suggest Poster / Meme for Approval"}</h3>
    <form onsubmit="submitMemberPoster(event)">
      <label class="field-label">Poster Title *</label>
      <input class="input" name="title" required placeholder="e.g. Server 201 War Banner">
      <label class="field-label">Image URL (https://...)</label>
      <input class="input" name="imgUrl" placeholder="Paste image link OR upload a file below">
      <label class="field-label">Or Upload Image File</label>
      <input type="file" accept="image/*" class="input" onchange="handleMemberPosterFile(event)">
      <div style="margin-top:0.9rem;display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${hasPerm("gallery") ? "Publish Poster" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function handleMemberPosterFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  uploadImageSmart(f, {
    maxDim: 1280,
    quality: 0.84,
    folder: "posters",
    allowR2: typeof hasPerm === "function" && hasPerm("gallery"),
    onDone: (src, info) => {
      window._memberPosterData = src;
      toast(`📁 Image ready (${info})!`);
    }
  });
}
function submitMemberPoster(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim();
  if (!title) { toast("Poster title is required."); return; }
  const src = String(fd.get("imgUrl") || "").trim() || window._memberPosterData || "";
  if (!src) { toast("Paste an image URL or upload an image file first."); return; }
  if (typeof isSafeImageUrl === "function" && !isSafeImageUrl(src)) { toast("Please upload a valid image or paste an http(s):// image URL."); return; }
  const poster = { id: "gx-" + Date.now(), title, img: src };
  window._memberPosterData = "";
  closeModal();
  submitToQueue("gallery", poster, "gallery", () => {
    state.galleryExtra = state.galleryExtra || [];
    state.galleryExtra.unshift(poster);
    logAudit("Published gallery poster", title.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("galleryExtra");
    toast("🖼️ Poster published to Gallery!");
    render();
  });
}

function openPosterModal() { openFeaturedPosterModal("WANTED: New Inmates — Server 201", "./assets/bloomin-poster.jpg"); }
function openOmarPosterModal() { openFeaturedPosterModal("👑 OMAR: The 'NO' King — SoA Alliance R5", "./assets/omar-poster.jpg"); }
function openSamPosterModal() { openFeaturedPosterModal("🙄 SAM: Lazy & Cute — ROF R5", "./assets/sam-poster.jpg"); }
function openSqueakPosterModal() { openFeaturedPosterModal("⚔️ SQUEAK: Never Bow Down — NBD R5", "./assets/squeak-poster.jpg"); }
