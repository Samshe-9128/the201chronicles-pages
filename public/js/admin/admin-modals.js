// Admin Edit Modals & Confirmation Helpers (extracted verbatim from features/recovery.js & features/admin-core.js — Phase 6B)
async function confirmAdminDelete(label, fn) {
  const confirmed = await uiConfirmModal({
    title: "Confirm Deletion",
    message: `Delete ${label}? This cannot be undone.`,
    confirmText: "Delete",
    cancelText: "Cancel",
    danger: true
  });
  if (!confirmed) return;
  if (typeof fn === "function") fn();
}

function openEditWardenModal(id) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const w = getWardens().find(x => x.id === id);
  if (!w) return;
  openModal(`
    <h3>✏️ Edit Warden — ${esc(w.name)}</h3>
    <form onsubmit="adminSaveWarden(event,'${escJs(w.id)}')">
      <label class="field-label">Warden Name *</label>
      <input class="input" name="name" value="${esc(w.name)}" required>
      <label class="field-label">Role</label>
      <input class="input" name="role" value="${esc(w.role)}">
      <label class="field-label">Official Duties</label>
      <input class="input" name="duties" value="${esc(w.duties)}">
      <label class="field-label">Fun Case Notes</label>
      <textarea class="textarea" name="notes">${esc(w.notes)}</textarea>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;flex-wrap:wrap;">
        <button type="button" class="btn" onclick="openInlineImageEditor('warden-${escJs(w.id)}','${escJs(w.img)}')">🖼️ Change Photo</button>
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Warden</button>
      </div>
    </form>
  `);
}

let _pendingEditPosterImg = "";
function handleEditPosterFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  uploadImageSmart(f, {
    maxDim: 1280,
    quality: 0.84,
    folder: "posters",
    onDone: (src, info) => {
      _pendingEditPosterImg = src;
      const pv = document.getElementById("edit-poster-preview");
      if (pv) pv.src = _pendingEditPosterImg;
      toast(`📁 Ready (${info}) — click Save Poster!`);
    }
  });
}

function openEditGalleryPosterModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const g = (state.galleryExtra || [])[idx];
  if (!g) return;
  _pendingEditPosterImg = "";
  openModal(`
    <h3>✏️ Edit Gallery Poster</h3>
    <div style="text-align:center;margin:0.65rem 0;">
      <img id="edit-poster-preview" decoding="async" src="${esc(g.img)}" style="max-height:170px;max-width:100%;border-radius:12px;border:1px solid var(--border-accent);">
    </div>
    <form onsubmit="saveEditGalleryPoster(event,${idx})">
      <label class="field-label">Poster Title *</label>
      <input class="input" name="title" value="${esc(g.title)}" required>
      <label class="field-label">Replace Image (Upload from device)</label>
      <label class="btn" style="cursor:pointer;margin-bottom:0.4rem;">📁 Choose New Image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none;" onchange="handleEditPosterFile(event)"></label>
      <label class="field-label">Or Paste Image URL</label>
      <input class="input" name="imgUrl" placeholder="Leave blank to keep current image">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Poster</button>
      </div>
    </form>
  `);
}

async function saveEditGalleryPoster(e, idx) {
  e.preventDefault();
  if (!isSamAdmin()) return;
  const g = (state.galleryExtra || [])[idx];
  if (!g) return;
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim();
  if (!title) { toast("Poster title is required."); return; }
  const url = String(fd.get("imgUrl") || "").trim();
  if (url && typeof isSafeImageUrl === "function" && !isSafeImageUrl(url)) { toast("Please enter a valid http(s):// or relative image URL."); return; }
  const prevImg = g.img || "";
  g.title = title;
  if (url) g.img = url;
  else if (_pendingEditPosterImg) g.img = _pendingEditPosterImg;
  _pendingEditPosterImg = "";
  saveState();
  const saved = typeof syncKV === "function" ? await syncKV("galleryExtra") : true;
  if (saved && isOwner() && prevImg && prevImg !== g.img && prevImg.startsWith("/api/media/") && typeof apiDeleteMedia === "function") {
    apiDeleteMedia(prevImg);
  }
  closeModal(); toast("🖼️ Poster updated!"); render();
}


let _pendingSwapImg = "";
function openInlineImageEditor(key, currentSrc) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  _pendingSwapImg = "";
  openModal(`
    <span class="chip">🖼️ Visual Image Swapper</span>
    <h3 style="margin-top:0.45rem;">Replace Image (${esc(key)})</h3>
    <div style="text-align:center;margin:0.75rem 0;">
      <img id="swap-preview" decoding="async" src="${esc(currentSrc)}" style="max-height:170px;max-width:100%;border-radius:12px;border:1px solid var(--border-accent);">
    </div>
    <form onsubmit="saveInlineImage(event,'${escJs(key)}')">
      <label class="field-label">Option 1: Upload from device</label>
      <label class="btn" style="cursor:pointer;margin-bottom:0.5rem;">📁 Choose New Image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none;" onchange="handleSwapFile(event,'${escJs(key)}')"></label>
      <div id="swap-img-status" style="font-size:0.74rem;color:var(--mint);margin-bottom:0.35rem;"></div>
      <label class="field-label">Option 2: Paste Image URL</label>
      <input class="input" name="url" placeholder="https://...">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="resetInlineImage('${escJs(key)}')">Reset Default</button>
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Image</button>
      </div>
    </form>
  `);
}
function handleSwapFile(e, key) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const st = document.getElementById("swap-img-status");
  const folder = String(key || "").startsWith("warden-") ? "wardens" : "inline";
  uploadImageSmart(f, {
    maxDim: 1280,
    quality: 0.84,
    folder,
    onStatus: (msg) => { if (st) st.textContent = msg; },
    onDone: (src, info) => {
      _pendingSwapImg = src;
      const pv = document.getElementById("swap-preview");
      if (pv) pv.src = _pendingSwapImg;
      if (st) st.textContent = "Ready (" + info + ")";
      toast(`Image ready (${info}) — click Save Image!`);
    }
  });
}
async function saveInlineImage(e, key) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const url = String(new FormData(e.target).get("url") || "").trim();
  const src = url || _pendingSwapImg;
  if (!src) { toast("Upload a file or paste an image URL first."); return; }
  if (typeof isSafeImageUrl === "function" && !isSafeImageUrl(src)) { toast("Please upload a valid image or paste an http(s):// image URL."); return; }
  state.liveImages = state.liveImages || {};
  const prevSrc = state.liveImages[key] || "";
  state.liveImages[key] = src;
  logAudit(`Swapped image: ${key}`, src.startsWith("/api/media/") ? src : (url ? url.slice(0, 80) : "Uploaded image"), "edit");
  saveState();
  const saved = typeof syncKV === "function" ? await syncKV("liveImages") : true;
  if (saved && prevSrc && prevSrc !== src && prevSrc.startsWith("/api/media/") && typeof apiDeleteMedia === "function") {
    apiDeleteMedia(prevSrc);
  }
  applyLiveSpriteImages();
  closeModal(); toast("🖼️ Image swapped live!"); render();
}
async function resetInlineImage(key) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const prevSrc = (state.liveImages && state.liveImages[key]) || "";
  if (state.liveImages) delete state.liveImages[key];
  logAudit(`Reset inline image: ${key}`, "Restored default", "edit");
  saveState();
  const saved = typeof syncKV === "function" ? await syncKV("liveImages") : true;
  if (saved && prevSrc && prevSrc.startsWith("/api/media/") && typeof apiDeleteMedia === "function") {
    apiDeleteMedia(prevSrc);
  }
  applyLiveSpriteImages();
  closeModal(); toast("Restored default image."); render();
}

let _draftWhack = "", _draftMem = [];
function uploadGameTilePNG(slot, e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  uploadImageSmart(f, {
    maxDim: 128,
    quality: 1,
    squarePng: true,
    folder: "game",
    onDone: (src, info) => {
      if (slot === "whack") {
        _draftWhack = src;
        const pv = document.getElementById("ge-pv-whack");
        if (pv) pv.innerHTML = renderGameToken(src);
        const inp = document.getElementById("ge-in-whack");
        if (inp) inp.value = "[Custom PNG uploaded]";
      } else {
        _draftMem[slot] = src;
        const pv = document.getElementById("ge-pv-mem-" + slot);
        if (pv) pv.innerHTML = renderGameToken(src);
        const inp = document.getElementById("ge-in-mem-" + slot);
        if (inp) inp.value = "[PNG]";
      }
      toast(`🖼️ PNG ready (${info}) — click Save Visuals!`);
    }
  });
}
function openEmojiEditor() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const ge = state.gameEmojis || {};
  _draftWhack = ge.whack || "😈";
  _draftMem = (ge.memory && ge.memory.length === 6) ? [...ge.memory] : ["👑","🦆","⚔️","🐉","🛡️","🐺"];
  openModal(`
    <span class="chip">🎨 Game Emojis, PNG Photos &amp; Sprites</span>
    <h3 style="margin-top:0.45rem;">Customize Game Visuals</h3>
    <p style="font-size:0.8rem;color:var(--text-muted);margin:0 0 0.75rem;">Use any emoji OR upload a transparent PNG / GIF for Duck Hunt, Hero Memory Match, Ducky, or BOD!</p>
    <form onsubmit="saveGameEmojis(event)">
      <div style="display:flex;align-items:center;gap:0.65rem;padding:0.65rem;border-radius:12px;background:var(--bg-2);border:1px solid var(--border);margin-bottom:0.75rem;">
        <div id="ge-pv-whack" style="width:46px;height:46px;display:grid;place-items:center;border-radius:10px;background:var(--bg-1);font-size:1.5rem;flex-shrink:0;">${renderGameToken(_draftWhack)}</div>
        <div style="flex:1;">
          <label class="field-label" style="margin-top:0;">Duck Hunt Target (Optional custom PNG/GIF)</label>
          <input id="ge-in-whack" class="input" name="whack" value="${isImgToken(_draftWhack) ? "[Custom PNG uploaded]" : esc(_draftWhack)}" oninput="_draftWhack=this.value;document.getElementById('ge-pv-whack').innerHTML=renderGameToken(this.value);">
        </div>
        <label class="btn gold" style="cursor:pointer;padding:0.4rem 0.65rem;font-size:0.76rem;">📁 PNG<input type="file" accept="image/*" style="display:none;" onchange="uploadGameTilePNG('whack',event)"></label>
      </div>

      <label class="field-label">Hero Memory Match — 6 Tiles (Emoji or Upload PNG per tile)</label>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:0.45rem;margin-bottom:0.75rem;">
        ${_draftMem.map((val, i) => `
          <div style="display:flex;align-items:center;gap:0.35rem;padding:0.4rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);">
            <div id="ge-pv-mem-${i}" style="width:34px;height:34px;display:grid;place-items:center;border-radius:8px;background:var(--bg-1);font-size:1.15rem;flex-shrink:0;">${renderGameToken(val)}</div>
            <input id="ge-in-mem-${i}" class="input" style="padding:0.3rem 0.4rem;font-size:0.8rem;" value="${isImgToken(val) ? "[PNG]" : esc(val)}" oninput="_draftMem[${i}]=this.value;document.getElementById('ge-pv-mem-${i}').innerHTML=renderGameToken(this.value);">
            <label class="btn" style="cursor:pointer;padding:0.25rem 0.4rem;font-size:0.7rem;" title="Upload PNG">📁<input type="file" accept="image/*" style="display:none;" onchange="uploadGameTilePNG(${i},event)"></label>
          </div>`).join("")}
      </div>

      <div class="grid-2" style="gap:0.55rem;">
        <div><label class="field-label">Ducky Chomp Label</label><input class="input" name="duckyLabel" value="${esc(ge.duckyLabel || 'CHOMP!')}"></div>
        <div><label class="field-label">BOD Whip Label</label><input class="input" name="bodLabel" value="${esc(ge.bodLabel || 'WHACK!')}"></div>
        <div><label class="field-label">Ducky Burst Emojis</label><input class="input" name="duckyBurst" value="${esc((ge.duckyBurst || ['🍽️','✨','💥','😋']).join(','))}"></div>
        <div><label class="field-label">BOD Burst Emojis</label><input class="input" name="bodBurst" value="${esc((ge.bodBurst || ['💥','⭐','⚡','🔥']).join(','))}"></div>
      </div>

      <div style="display:flex;gap:0.45rem;flex-wrap:wrap;margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--border);">
        <button type="button" class="btn" style="font-size:0.76rem;" onclick="openInlineImageEditor('sprite-ducky', eImg('sprite-ducky','./assets/ducky.png'))">🦆 Swap Ducky PNG</button>
        <button type="button" class="btn" style="font-size:0.76rem;" onclick="openInlineImageEditor('sprite-bod', eImg('sprite-bod','./assets/bod.jpg'))">🐾 Swap BOD Photo</button>
        <button type="button" class="btn" style="font-size:0.76rem;" onclick="resetGameEmojis()">↺ Reset Defaults</button>
      </div>

      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Game Visuals</button>
      </div>
    </form>
  `);
}
function resetGameEmojis() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  state.gameEmojis = JSON.parse(JSON.stringify(DEFAULT_STATE.gameEmojis));
  logAudit("Reset game emojis & tokens to default", "", "edit");
  saveState();
  if (typeof syncKV === "function") syncKV("gameEmojis");
  closeModal(); toast("↺ Reset game emojis to default."); render();
}
function saveGameEmojis(e) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const split = (v, fb) => {
    const arr = String(v || "").split(",").map(x => x.trim()).filter(Boolean);
    return arr.length ? arr : fb;
  };
  const whackRaw = String(fd.get("whack") || "").trim();
  const finalWhack = whackRaw === "[Custom PNG uploaded]" ? _draftWhack : (whackRaw || _draftWhack || "😈");
  state.gameEmojis = {
    whack: finalWhack,
    duckyLabel: String(fd.get("duckyLabel") || "CHOMP!").trim() || "CHOMP!",
    bodLabel: String(fd.get("bodLabel") || "WHACK!").trim() || "WHACK!",
    duckyBurst: split(fd.get("duckyBurst"), ["🍽️","✨","💥","😋"]),
    bodBurst: split(fd.get("bodBurst"), ["💥","⭐","⚡","🔥"]),
    memory: _draftMem.map((m, i) => String(m || "").trim() || DEFAULT_STATE.gameEmojis.memory[i])
  };
  logAudit("Updated arcade game emojis & PNG tokens", "", "edit");
  saveState();
  if (typeof syncKV === "function") syncKV("gameEmojis");
  closeModal(); toast("🎨 Game emojis & PNGs updated live!"); render();
}

// --- Direct Admin Edit Modals for Every Section ---
function openEditRiddleModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const r = state.riddles[idx]; if (!r) return;
  openModal(`
    <h3>✏️ Edit Riddle #${idx + 1}</h3>
    <form onsubmit="saveEditRiddle(event,${idx})">
      <label class="field-label">Riddle Clue *</label>
      <textarea class="textarea" name="clue" required>${esc(r.clue)}</textarea>
      <div class="grid-2" style="gap:0.5rem;">
        <div><label class="field-label">Answer *</label><input class="input" name="answer" required value="${esc(r.answer)}"></div>
        <div><label class="field-label">Hint</label><input class="input" name="hint" value="${esc(r.hint || "")}"></div>
      </div>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Riddle</button>
      </div>
    </form>
  `);
}
function saveEditRiddle(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.riddles[idx]) return;
  const fd = new FormData(e.target);
  const clue = String(fd.get("clue") || "").trim();
  const ans = String(fd.get("answer") || "").trim();
  if (!clue || !ans) { toast("Riddle clue and answer are required."); return; }
  state.riddles[idx].clue = clue;
  state.riddles[idx].answer = ans;
  state.riddles[idx].aliases = [ans.toLowerCase()];
  state.riddles[idx].hint = String(fd.get("hint") || "").trim();
  logAudit(`Edited riddle #${idx + 1}`, `Answer: ${ans.slice(0, 50)}`, "edit");
  saveState(); if (typeof syncKV === "function") syncKV("riddles");
  closeModal(); toast("💾 Riddle updated!"); render();
}

function openEditTriviaModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const tq = (state.triviaQuestions || [])[idx]; if (!tq) return;
  openModal(`
    <h3>✏️ Edit Trivia Question #${idx + 1}</h3>
    <form onsubmit="saveEditTrivia(event,${idx})">
      <label class="field-label">Question *</label>
      <input class="input" name="q" required value="${esc(tq.q)}">
      <div class="grid-2" style="gap:0.5rem;">
        <div><label class="field-label">Option A *</label><input class="input" name="o0" required value="${esc((tq.opts||[])[0]||"")}"></div>
        <div><label class="field-label">Option B *</label><input class="input" name="o1" required value="${esc((tq.opts||[])[1]||"")}"></div>
        <div><label class="field-label">Option C *</label><input class="input" name="o2" required value="${esc((tq.opts||[])[2]||"")}"></div>
        <div><label class="field-label">Option D *</label><input class="input" name="o3" required value="${esc((tq.opts||[])[3]||"")}"></div>
      </div>
      <label class="field-label">Correct Option</label>
      <select class="select" name="ans">
        ${[0,1,2,3].map(n => `<option value="${n}" ${tq.ans===n?"selected":""}>Option ${["A","B","C","D"][n]}</option>`).join("")}
      </select>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Question</button>
      </div>
    </form>
  `);
}
function saveEditTrivia(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.triviaQuestions[idx]) return;
  const fd = new FormData(e.target);
  const q = String(fd.get("q") || "").trim();
  const opts = [0,1,2,3].map(n => String(fd.get("o" + n) || "").trim());
  if (!q || opts.some(o => !o)) { toast("Question and all 4 options are required."); return; }
  state.triviaQuestions[idx] = {
    id: state.triviaQuestions[idx].id || ("tr-" + Date.now()),
    q,
    opts,
    ans: Number(fd.get("ans") || 0)
  };
  logAudit(`Edited trivia #${idx + 1}`, q.slice(0, 70), "edit");
  saveState(); if (typeof syncKV === "function") syncKV("triviaQuestions");
  closeModal(); toast("💾 Trivia question updated!"); render();
}

function openEditCourtModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const c = (state.courtCases || [])[idx]; if (!c) return;
  openModal(`
    <h3>✏️ Edit Courtroom Case</h3>
    <form onsubmit="saveEditCourt(event,${idx})">
      <label class="field-label">Case Charge *</label>
      <input class="input" name="title" required value="${esc(c.title)}">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Case</button>
      </div>
    </form>
  `);
}
function saveEditCourt(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.courtCases[idx]) return;
  const title = String(new FormData(e.target).get("title") || "").trim();
  if (!title) { toast("Case charge cannot be empty."); return; }
  state.courtCases[idx].title = title;
  logAudit(`Edited courtroom case #${idx + 1}`, title.slice(0, 70), "edit");
  saveState(); if (typeof syncKV === "function") syncKV("courtCases");
  closeModal(); toast("💾 Courtroom case updated!"); render();
}

function openEditBoardModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const p = (state.boardPosts || [])[idx]; if (!p) return;
  const displayCh = p.channel === "turkish-chat" ? "global-chat" : p.channel;
  openModal(`
    <h3>✏️ Edit Board Post (#${esc(displayCh)})</h3>
    <form onsubmit="saveEditBoard(event,${idx})">
      <label class="field-label">Message *</label>
      <textarea class="textarea" name="text" required>${esc(p.text)}</textarea>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Post</button>
      </div>
    </form>
  `);
}
function saveEditBoard(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.boardPosts[idx]) return;
  const text = String(new FormData(e.target).get("text") || "").trim();
  if (!text) { toast("Board post message cannot be empty."); return; }
  state.boardPosts[idx].text = text;
  logAudit(`Edited board post (#${state.boardPosts[idx].channel || "board"})`, text.slice(0, 70), "edit");
  saveState(); if (typeof syncKV === "function") syncKV("boardPosts");
  closeModal(); toast("💾 Board post updated!"); render();
}

function openEditVideoModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const v = (state.omarVideos || [])[idx]; if (!v) return;
  openModal(`
    <h3>✏️ Edit Omar TV Video</h3>
    <form onsubmit="saveEditVideo(event,${idx})">
      <label class="field-label">Title *</label><input class="input" name="title" required value="${esc(v.title)}">
      <label class="field-label">YouTube URL or Video ID</label><input class="input" name="url" value="${esc(v.youtubeId || "")}">
      <label class="field-label">Note</label><input class="input" name="note" value="${esc(v.note || "")}">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Video</button>
      </div>
    </form>
  `);
}
function saveEditVideo(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.omarVideos[idx]) return;
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim();
  if (!title) { toast("Video title is required."); return; }
  state.omarVideos[idx].title = title;
  state.omarVideos[idx].youtubeId = extractYT(fd.get("url"));
  state.omarVideos[idx].note = String(fd.get("note") || "").trim();
  logAudit(`Edited Omar TV video: ${title.slice(0, 60)}`, "", "edit");
  saveState(); if (typeof syncKV === "function") syncKV("omarVideos");
  closeModal(); toast("💾 Video updated!"); render();
}

function openEditRosterModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const r = (state.roster || [])[idx]; if (!r) return;
  openModal(buildRosterFormHtml({
    title: `✏️ Edit Roster Player · ${esc(r.name)}`,
    subtitle: "Update In-Game ID, Shield / Bomber / Shooter FC & T11 levels, and 4★+ SSR heroes.",
    initial: r,
    onSubmit: `saveEditRoster(event,${idx})`,
    submitLabel: "💾 Save Player"
  }));
}
function saveEditRoster(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.roster[idx]) return;
  const row = readRosterFormPayload(e.target);
  state.roster[idx] = Object.assign({}, state.roster[idx], row);
  logAudit(`Edited VIP roster player: ${row.name}`, `ID: ${row.playerId || "-"} · ${row.t11}`, "edit");
  saveState(); if (typeof syncKV === "function") syncKV("roster");
  closeModal(); toast("💾 Roster player updated!"); render();
}

function adminResetArcadeScores() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  state.duckEaten = 0; state.bodWhips = 0; state.rallyBest = 0;
  logAudit("Reset arcade counters (Ducky/BOD/Rally)", "", "edit");
  saveState();
  if (typeof syncKV === "function") { syncKV("duckEaten"); syncKV("bodWhips"); }
  toast("↺ Arcade counters reset to 0."); render();
}

