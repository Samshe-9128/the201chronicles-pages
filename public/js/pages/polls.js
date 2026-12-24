// Polls Rendering, Voting & Admin Poll Modals (extracted verbatim from app.js — Phase 6A)
function getPollTimeStatus(pl) {
  const exp = pl && Number(pl.expiresAt || 0);
  if (!exp || !Number.isFinite(exp)) return { hasLimit: false, expired: false, label: "" };
  const diff = exp - Date.now();
  if (diff <= 0) return { hasLimit: true, expired: true, label: "⏰ Ended" };
  const totalMin = Math.max(1, Math.ceil(diff / 60000));
  const days = Math.floor(totalMin / 1440);
  const hrs = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (days > 0) return { hasLimit: true, expired: false, label: `⏳ ${days}d ${hrs}h left` };
  if (hrs > 0) return { hasLimit: true, expired: false, label: `⏳ ${hrs}h ${mins}m left` };
  return { hasLimit: true, expired: false, label: `⏳ ${mins}m left` };
}
function votePoll(pi, oi) {
  const pl = (state.polls || [])[pi];
  if (!pl || !Array.isArray(pl.opts) || oi < 0 || oi >= pl.opts.length) return;
  if (getPollTimeStatus(pl).expired) { toast("⏰ This poll has ended."); render(); return; }
  if (!Array.isArray(pl.votes)) pl.votes = pl.opts.map(() => 0);
  state.votedPolls = state.votedPolls || {};
  const prev = Object.prototype.hasOwnProperty.call(state.votedPolls, pl.id) ? state.votedPolls[pl.id] : undefined;
  if (prev === oi) { toast("You already voted for this option!"); return; }
  mutateSilent(() => {
    if (prev !== undefined && pl.votes[prev] > 0) pl.votes[prev]--;
    pl.votes[oi] = Number(pl.votes[oi] || 0) + 1;
    state.votedPolls[pl.id] = oi;
  });
  if (_apiLive) {
    apiPollVote(pl.id, oi, prev !== undefined ? prev : -1).then(res => {
      if (res && res.ok && Array.isArray(res.polls)) {
        mutateSilent(() => { state.polls = res.polls; });
        render();
      } else {
        toast("⚠️ Couldn't save your vote. " + ((res && res.error) || "Please try again."));
        if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
      }
    }).catch(() => {
      toast("⚠️ Couldn't save your vote. Check your internet connection and try again.");
      if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
    });
  }
  toast("🗳️ Vote counted!"); render();
}
function openAddPollModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in first to suggest a poll!"); navigate("vip"); return; }
  const canDirect = isSamAdmin();
  openModal(`
    ${uiModalHeader(`🗳️ ${canDirect ? "Create Server 201 Poll" : "Suggest a Community Poll"}`)}
    <form onsubmit="submitNewPoll(event)">
      <label class="field-label">Question *</label>
      <input class="input" name="q" required placeholder="e.g. Which SvS day should we push?">
      <label class="field-label">Options (one per line, 2 to 5 options) *</label>
      <textarea class="textarea" name="opts" required placeholder="Hero Day&#10;Gear Day&#10;Troop Training"></textarea>
      <label class="field-label">Poll Duration</label>
      <select class="select" name="durationHours">
        <option value="8">⏱️ 8 Hours</option>
        <option value="12">⏱️ 12 Hours</option>
        <option value="24" selected>⏱️ 24 Hours (1 Day)</option>
        <option value="36">⏱️ 36 Hours</option>
        <option value="48">⏱️ 48 Hours (2 Days)</option>
        <option value="168">⏱️ 7 Days</option>
        <option value="0">♾️ No Time Limit</option>
      </select>
      <div class="modal-actions" style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${canDirect ? "Publish Poll" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function openEditPollModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const pl = (state.polls || [])[idx];
  if (!pl) return;
  const st = getPollTimeStatus(pl);
  openModal(`
    ${uiModalHeader("✏️ Edit Poll")}
    <form onsubmit="saveEditPoll(event,${idx})">
      <label class="field-label">Question *</label>
      <input class="input" name="q" required value="${esc(pl.q || '')}">
      <label class="field-label">Options (one per line, 2 to 5 options) *</label>
      <textarea class="textarea" name="opts" required>${esc((pl.opts || []).join("\n"))}</textarea>
      <label class="field-label">Poll Duration (${st.hasLimit ? esc(st.label) : "Currently No Limit"})</label>
      <select class="select" name="durationAction">
        <option value="keep" selected>Keep current timer</option>
        <option value="8">⏱️ Reset to 8 Hours from now</option>
        <option value="12">⏱️ Reset to 12 Hours from now</option>
        <option value="24">⏱️ Reset to 24 Hours from now</option>
        <option value="36">⏱️ Reset to 36 Hours from now</option>
        <option value="48">⏱️ Reset to 48 Hours from now</option>
        <option value="168">⏱️ Reset to 7 Days from now</option>
        <option value="0">♾️ Remove Time Limit</option>
      </select>
      <div class="modal-actions" style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Poll</button>
      </div>
    </form>
  `);
}
function saveEditPoll(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.polls || !state.polls[idx]) return;
  const fd = new FormData(e.target);
  const q = String(fd.get("q") || "").trim();
  const opts = String(fd.get("opts") || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 5);
  if (!q || opts.length < 2) { toast("Question and at least 2 options are required."); return; }
  const prevVotes = Array.isArray(state.polls[idx].votes) ? state.polls[idx].votes : [];
  state.polls[idx].q = q;
  state.polls[idx].opts = opts;
  state.polls[idx].votes = opts.map((_, i) => Number(prevVotes[i] || 0));
  const durAct = String(fd.get("durationAction") || "keep");
  if (durAct !== "keep") {
    const hrs = Number(durAct || 0);
    state.polls[idx].durationHours = hrs > 0 ? hrs : 0;
    state.polls[idx].expiresAt = hrs > 0 ? (Date.now() + hrs * 3600000) : null;
  }
  saveState(); if (typeof syncKV === "function") syncKV("polls");
  closeModal(true); toast("💾 Poll updated!"); render();
}
function submitNewPoll(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const q = String(fd.get("q") || "").trim();
  if (!q) { toast("Poll question is required!"); return; }
  const opts = String(fd.get("opts") || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 5);
  if (opts.length < 2) { toast("Add at least 2 options!"); return; }
  const durationHours = Number(fd.get("durationHours") || 0);
  const expiresAt = durationHours > 0 ? (Date.now() + durationHours * 3600000) : null;
  const pollObj = { id: "poll-" + Date.now(), q, opts, votes: opts.map(() => 0), durationHours, expiresAt };
  closeModal(true);
  submitToQueue("poll", pollObj, "board", () => {
    state.polls = state.polls || [];
    state.polls.unshift(pollObj);
    saveState(); if (typeof syncKV === "function") syncKV("polls");
    toast("🗳️ Poll published!"); render();
  });
}
function adminDelPoll(idx) {
  if (!isOwner()) { toast("⛔ Owner access required to delete."); return; }
  const polls = state.polls || [];
  if (idx < 0 || idx >= polls.length) return;
  polls.splice(idx, 1);
  saveState(); if (typeof syncKV === "function") syncKV("polls");
  toast("🗑️ Poll deleted."); render();
}
