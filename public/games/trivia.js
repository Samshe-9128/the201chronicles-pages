// Server 201 Trivia (extracted verbatim from features/arcade.js — Phase 4)
function openSuggestTriviaModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  openModal(`
    <h3>${isSamAdmin() ? "🧩 Add Server 201 Trivia Question" : "📩 Suggest Trivia Question for Approval"}</h3>
    <form onsubmit="submitTriviaQuestion(event)">
      <label class="field-label">Question *</label>
      <input class="input" name="q" required placeholder="e.g. Which alliance holds Cage 1 at 17:30 ST?">
      <div class="grid-2" style="gap:0.5rem;">
        <div><label class="field-label">Option A *</label><input class="input" name="o0" required></div>
        <div><label class="field-label">Option B *</label><input class="input" name="o1" required></div>
        <div><label class="field-label">Option C *</label><input class="input" name="o2" required></div>
        <div><label class="field-label">Option D *</label><input class="input" name="o3" required></div>
      </div>
      <label class="field-label">Correct Option *</label>
      <select class="select" name="ans">
        <option value="0">Option A</option>
        <option value="1">Option B</option>
        <option value="2">Option C</option>
        <option value="3">Option D</option>
      </select>
      <div style="margin-top:0.9rem;display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${hasPerm("games") ? "Publish Question" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function submitTriviaQuestion(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const q = String(fd.get("q") || "").trim();
  const opts = [0, 1, 2, 3].map(i => String(fd.get("o" + i) || "").trim());
  if (!q || opts.some(o => !o)) { toast("Question and all 4 options are required."); return; }
  const qObj = {
    id: "tr-" + Date.now(),
    q,
    opts,
    ans: Number(fd.get("ans") || 0)
  };
  closeModal();
  submitToQueue("trivia", qObj, "games", () => {
    state.triviaQuestions = state.triviaQuestions || [];
    state.triviaQuestions.push(qObj);
    logAudit("Published trivia question", q.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("triviaQuestions");
    toast("🧩 Trivia question published live!");
    render();
  });
}

// ---------------------------------------------------------------------------
// 🧠 SERVER 201 TRIVIA (DEDICATED PAGE)
// ---------------------------------------------------------------------------
function startTrivia(step = 0, score = 0, order = null) {
  stopActiveArcadeGames();
  const qs = (state.triviaQuestions && state.triviaQuestions.length) ? state.triviaQuestions : (DEFAULT_STATE.triviaQuestions || []);
  if (!qs.length) { toast("No trivia questions yet!"); return; }
  const stage = _ensureArcadeStage("trivia");
  if (!stage) return;

  const ord = order || qs.map((_, i) => i).sort(() => Math.random() - 0.5);
  if (step >= ord.length) {
    recordArcadeScore("Server 201 Trivia", `${score}/${ord.length}`);
    const pct = Math.round((score / Math.max(1, ord.length)) * 100);
    stage.innerHTML = `
      <div class="dh-end-card">
        <h4>🧩 Trivia Complete! · ${score} / ${ord.length} (${pct}%)</h4>
        <p>${pct >= 80 ? "🏆 True Server 201 Historian!" : (pct >= 50 ? "🔥 Solid Cellblock knowledge!" : "🧠 Good warm-up — run it back!")}</p>
        <div style="display:flex;gap:0.55rem;justify-content:center;flex-wrap:wrap;">
          ${isLoggedIn() && !hasPerm("games") ? `<button type="button" class="btn gold" onclick="openSuggestTriviaModal()">📩 Suggest Question</button>` : ""}
          <button type="button" class="btn primary" onclick="startTrivia()">🎲 Play Again</button>
          <button type="button" class="btn" onclick="closeArcadeGame()">← Back to Arcade</button>
        </div>
      </div>`;
    return;
  }
  const realIdx = ord[step];
  const cur = qs[realIdx];
  if (!cur || !Array.isArray(cur.opts) || !cur.opts.length) {
    startTrivia(step + 1, score, ord);
    return;
  }
  const progPct = Math.round(((step) / Math.max(1, ord.length)) * 100);
  let answered = false;

  stage.innerHTML = `
    <div class="trivia-arena">
      <div class="trivia-top">
        <span class="chip">🎲 Question ${step + 1} / ${ord.length}</span>
        <span class="chip gold">Score: ${score}</span>
      </div>
      <div class="rs-hp-track" style="margin:0.5rem 0 0.85rem;"><div class="rs-hp-fill" style="width:${progPct}%;background:linear-gradient(90deg,var(--gold),#5be6b6);"></div></div>
      <h2 class="trivia-q">${esc(cur.q)}</h2>
      <div class="trivia-opts" id="trivia-opts">
        ${cur.opts.map((o, i) => `<button type="button" class="btn trivia-opt" data-tr-opt="${i}" onclick="window._trAns(${i})"><span class="rs-key-cap">${i + 1}</span><span>${esc(o)}</span></button>`).join("")}
      </div>
      <div class="rs-footer-bar">
        <span class="rs-key-hint">Keys: <kbd>1</kbd>–<kbd>${cur.opts.length}</kbd></span>
        <button type="button" class="btn" onclick="closeArcadeGame()">← Back to Arcade</button>
      </div>
    </div>
  `;

  window._trAns = (i) => {
    if (answered) return;
    answered = true;
    const right = i === cur.ans;
    const btns = document.querySelectorAll("#trivia-opts .trivia-opt");
    btns.forEach((b, idx) => {
      b.disabled = true;
      if (idx === cur.ans) b.classList.add("is-correct");
      else if (idx === i && !right) b.classList.add("is-wrong");
    });
    playSfx(right ? "rallyPerfect" : "miss");
    toast(right ? "✅ Correct!" : "❌ Wrong! Answer: " + (cur.opts[cur.ans] ?? ""));
    clearTimeout(window._trNextT);
    window._trNextT = setTimeout(() => {
      startTrivia(step + 1, score + (right ? 1 : 0), ord);
    }, 550);
  };
  window._gameKeyHandler = (ev) => {
    const n = Number(ev.key);
    if (n >= 1 && n <= cur.opts.length && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
      ev.preventDefault();
      if (typeof window._trAns === "function") window._trAns(n - 1);
    }
  };
  document.addEventListener("keydown", window._gameKeyHandler);
}

