// Server 201 Courtroom (extracted verbatim from features/arcade.js — Phase 4)
// ---------------------------------------------------------------------------
// ⚖️ SERVER 201 COURTROOM (DEDICATED PAGE)
// ---------------------------------------------------------------------------
function openCourtModal(idx = null) {
  stopActiveArcadeGames();
  const cases = state.courtCases || [];
  if (!cases.length) { toast("No courtroom cases yet!"); return; }
  const stage = _ensureArcadeStage("court");
  if (!stage) return;

  const curIdx = (idx === null || idx === undefined) ? Math.floor(Math.random() * cases.length) : (idx % cases.length);
  const c = cases[curIdx];
  const tot = Math.max(1, Number(c.guilty || 0) + Number(c.innocent || 0));
  const gPct = Math.round((Number(c.guilty || 0) / tot) * 100);
  const pickNextCourt = () => {
    if (cases.length <= 1) return 0;
    let n = curIdx;
    while (n === curIdx) n = Math.floor(Math.random() * cases.length);
    return n;
  };

  stage.innerHTML = `
    <div class="court-arena">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
        <span class="chip rose">⚖️ Case #${curIdx + 1} of ${cases.length}</span>
        ${c.author ? `<span style="font-size:0.8rem;color:var(--text-muted);">Filed by ${esc(c.author)}</span>` : ""}
      </div>
      <h2 class="court-charge">“${esc(c.title)}”</h2>
      <div class="court-jury-box">
        <div class="court-jury-labels">
          <span style="color:var(--rose);font-weight:700;">😈 ${gPct}% Guilty (${c.guilty || 0})</span>
          <span style="color:#5be6b6;font-weight:700;">😇 ${100 - gPct}% Not Guilty (${c.innocent || 0})</span>
        </div>
        <div class="court-jury-bar"><div class="court-jury-guilty" style="width:${gPct}%;"></div></div>
      </div>
      <div class="court-actions">
        <button type="button" class="btn primary" onclick="window._voteCourt(${curIdx},true)">${esc(t("arcade.courtGuilty"))}</button>
        <button type="button" class="btn" onclick="window._voteCourt(${curIdx},false)">${esc(t("arcade.courtNotGuilty"))}</button>
        <button type="button" class="btn gold" onclick="openCourtModal(${pickNextCourt()})">${esc(t("arcade.courtSkip"))}</button>
      </div>
      <div class="rs-footer-bar">
        ${!hasPerm("games") ? `<button type="button" class="btn" onclick="openSubmitCourtModal()">${esc(t("arcade.suggestCourt"))}</button>` : `<span></span>`}
        <button type="button" class="btn" onclick="closeArcadeGame()">← Back to Arcade</button>
      </div>
    </div>
  `;

  window._voteCourt = (i, isGuilty) => {
    const target = (state.courtCases || [])[i];
    if (!target) return;
    mutateSilent(() => {
      if (isGuilty) target.guilty = Number(target.guilty || 0) + 1;
      else target.innocent = Number(target.innocent || 0) + 1;
    });
    if (typeof apiCourtVote === "function" && target.id && typeof _apiLive !== "undefined" && _apiLive) {
      apiCourtVote(target.id, isGuilty ? "guilty" : "innocent").then(res => {
        if (res && res.ok && Array.isArray(res.courtCases)) {
          mutateSilent(() => { state.courtCases = res.courtCases; });
        } else {
          toast("⚠️ Couldn't save your court vote. " + ((res && res.error) || "Please try again."));
          if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
        }
      }).catch(() => {
        toast("⚠️ Couldn't save your court vote. Check your internet connection and try again.");
        if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
      });
    }
    const t2 = Math.max(1, target.guilty + target.innocent);
    const gp = Math.round((target.guilty / t2) * 100);
    toast(isGuilty ? `😈 Voted GUILTY! (${gp}% Guilty) — Next case!` : `😇 Voted Not Guilty! (${100-gp}% Innocent) — Next case!`);
    openCourtModal(pickNextCourt());
  };
}
function openSubmitCourtModal() {
  openModal(`
    <h3>⚖️ ${isSamAdmin() ? "Add Courtroom Case" : "Submit Courtroom Case"}</h3>
    <form onsubmit="submitCourtCase(event)">
      ${!isLoggedIn() ? `<label class="field-label">Your Name (optional)</label><input class="input" name="author" maxlength="40" placeholder="e.g. Inmate 201">` : ""}
      <label class="field-label">Courtroom Charge *</label>
      <input class="input" name="charge" required placeholder="e.g. Stealing a lvl 6 tile 10 seconds before reset">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${hasPerm("games") ? "Publish" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function submitCourtCase(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const title = String(fd.get("charge") || "").trim();
  if (!title) { toast("Courtroom charge is required."); return; }
  const author = (state.vipUser && state.vipUser.name) || String(fd.get("author") || "").trim().slice(0, 40) || "Visitor";
  const cObj = { id: "c-" + Date.now(), title, guilty: 1, innocent: 0, author };
  closeModal();
  submitToQueue("court", cObj, "games", () => {
    state.courtCases = state.courtCases || [];
    state.courtCases.push(cObj);
    logAudit("Published courtroom case", title.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("courtCases");
    toast("⚖️ New case published to court!");
    openCourtModal(state.courtCases.length - 1);
  });
}
