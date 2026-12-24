// Who Am I? Riddles — Renderer, Difficulty Filter & Exact One-Word Validation
function _isSingleWordAnswer(raw) {
  const s = String(raw || "").trim();
  return Boolean(s) && /^[A-Za-z0-9-]+$/.test(s) && !/\s/.test(s);
}

function _normalizeRiddleWord(raw) {
  return String(raw || "").trim().toLowerCase();
}

function _getCleanRiddlesPool() {
  const src = (Array.isArray(state.riddles) && state.riddles.length) ? state.riddles : (DEFAULT_STATE.riddles || []);
  const clean = src.filter(r => r && r.clue && r.hint && _isSingleWordAnswer(r.answer));
  return clean.length ? clean : (DEFAULT_STATE.riddles || []);
}

function _getFilteredRiddles(diff) {
  const all = _getCleanRiddlesPool();
  const d = String(diff || ui.riddleDifficulty || "all").toLowerCase();
  if (d === "easy" || d === "medium" || d === "hard") {
    const subset = all.filter(r => String(r.difficulty || "medium").toLowerCase() === d);
    return subset.length ? subset : all;
  }
  return all;
}

function setRiddleDifficulty(diff) {
  clearTimeout(window._ridNextT);
  const nextDiff = ["all", "easy", "medium", "hard"].includes(diff) ? diff : "all";
  ui.riddleDifficulty = nextDiff;
  ui.riddleIdx = 0;
  ui.showHint = false;
  ui.riddleRevealed = false;
  ui.riddleFeedback = "";
  ui.riddleFeedbackType = "";
  render();
}

function revealRiddleAnswer() {
  clearTimeout(window._ridNextT);
  const pool = _getFilteredRiddles(ui.riddleDifficulty);
  const r = pool.length ? pool[ui.riddleIdx % pool.length] : null;
  if (!r) return;
  mutateSilent(() => { state.riddleStreak = 0; });
  ui.riddleRevealed = true;
  ui.riddleFeedbackType = "reveal";
  ui.riddleFeedback = `${t("whoami.answerPrefix")}: ${r.answer}`;
  render();
}

function renderWhoAmI() {
  const allRiddles = _getCleanRiddlesPool();
  const activeDiff = ["all", "easy", "medium", "hard"].includes(ui.riddleDifficulty) ? ui.riddleDifficulty : "all";
  const riddlesList = _getFilteredRiddles(activeDiff);
  const solvedList = Array.isArray(state.solvedRiddles) ? state.solvedRiddles : [];
  const curIdx = riddlesList.length ? (Math.abs(Number(ui.riddleIdx) || 0) % riddlesList.length) : 0;
  const r = riddlesList[curIdx] || DEFAULT_STATE.riddles[0];
  const solved = Boolean(r && solvedList.includes(r.id));
  const revealed = Boolean(ui.riddleRevealed || solved);
  const rDiff = String((r && r.difficulty) || "medium").toLowerCase();
  const diffMeta = rDiff === "easy"
    ? { label: "Easy", cls: "is-easy" }
    : rDiff === "hard"
      ? { label: "Hard", cls: "is-hard" }
      : { label: "Medium", cls: "is-medium" };
  const otherArcadeGames = typeof ARCADE_GAME_META !== "undefined" ? Object.values(ARCADE_GAME_META) : [];
  const countByDiff = (d) => d === "all"
    ? allRiddles.length
    : allRiddles.filter(x => String(x.difficulty || "medium").toLowerCase() === d).length;

  return `
  <div class="arcade-game-page" data-arcade-game="whoami">
    <div class="arcade-page-topbar">
      <button type="button" class="btn arcade-back-btn" onclick="closeArcadeGame()">← Back to Arcade</button>
      <div class="arcade-page-top-actions">
        ${!hasPerm("riddles") ? `<button type="button" class="btn gold" onclick="openSubmitRiddleModal()">${esc(t("hub.suggest"))}</button>` : ""}
      </div>
    </div>

    <div class="card glow arcade-page-hero">
      <div class="arcade-page-head">
        <div class="arcade-page-icon"><span class="arcade-page-emoji">🧩</span></div>
        <div style="min-width:0;flex:1;">
          <div class="kicker">${esc(t("whoami.kicker"))}</div>
          <h1 class="arcade-page-title">${esc(t("whoami.title"))}</h1>
          <p class="arcade-page-sub">Solve clever one-word riddles across Easy, Medium, and Hard tiers. Use a Hint if you get stuck!</p>
          <div class="arcade-page-stats">
            <span class="chip">✅ ${allRiddles.filter(x => solvedList.includes(x.id)).length}/${allRiddles.length} Solved</span>
            <span class="chip gold">🔥 Streak: ${state.riddleStreak || 0}</span>
            <span class="chip sky">1-Word Answers</span>
          </div>
        </div>
      </div>
    </div>

    <div class="card glow arcade-stage riddle-stage">
      <div class="arcade-diff-bar" role="group" aria-label="Riddle difficulty">
        ${[
          { id: "all", label: "All" },
          { id: "easy", label: "Easy" },
          { id: "medium", label: "Medium" },
          { id: "hard", label: "Hard" }
        ].map(opt => `
          <button type="button" class="arcade-diff-btn${activeDiff === opt.id ? " is-active" : ""}" data-riddle-diff="${opt.id}" onclick="setRiddleDifficulty('${opt.id}')">
            <span>${opt.label}</span>
            <span class="arcade-diff-count">${countByDiff(opt.id)}</span>
          </button>`).join("")}
      </div>

      <div class="riddle-card-head">
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          <span class="chip">${esc(t("whoami.riddleBadge"))} #${curIdx + 1}/${riddlesList.length}</span>
          <span class="riddle-diff-pill ${diffMeta.cls}">${diffMeta.label}</span>
        </div>
        <div style="display:flex;align-items:center;gap:0.4rem;">
          ${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("riddle", curIdx) : ""}
          ${solved ? `<span class="chip" style="border-color:rgba(91,230,182,0.55);color:#5be6b6;">${esc(t("whoami.solved"))}</span>` : ""}
        </div>
      </div>

      <p class="riddle-clue-text">“<span ${typeof trAttr === "function" ? trAttr(r.clue, "riddle:" + curIdx) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("riddle:" + curIdx, r.clue)) || r.clue)}</span>”</p>

      ${ui.showHint ? `
      <div class="riddle-hint-box" role="note">
        <strong>💡 ${esc(t("whoami.hintLabel"))}:</strong>
        <span ${typeof trAttr === "function" ? trAttr(r.hint, "riddle:" + curIdx) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("riddle:" + curIdx, r.hint)) || r.hint)}</span>
      </div>` : ""}

      <form class="riddle-form" onsubmit="checkRiddle(event)">
        <div class="riddle-input-row">
          <input id="riddle-guess-input" class="input riddle-input" name="guess" placeholder="Type your one-word answer..." aria-label="One-word riddle answer" autocomplete="off" spellcheck="false" required>
          <button type="submit" class="btn primary riddle-submit-btn">${esc(t("whoami.goBtn"))}</button>
        </div>
      </form>

      ${ui.riddleFeedback ? `
      <div class="riddle-feedback ${ui.riddleFeedbackType === "correct" ? "is-correct" : ui.riddleFeedbackType === "reveal" ? "is-reveal" : "is-wrong"}" role="status" aria-live="polite">
        ${esc(ui.riddleFeedback)}
      </div>` : ""}

      ${revealed && !ui.riddleFeedback ? `
      <div class="riddle-feedback is-reveal" role="status">
        ${esc(t("whoami.answerPrefix"))}: <strong>${esc(r.answer)}</strong>
      </div>` : ""}

      <div class="riddle-actions">
        <button type="button" class="btn" id="riddle-hint-btn" onclick="ui.showHint=!ui.showHint;render()">💡 ${ui.showHint ? "Hide Hint" : esc(t("whoami.hintLabel"))}</button>
        <button type="button" class="btn" id="riddle-reveal-btn" onclick="revealRiddleAnswer()">👁️ Give Up / Reveal</button>
        <button type="button" class="btn gold" id="riddle-next-btn" onclick="pickRandomRiddle()">${esc(t("whoami.nextBtn"))} →</button>
      </div>
    </div>

    ${otherArcadeGames.length ? `
    <div class="arcade-switcher">
      <div class="arcade-switcher-lbl">More Cellblock Arcade Games</div>
      <div class="arcade-switcher-row">
        ${otherArcadeGames.map(g => `<button type="button" class="btn" onclick="openArcadeGame('${esc(g.slug)}')">${esc(g.icon)} ${esc(g.title)}</button>`).join("")}
      </div>
    </div>` : ""}
  </div>`;
}

function openSubmitRiddleModal() {
  openModal(`
    <h3>📋 ${isSamAdmin() ? "Add / Paste Riddles" : "Suggest a Riddle for Approval"}</h3>
    <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 0.65rem;">Every answer must be a single clean word. Add one below, or paste multiple lines using <code>Riddle | OneWordAnswer | Hint</code>.</p>
    <form onsubmit="addRiddle(event)">
      ${!isLoggedIn() ? `<label class="field-label">Your Name (optional)</label><input class="input" name="author" maxlength="40" placeholder="e.g. Inmate 201">` : ""}
      <label class="field-label">Riddle(s) *</label>
      <textarea class="textarea" name="clue" required placeholder="Single riddle OR paste multiple lines:&#10;I speak without a mouth... | Echo | Shout in a canyon"></textarea>
      <div class="grid-2" style="gap:0.65rem;">
        <div><label class="field-label">One-Word Answer *</label><input class="input" name="answer" placeholder="e.g. Echo"></div>
        <div><label class="field-label">Hint *</label><input class="input" name="hint" placeholder="Helpful clue without spoiling"></div>
      </div>
      <div style="margin-top:0.55rem;">
        <label class="field-label">Difficulty</label>
        <select class="select" name="difficulty">
          <option value="easy">Easy</option>
          <option value="medium" selected>Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${hasPerm("riddles") ? "+ Publish Riddle(s)" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}

// ---------------------------------------------------------------------------
// ACTIONS & HANDLERS
// ---------------------------------------------------------------------------
function pickRandomRiddle() {
  clearTimeout(window._ridNextT);
  const riddles = _getFilteredRiddles(ui.riddleDifficulty);
  const solved = Array.isArray(state.solvedRiddles) ? state.solvedRiddles : [];
  if (!riddles.length) return;
  const cur = Math.abs(Number(ui.riddleIdx) || 0) % riddles.length;
  const unsolved = riddles.map((x, i) => ({ x, i })).filter(o => !solved.includes(o.x.id) && o.i !== cur);
  const pool = unsolved.length ? unsolved : riddles.map((x, i) => ({ x, i })).filter(o => o.i !== cur);
  if (pool.length) {
    ui.riddleIdx = pool[Math.floor(Math.random() * pool.length)].i;
  }
  ui.showHint = false;
  ui.riddleRevealed = false;
  ui.riddleFeedback = "";
  ui.riddleFeedbackType = "";
  render();
}

function pickRandomHubRiddle() {
  const riddles = _getCleanRiddlesPool();
  if (riddles.length <= 1) return;
  const cur = (ui.hubRiddleIdx || 0) % riddles.length;
  let next = cur;
  while (next === cur) next = Math.floor(Math.random() * riddles.length);
  ui.hubRiddleIdx = next;
  render();
}

function checkRiddle(e) {
  e.preventDefault();
  clearTimeout(window._ridNextT);
  const rList = _getFilteredRiddles(ui.riddleDifficulty);
  const r = rList[Math.abs(Number(ui.riddleIdx) || 0) % rList.length];
  if (!r) return;
  const rawGuess = String(new FormData(e.target).get("guess") || "");
  const g = _normalizeRiddleWord(rawGuess);
  if (!g) {
    ui.riddleFeedbackType = "wrong";
    ui.riddleFeedback = "❌ Please enter a one-word answer.";
    render();
    return;
  }
  if (/\s/.test(g)) {
    ui.riddleFeedbackType = "wrong";
    ui.riddleFeedback = "❌ Every riddle answer is a single word — try one word without spaces!";
    render();
    return;
  }
  const ans = _normalizeRiddleWord(r.answer);
  const aliases = (Array.isArray(r.aliases) ? r.aliases : [])
    .map(a => _normalizeRiddleWord(a))
    .filter(a => a && !/\s/.test(a));
  const ok = g === ans || aliases.includes(g);
  if (ok) {
    mutateSilent(() => {
      if (!Array.isArray(state.solvedRiddles)) state.solvedRiddles = [];
      if (!state.solvedRiddles.includes(r.id)) state.solvedRiddles.push(r.id);
      state.riddleStreak = (state.riddleStreak || 0) + 1;
    });
    ui.riddleRevealed = true;
    ui.riddleFeedbackType = "correct";
    ui.riddleFeedback = `✅ Spot on! Answer: ${r.answer} (🔥 Streak: ${state.riddleStreak})`;
    playSfx("match");
    toast(`✅ Correct! Streak: ${state.riddleStreak}`);
    render();
  } else {
    mutateSilent(() => { state.riddleStreak = 0; });
    ui.riddleFeedbackType = "wrong";
    ui.riddleFeedback = "❌ Not quite — try again, check the Hint, or click Give Up / Reveal.";
    playSfx("miss");
    render();
  }
}

function addRiddle(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const authorName = (state.vipUser && state.vipUser.name) || String(fd.get("author") || "").trim().slice(0, 40) || "Visitor";
  const authorAlliance = (state.vipUser && state.vipUser.alliance) || "201";
  const raw = String(fd.get("clue") || "").trim();
  if (!raw) { toast("Riddle clue is required."); return; }
  const singleAns = String(fd.get("answer") || "").trim();
  const singleHint = String(fd.get("hint") || "").trim();
  const diffVal = ["easy", "medium", "hard"].includes(String(fd.get("difficulty") || "")) ? String(fd.get("difficulty")) : "medium";
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const batch = [];

  if (lines.length > 1 || raw.includes("|")) {
    for (const line of lines) {
      const parts = line.split("|").map(p => p.trim());
      if (parts.length >= 2 && parts[0] && _isSingleWordAnswer(parts[1])) {
        batch.push({
          id: "rid-" + Date.now() + "-" + batch.length,
          difficulty: diffVal,
          clue: parts[0],
          answer: parts[1],
          aliases: [parts[1].toLowerCase()],
          hint: parts[2] || singleHint || "Think carefully about the key word in the clue.",
          author: authorName
        });
      }
    }
  }
  if (batch.length === 0) {
    if (!singleAns) { toast("Add a one-word Answer (or paste lines as: Riddle | Answer | Hint)"); return; }
    if (!_isSingleWordAnswer(singleAns)) { toast("Answer must be a single word with no spaces."); return; }
    batch.push({
      id: "rid-" + Date.now(),
      difficulty: diffVal,
      clue: raw,
      answer: singleAns,
      aliases: [singleAns.toLowerCase()],
      hint: singleHint || "Think carefully about the key word in the clue.",
      author: authorName
    });
  }

  if (isSamAdmin()) {
    state.riddles = state.riddles || [];
    state.riddles.push(...batch);
    logAudit(`Published ${batch.length} riddle${batch.length > 1 ? "s" : ""}`, (batch[0] && batch[0].clue || "").slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("riddles");
    ui.riddleDifficulty = "all";
    ui.riddleIdx = state.riddles.length - 1;
    ui.showHint = false;
    ui.riddleRevealed = false;
    ui.riddleFeedback = "";
    ui.riddleFeedbackType = "";
    closeModal();
    toast(`🎭 Published ${batch.length} riddle${batch.length > 1 ? "s" : ""}!`);
    render();
  } else {
    state.pendingQueue = state.pendingQueue || [];
    state.mySubmissions = state.mySubmissions || [];
    const todayStr = formatShortDate();
    batch.forEach(r => {
      const qItem = {
        id: "pq-" + Date.now() + "-" + Math.floor(Math.random() * 999),
        kind: "riddle", permKey: "riddles",
        submittedBy: `${authorName} (${authorAlliance})`,
        date: todayStr, payload: r
      };
      state.pendingQueue.unshift(qItem);
      const mySub = { id: qItem.id, kind: "riddle", by: authorName, summary: String(r.clue || "Riddle").slice(0, 75), status: "Pending" };
      state.mySubmissions.unshift(mySub);
      if (typeof syncMemberSubmit === "function") syncMemberSubmit("riddle", r, qItem, mySub);
    });
    saveState();
    closeModal();
    toast(`📩 Sent ${batch.length} riddle${batch.length > 1 ? "s" : ""} to Admin Board for approval!`);
    e.target.reset();
    render();
  }
}
