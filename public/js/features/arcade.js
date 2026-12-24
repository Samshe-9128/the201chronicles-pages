function renderArcade() {
  const lbRows = (state.leaderboard || []).slice(0, 12);
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("arcade.kicker"))}</div>
      <h1>${esc(t("arcade.title"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${esc(t("arcade.duckyEaten"))}: <strong>${state.duckEaten}</strong> · ${esc(t("arcade.bodWhips"))}: <strong>${state.bodWhips}</strong> · ${esc(t("arcade.rallyBest"))}: <strong>${state.rallyBest || 0}</strong></p>
    </div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      ${!isLoggedIn() ? `<button class="btn gold" onclick="openSubmitCourtModal()">${esc(t("arcade.suggestCourt"))}</button><button class="btn" onclick="navigate('vip')">${esc(t("arcade.signInTrivia"))}</button>` : (!hasPerm("games") ? `<button class="btn primary" onclick="openSuggestTriviaModal()">${esc(t("arcade.suggestTrivia"))}</button><button class="btn gold" onclick="openSubmitCourtModal()">${esc(t("arcade.suggestCourt"))}</button>` : "")}
    </div>
  </div>
  <div class="grid-3 arcade-grid">
    <div class="card glow arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">🧩</span><span class="chip">${esc(t("arcade.tagCommunity"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gWhoTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gWhoDesc"))}</p>
      <button type="button" class="btn primary arcade-play-btn" onclick="navigate('whoami')">${esc(t("arcade.gWhoBtn"))}</button>
    </div>
    <div class="card gold arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">⏱️</span><span class="chip gold">${esc(t("arcade.tagReflex"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gRallyTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gRallyDesc"))}</p>
      <button type="button" class="btn primary arcade-play-btn" onclick="startRallySync()">${esc(t("arcade.gRallyBtn"))}</button>
    </div>
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">⚖️</span><span class="chip rose">${esc(t("arcade.tagCourt"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gCourtTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gCourtDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="openCourtModal()">${esc(t("arcade.gCourtBtn"))}</button>
    </div>
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">🃏</span><span class="chip sky">${esc(t("arcade.tagPuzzle"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gMemTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gMemDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="startMemory()">${esc(t("arcade.playBtn"))}</button>
    </div>
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">🧠</span><span class="chip">${esc(t("arcade.tagQuiz"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gTriviaTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gTriviaDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="startTrivia()">${esc(t("arcade.startQuizBtn"))}</button>
    </div>
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">🔨</span><span class="chip gold">${esc(t("arcade.tagSpeed"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gWhackTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gWhackDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="startWhack()">${esc(t("arcade.playBtn"))}</button>
    </div>
  </div>
  <div class="section-head"><h2>${esc(t("arcade.leaderboardTitle"))}</h2></div>
  <div class="mob-only mob-lb-list">
    ${lbRows.map((row, idx) => `
      <div class="mob-lb-row">
        <div class="mob-lb-left">
          <span class="mob-lb-rank${idx < 3 ? " top" : ""}">#${idx + 1}</span>
          <div style="min-width:0;">
            <div class="mob-lb-player notranslate"><strong>${esc(row.name)}</strong> <span class="chip">${esc(row.alliance)}</span></div>
            <div class="mob-lb-game">${esc(row.game)}${row.date ? ` · ${esc(row.date)}` : ""}</div>
          </div>
        </div>
        <div class="mob-lb-right">
          <span class="mob-lb-score notranslate">${esc(row.score)}</span>
        </div>
      </div>`).join("")}
  </div>
  <div class="table-wrap desk-only-block">
    <table>
      <thead><tr><th>#</th><th>${esc(t("vip.colPlayer"))}</th><th>${esc(t("vip.colAlliance"))}</th><th>${esc(t("arcade.colGame"))}</th><th>${esc(t("arcade.colScore"))}</th><th>${esc(t("arcade.colDate"))}</th></tr></thead>
      <tbody>
        ${lbRows.map((row, idx) => `<tr><td><strong>#${idx+1}</strong></td><td>${esc(row.name)}</td><td><span class="chip">${esc(row.alliance)}</span></td><td>${esc(row.game)}</td><td style="color:var(--gold);font-weight:700;">${esc(row.score)}</td><td style="color:var(--text-muted);">${esc(row.date || "")}</td></tr>`).join("")}
      </tbody>
    </table>
  </div>`;
}


// ---------------------------------------------------------------------------
// ACTIONS & HANDLERS
// ---------------------------------------------------------------------------
function pickRandomRiddle() {
  clearTimeout(window._ridNextT);
  const riddles = state.riddles || [];
  const solved = Array.isArray(state.solvedRiddles) ? state.solvedRiddles : [];
  if (!riddles.length) return;
  const cur = ui.riddleIdx % riddles.length;
  const unsolved = riddles.map((x, i) => ({ x, i })).filter(o => !solved.includes(o.x.id) && o.i !== cur);
  const pool = unsolved.length ? unsolved : riddles.map((x, i) => ({ x, i })).filter(o => o.i !== cur);
  if (pool.length) {
    ui.riddleIdx = pool[Math.floor(Math.random() * pool.length)].i;
  }
  ui.showHint = false;
  ui.riddleFeedback = "";
  render();
}
function pickRandomHubRiddle() {
  const riddles = state.riddles || [];
  if (riddles.length <= 1) return;
  const cur = ui.hubRiddleIdx % riddles.length;
  let next = cur;
  while (next === cur) next = Math.floor(Math.random() * riddles.length);
  ui.hubRiddleIdx = next;
  render();
}
function checkRiddle(e) {
  e.preventDefault();
  clearTimeout(window._ridNextT);
  const rList = (state.riddles && state.riddles.length) ? state.riddles : DEFAULT_STATE.riddles;
  const r = rList[ui.riddleIdx % rList.length];
  if (!r) return;
  const g = String(new FormData(e.target).get("guess") || "").trim().toLowerCase();
  const ans = String(r.answer || "").toLowerCase();
  const aliases = (r.aliases || []).map(a => String(a).toLowerCase()).filter(Boolean);
  const ok = g === ans || aliases.includes(g) || (g.length >= 2 && aliases.some(a => a.length >= 2 && g.includes(a)));
  if (ok) {
    mutateSilent(() => {
      if (!Array.isArray(state.solvedRiddles)) state.solvedRiddles = [];
      if (!state.solvedRiddles.includes(r.id)) state.solvedRiddles.push(r.id);
      state.riddleStreak = (state.riddleStreak || 0) + 1;
    });
    ui.riddleFeedback = `✅ Spot on! ${r.answer} (🔥 Streak: ${state.riddleStreak}) — next riddle coming up...`;
    toast(`✅ Correct! Streak: ${state.riddleStreak}`);
    render();
    window._ridNextT = setTimeout(() => { if (ui.route === "whoami") pickRandomRiddle(); }, 1350);
  } else {
    mutateSilent(() => { state.riddleStreak = 0; });
    ui.riddleFeedback = "❌ Not quite — try a hint or hit Reveal Answer!";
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
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const batch = [];

  if (lines.length > 1 || raw.includes("|")) {
    for (const line of lines) {
      const parts = line.split("|").map(p => p.trim());
      if (parts.length >= 2 && parts[0] && parts[1]) {
        batch.push({
          id: "rid-" + Date.now() + "-" + batch.length,
          clue: parts[0], answer: parts[1], aliases: [parts[1].toLowerCase()],
          hint: parts[2] || singleHint || "Server 201 player",
          author: authorName
        });
      }
    }
  }
  if (batch.length === 0) {
    if (!singleAns) { toast("Add an Answer (or paste lines as: Riddle | Answer | Hint)"); return; }
    batch.push({
      id: "rid-" + Date.now(),
      clue: raw, answer: singleAns, aliases: [singleAns.toLowerCase()],
      hint: singleHint || "Server 201 player",
      author: authorName
    });
  }

  if (isSamAdmin()) {
    state.riddles = state.riddles || [];
    state.riddles.push(...batch);
    logAudit(`Published ${batch.length} riddle${batch.length > 1 ? "s" : ""}`, (batch[0] && batch[0].clue || "").slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("riddles");
    ui.riddleIdx = state.riddles.length - 1;
    ui.showHint = false; ui.riddleFeedback = "";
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

function startRallySync() {
  let pos = 0, dir = 1, streak = 0, running = true;
  openModal(`
    <h3>⚡ Rally Sync Challenge</h3>
    <p style="color:var(--text-dim);font-size:0.88rem;margin:0 0 1rem;">Tap <strong>LAUNCH RALLY</strong> when the marker hits the center gold zone!</p>
    <div style="display:flex;justify-content:space-between;color:var(--gold);font-weight:700;margin-bottom:0.5rem;">
      <span>Streak: <span id="rs-streak">0</span></span>
      <span>Best: <span id="rs-best">${state.rallyBest || 0}</span></span>
    </div>
    <div style="position:relative;height:36px;border-radius:999px;background:var(--bg-2);border:1px solid var(--border);overflow:hidden;margin:0.8rem 0;">
      <div style="position:absolute;left:43%;width:14%;top:0;bottom:0;background:rgba(230,184,92,0.32);border-left:2px solid var(--gold);border-right:2px solid var(--gold);"></div>
      <div id="rs-bar" style="position:absolute;top:3px;bottom:3px;width:10px;border-radius:999px;background:#fff;box-shadow:0 0 12px var(--gold);left:0%;"></div>
    </div>
    <div id="rs-msg" style="min-height:24px;font-weight:700;text-align:center;margin-bottom:0.85rem;color:var(--gold);">Ready...</div>
    <div style="display:flex;gap:0.6rem;justify-content:center;">
      <button class="btn primary" onclick="window._rsTap()">${esc(t("arcade.launchRally"))}</button>
      <button class="btn" onclick="closeModal()">${esc(t("common.close"))}</button>
    </div>
  `);
  clearInterval(window._wkT);
  window._wkT = setInterval(() => {
    if (!running) return;
    pos += dir * (2.6 + Math.min(streak * 0.35, 3.2));
    if (pos >= 96) { pos = 96; dir = -1; }
    if (pos <= 0) { pos = 0; dir = 1; }
    const bar = document.getElementById("rs-bar");
    if (bar) bar.style.left = pos + "%";
  }, 16);
  window._rsTap = () => {
    const dist = Math.abs(pos - 48);
    const msg = document.getElementById("rs-msg");
    if (dist <= 7.5) {
      streak++;
      if (streak > (state.rallyBest || 0)) mutateSilent(() => { state.rallyBest = streak; });
      if (msg) { msg.style.color = "#5be6b6"; msg.textContent = `🎯 PERFECT SYNC! (${streak} in a row)`; }
    } else {
      streak = 0;
      if (msg) { msg.style.color = "var(--rose)"; msg.textContent = dist < 16 ? "⚠️ Slightly off — streak reset!" : "❌ Missed the rally window!"; }
    }
    const sEl = document.getElementById("rs-streak"), bEl = document.getElementById("rs-best");
    if (sEl) sEl.textContent = streak;
    if (bEl) bEl.textContent = state.rallyBest || 0;
  };
}

function openCourtModal(idx = null) {
  const cases = state.courtCases || [];
  if (!cases.length) { toast("No courtroom cases yet!"); return; }
  const curIdx = (idx === null || idx === undefined) ? Math.floor(Math.random() * cases.length) : (idx % cases.length);
  const c = cases[curIdx];
  const tot = Math.max(1, c.guilty + c.innocent);
  const gPct = Math.round((c.guilty / tot) * 100);
  const pickNextCourt = () => {
    if (cases.length <= 1) return 0;
    let n = curIdx;
    while (n === curIdx) n = Math.floor(Math.random() * cases.length);
    return n;
  };
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
      <span class="chip rose">⚖️ Random Case</span>
    </div>
    <h3 style="margin-top:0.5rem;">Server 201 Courtroom</h3>
    <p style="font-size:1.15rem;font-weight:700;margin:0.85rem 0;">“${esc(c.title)}”</p>
    <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:1rem;">Current Jury: <strong>${gPct}% Guilty</strong> (${c.guilty}) · <strong>${100-gPct}% Not Guilty</strong> (${c.innocent})</div>
    <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1rem;">
      <button class="btn primary" onclick="window._voteCourt(${curIdx},true)">${esc(t("arcade.courtGuilty"))}</button>
      <button class="btn" onclick="window._voteCourt(${curIdx},false)">${esc(t("arcade.courtNotGuilty"))}</button>
      <button class="btn gold" onclick="openCourtModal(${pickNextCourt()})">${esc(t("arcade.courtSkip"))}</button>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;border-top:1px solid var(--border);padding-top:0.8rem;">
      ${!hasPerm("games") ? `<button class="btn" style="font-size:0.8rem;" onclick="openSubmitCourtModal()">${esc(t("arcade.suggestCourt"))}</button>` : `<span></span>`}
      <button class="btn" onclick="closeModal()">${esc(t("common.close"))}</button>
    </div>
  `);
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
        <button type="button" class="btn" onclick="openCourtModal()">Back</button>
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

function startMemory() {
  clearTimeout(window._memT);
  const baseIc = gEmoji("memory", ["👑","🦆","⚔️","🐉","🛡️","🐺"]); const icons = [...baseIc, ...baseIc].sort(() => Math.random() - 0.5);
  let flipped = [], matched = new Set(), moves = 0;
  openModal(`<h3>🃏 Hero Memory Match</h3><div id="mem-st" style="color:var(--gold);font-weight:700;margin-bottom:0.75rem;">Moves: 0 · Pairs: 0/6</div><div id="mem-g" style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.5rem;"></div><div style="text-align:right;margin-top:0.9rem;"><button class="btn" onclick="closeModal()">Close</button></div>`);
  const draw = () => {
    const st = document.getElementById("mem-st"), g = document.getElementById("mem-g");
    if (!st || !g) return;
    st.textContent = `Moves: ${moves} · Pairs: ${matched.size / 2}/6`;
    g.innerHTML = icons.map((ic, i) => {
      const show = flipped.includes(i) || matched.has(i);
      return `<button class="whack-cell ${show ? "active" : ""}" onclick="window._mem(${i})">${show ? renderGameToken(ic) : "?"}</button>`;
    }).join("");
  };
  window._mem = (i) => {
    if (flipped.length === 2 || flipped.includes(i) || matched.has(i)) return;
    flipped.push(i); draw();
    if (flipped.length === 2) {
      moves++;
      const [a, b] = flipped;
      if (icons[a] === icons[b]) {
        matched.add(a); matched.add(b); flipped = [];
        if (matched.size === 12) { recordArcadeScore("Hero Memory Match", moves + " moves"); toast(`🎉 Cleared in ${moves} moves!`); }
        draw();
      } else {
        clearTimeout(window._memT);
        window._memT = setTimeout(() => { flipped = []; draw(); }, 520);
      }
    }
  };
  draw();
}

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

function startTrivia(step = 0, score = 0, order = null) {
  const qs = (state.triviaQuestions && state.triviaQuestions.length) ? state.triviaQuestions : (DEFAULT_STATE.triviaQuestions || []);
  if (!qs.length) { toast("No trivia questions yet!"); return; }
  const ord = order || qs.map((_, i) => i).sort(() => Math.random() - 0.5);
  if (step >= ord.length) {
    recordArcadeScore("Server 201 Trivia", `${score}/${ord.length}`);
    openModal(`<h3>🧩 Trivia Complete!</h3><p style="font-size:1.3rem;color:var(--gold);font-weight:800;">Score: ${score} / ${ord.length}</p><div style="display:flex;gap:0.5rem;justify-content:flex-end;">${isLoggedIn() && !hasPerm("games") ? `<button class="btn gold" onclick="openSuggestTriviaModal()">📩 Suggest Question</button>` : ""}<button class="btn primary" onclick="startTrivia()">🎲 Play Again</button><button class="btn" onclick="closeModal()">Close</button></div>`);
    return;
  }
  const realIdx = ord[step];
  const cur = qs[realIdx];
  if (!cur || !Array.isArray(cur.opts) || !cur.opts.length) {
    startTrivia(step + 1, score, ord);
    return;
  }
  openModal(`
    <span class="chip">🎲 Question ${step + 1} / ${ord.length} · Score ${score}</span>
    <h3 style="margin-top:0.55rem;">${esc(cur.q)}</h3>
    <div style="display:grid;gap:0.5rem;margin:1rem 0;">
      ${cur.opts.map((o, i) => `<button class="btn" style="justify-content:flex-start;" onclick="window._trAns(${i})">${esc(o)}</button>`).join("")}
    </div>
    <div style="display:flex;justify-content:flex-end;align-items:center;gap:0.5rem;flex-wrap:wrap;">
      <button class="btn" onclick="closeModal()">Close</button>
    </div>
  `);
  window._trAns = (i) => {
    const right = i === cur.ans;
    toast(right ? "✅ Correct!" : "❌ Wrong! Answer: " + (cur.opts[cur.ans] ?? ""));
    startTrivia(step + 1, score + (right ? 1 : 0), ord);
  };
}


function startWhack() {
  let score = 0, time = 15, active = -1;
  openModal(`<h3>😈 Whack-a-Inmate</h3><div style="display:flex;justify-content:space-between;color:var(--gold);font-weight:800;"><span>Score: <span id="wk-s">0</span></span><span>Time: <span id="wk-t">15</span>s</span></div><div class="whack-grid">${Array.from({length:9},(_,i)=>`<button class="whack-cell" onclick="window._wk(${i})"></button>`).join("")}</div><div style="text-align:right;"><button class="btn" onclick="closeModal()">Close</button></div>`);
  const draw = () => document.querySelectorAll(".whack-cell").forEach((c,i) => { c.innerHTML = i === active ? renderGameToken(gEmoji('whack', '😈')) : ''; c.classList.toggle("active", i === active); });
  window._wk = (i) => { if (i === active && time > 0) { score++; active = -1; const sEl = document.getElementById("wk-s"); if (sEl) sEl.textContent = score; draw(); } };
  clearInterval(window._wkT);
  let tick = 0;
  window._wkT = setInterval(() => {
    tick++; active = Math.floor(Math.random() * 9); draw();
    if (tick % 2 === 0) { time--; const el = document.getElementById("wk-t"); if (el) el.textContent = Math.max(0, time); }
    if (time <= 0) { clearInterval(window._wkT); active = -1; draw(); if (score > 0) recordArcadeScore("Whack-a-Inmate", score + " hits"); toast("Time! Score: " + score); }
  }, 500);
}

// ---------------------------------------------------------------------------
// EAT DUCKY & WHIP BOD FX + WEB AUDIO
// ---------------------------------------------------------------------------
function _unlockArcadeAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = window._fxCtx || (window._fxCtx = new Ctx());
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const buf = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf; src.connect(ctx.destination); src.start(0);
  } catch (e) {}
}
window.addEventListener("pointerdown", _unlockArcadeAudio, { once: true, passive: true });
window.addEventListener("touchstart", _unlockArcadeAudio, { once: true, passive: true });

function playSfx(kind) {
  if (state.fxMuted) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = window._fxCtx || (window._fxCtx = new Ctx());
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    if (kind === "chomp") {
      [0, 0.08].forEach((off, i) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(i ? 320 : 210, now + off);
        osc.frequency.exponentialRampToValueAtTime(i ? 95 : 70, now + off + 0.08);
        g.gain.setValueAtTime(0.24, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now + off); osc.stop(now + off + 0.1);
      });
    } else {
      const sz = Math.floor(ctx.sampleRate * 0.14), buf = ctx.createBuffer(1, sz, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < sz; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sz, 1.8);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.setValueAtTime(1400, now); f.frequency.exponentialRampToValueAtTime(4200, now + 0.06);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.35, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(now);
    }
  } catch (e) {}
}
let _combo = 0, _comboAt = 0;
function comboLabel(base) {
  const n = Date.now(); _combo = (n - _comboAt < 4000) ? _combo + 1 : 1; _comboAt = n;
  return _combo > 1 ? `${base} ×${_combo}` : base;
}
function burstParticles(x, y, label, color, glyphs) {
  const lb = document.createElement("div"); lb.className = "fx-label"; lb.style.left = x + "px"; lb.style.top = (y - 10) + "px"; lb.style.color = color; lb.textContent = label;
  document.body.appendChild(lb); setTimeout(() => lb.remove(), 900);
  for (let i = 0; i < 8; i++) {
    const p = document.createElement("div"); p.className = "fx-part"; p.textContent = glyphs[i % glyphs.length];
    p.style.left = x + "px"; p.style.top = y + "px";
    const ang = (Math.PI * 2 * i) / 8, dist = 44 + Math.random() * 44;
    p.style.setProperty("--dx", Math.cos(ang) * dist + "px"); p.style.setProperty("--dy", Math.sin(ang) * dist + "px");
    document.body.appendChild(p); setTimeout(() => p.remove(), 750);
  }
}

const duckEl = document.getElementById("roaming-duck");
const bodEl = document.getElementById("bod-flyby");
let duckX = Math.max(80, window.innerWidth - 140), duckY = Math.max(220, window.innerHeight - 170), duckVX = -1.05, duckVY = -0.5, bodX = -260;
let _bodShakeTimer = null;
let _duckChompTimer = null;
let _bodWhipTimer = null;
let _fxUid = 0;

if (duckEl) duckEl.addEventListener("click", () => {
  const uid = ++_fxUid;
  mutateSilent(() => { state.duckEaten = Number(state.duckEaten || 0) + 1; });
  playSfx("chomp");
  if (typeof apiFunHit === "function" && typeof _apiLive !== "undefined" && _apiLive) {
    apiFunHit("duck").then(res => {
      if (res && res.ok && typeof res.count === "number") {
        mutateSilent(() => { state.duckEaten = res.count; });
        render();
      } else {
        toast("⚠️ Couldn't save that tap. " + ((res && res.error) || "Please try again."));
        if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
      }
    }).catch(() => {
      toast("⚠️ Couldn't save that tap. Check your internet connection and try again.");
      if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
    });
  }
  const r = duckEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;

  // 1. 3D-shaded Double-Chomp Jaws + Clinking Fork & Knife (unique gradient IDs per click)
  const fxNodes = [];
  const jawWrap = document.createElement("div");
  jawWrap.innerHTML =
    `<svg class="fx-jaw top" style="left:${cx}px;top:${cy}px" viewBox="0 0 132 56"><defs><linearGradient id="jawG1_${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffef9"/><stop offset="100%" stop-color="#f3dfae"/></linearGradient></defs><path d="M6,50 Q66,-14 126,50 L110,45 L98,25 L84,44 L66,20 L48,44 L34,25 L22,45 Z" fill="url(#jawG1_${uid})" stroke="#0b1224" stroke-width="3" stroke-linejoin="round"/></svg>` +
    `<svg class="fx-jaw bot" style="left:${cx}px;top:${cy}px" viewBox="0 0 132 56"><defs><linearGradient id="jawG2_${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3dfae"/><stop offset="100%" stop-color="#fffef9"/></linearGradient></defs><path d="M22,12 Q66,38 110,12 Q66,52 22,12 Z" fill="#fb7185" opacity="0.88"/><path d="M6,6 Q66,70 126,6 L110,11 L98,31 L84,12 L66,36 L48,12 L34,31 L22,11 Z" fill="url(#jawG2_${uid})" stroke="#0b1224" stroke-width="3" stroke-linejoin="round"/></svg>` +
    `<svg class="fx-cutlery" style="left:${cx}px;top:${cy - 24}px" viewBox="0 0 64 64"><g stroke="#0b1224" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 10v16c0 4 3 6 6 6v22h4V32c3 0 6-2 6-6V10h-3v12h-3V10h-4v12h-3V10h-3Z" fill="#ffe08a" transform="rotate(-24 32 32)"/><path d="M44 10c-5 4-7 12-7 22h5v22h5V10h-3Z" fill="#f5c451" transform="rotate(24 32 32)"/></g></svg>`;
  Array.from(jawWrap.children).forEach(el => { document.body.appendChild(el); fxNodes.push(el); });

  // 2. Emerald Satisfaction Shockwave Ring
  const ring = document.createElement("div");
  ring.className = "fx-ring";
  ring.style.left = cx + "px"; ring.style.top = cy + "px";
  document.body.appendChild(ring); fxNodes.push(ring);

  // 3. Flying Golden & White Feathers
  for (let i = 0; i < 10; i++) {
    const f = document.createElement("div");
    f.className = "fx-feather";
    const ang = (Math.PI * 2 * i) / 10 + (Math.random() * 0.45 - 0.22);
    const dist = 54 + Math.random() * 68;
    const col = i % 3 === 0 ? "#fffaf0" : (i % 2 === 0 ? "#ffe08a" : "#f5c451");
    f.style.left = cx + "px"; f.style.top = cy + "px";
    f.style.setProperty("--fx", (Math.cos(ang) * dist).toFixed(1) + "px");
    f.style.setProperty("--fy", (Math.sin(ang) * dist - 18).toFixed(1) + "px");
    f.style.setProperty("--fr", ((Math.random() - 0.5) * 260).toFixed(0) + "deg");
    f.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 4C13 4 7 9 4 20c5-1 11-4 14-9 1.5-2.5 2-5 2-7Z" fill="${col}" stroke="#0b1224" stroke-width="1.4"/><path d="M5 19L17 7" stroke="#b7791f" stroke-width="1.2" stroke-linecap="round"/></svg>`;
    document.body.appendChild(f); fxNodes.push(f);
  }
  setTimeout(() => fxNodes.forEach(el => el.remove()), 860);

  burstParticles(cx, cy, comboLabel(gEmoji("duckyLabel", "CHOMP!")), "#36d6a0", gEmoji("duckyBurst", ["🍽️","✨","💥","😋"]));
  duckEl.classList.remove("chomped"); void duckEl.offsetWidth; duckEl.classList.add("chomped");
  toast(`🍽️ You ate Ducky! (${state.duckEaten} eaten)`);
  clearTimeout(_duckChompTimer);
  _duckChompTimer = setTimeout(() => { duckEl.classList.remove("chomped"); duckX = 60 + Math.random() * Math.max(180, window.innerWidth - 150); duckY = 120 + Math.random() * Math.max(160, window.innerHeight - 240); }, 560);
  render();
});

if (bodEl) bodEl.addEventListener("click", () => {
  const uid = ++_fxUid;
  mutateSilent(() => { state.bodWhips = Number(state.bodWhips || 0) + 1; });
  playSfx("whip");
  if (typeof apiFunHit === "function" && typeof _apiLive !== "undefined" && _apiLive) {
    apiFunHit("bod").then(res => {
      if (res && res.ok && typeof res.count === "number") {
        mutateSilent(() => { state.bodWhips = res.count; });
        render();
      } else {
        toast("⚠️ Couldn't save that tap. " + ((res && res.error) || "Please try again."));
        if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
      }
    }).catch(() => {
      toast("⚠️ Couldn't save that tap. Check your internet connection and try again.");
      if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
    });
  }
  const r = bodEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const fxNodes = [];

  // 1. Braided Bullwhip Handle + Multi-Layer Cracking Lash + Sonic Tip Star (unique gradient ID per click)
  const whipWrap = document.createElement("div");
  whipWrap.innerHTML =
    `<svg class="fx-whip-svg" style="left:${cx}px;top:${cy}px" viewBox="0 0 290 150">` +
      `<defs><linearGradient id="whipLashG_${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8b4513"/><stop offset="45%" stop-color="#d49a34"/><stop offset="82%" stop-color="#ffe08a"/><stop offset="100%" stop-color="#fb7185"/></linearGradient></defs>` +
      `<g transform="translate(14,104) rotate(-32)"><rect x="0" y="-7" width="46" height="14" rx="5" fill="#4a2511" stroke="#e6b85c" stroke-width="2"/><path d="M10 -7v14M20 -7v14M30 -7v14M39 -7v14" stroke="#b7791f" stroke-width="1.5"/><circle cx="2" cy="0" r="5" fill="#f5c451" stroke="#0b1224" stroke-width="1.5"/></g>` +
      `<path class="fx-whip-path" d="M54,94 C98,18 158,128 214,68 C236,44 252,48 272,56" fill="none" stroke="url(#whipLashG_${uid})" stroke-width="7.5" stroke-linecap="round"/>` +
      `<path class="fx-whip-path" d="M54,94 C98,18 158,128 214,68 C236,44 252,48 272,56" fill="none" stroke="#fff9e6" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>` +
    `</svg>` +
    `<svg class="fx-whip-star" style="left:${cx}px;top:${cy}px" viewBox="0 0 64 64"><path d="M32 2 L38 22 L60 18 L43 33 L58 50 L36 42 L30 62 L25 41 L4 46 L21 31 L8 14 L27 23 Z" fill="#fff7d6" stroke="#fb7185" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  Array.from(whipWrap.children).forEach(el => { document.body.appendChild(el); fxNodes.push(el); });

  // 2. Dual Impact Flash + Crimson-Gold Sonic Shockwave Ring
  const b = document.createElement("div"); b.className = "fx-burst"; b.style.left = cx + "px"; b.style.top = cy + "px";
  const ring = document.createElement("div"); ring.className = "fx-ring whip"; ring.style.left = cx + "px"; ring.style.top = cy + "px";
  document.body.appendChild(b); document.body.appendChild(ring);
  fxNodes.push(b, ring);

  // 3. 12 High-Velocity Whip Crack Sparks
  for (let i = 0; i < 12; i++) {
    const sp = document.createElement("div");
    sp.className = "fx-spark";
    sp.style.left = cx + "px"; sp.style.top = cy + "px";
    sp.style.setProperty("--sa", ((360 / 12) * i + (Math.random() * 16 - 8)).toFixed(1) + "deg");
    sp.style.setProperty("--sd", (46 + Math.random() * 56).toFixed(1) + "px");
    document.body.appendChild(sp); fxNodes.push(sp);
  }

  document.body.classList.remove("fx-shake"); void document.body.offsetWidth; document.body.classList.add("fx-shake");
  clearTimeout(_bodShakeTimer);
  _bodShakeTimer = setTimeout(() => { document.body.classList.remove("fx-shake"); }, 390);
  setTimeout(() => fxNodes.forEach(el => el.remove()), 520);

  burstParticles(cx, cy, comboLabel(gEmoji("bodLabel", "WHACK!")), "#fb7185", gEmoji("bodBurst", ["💥","⭐","⚡","🔥"]));
  bodEl.classList.remove("whipped"); void bodEl.offsetWidth; bodEl.classList.add("whipped");
  toast(`💥 Whipped BOD! (${state.bodWhips} whips)`);
  clearTimeout(_bodWhipTimer);
  _bodWhipTimer = setTimeout(() => { bodEl.classList.remove("whipped"); bodX = -650; }, 520);
  render();
});

let _animRafId = 0;
let _actorWinW = window.innerWidth;
let _actorWinH = window.innerHeight;
const _supportsTranslateProp = typeof CSS !== "undefined" && CSS.supports && CSS.supports("translate", "1px");
window.addEventListener("resize", () => {
  _actorWinW = window.innerWidth;
  _actorWinH = window.innerHeight;
  syncActors();
}, { passive: true });

function _needsActorLoop() {
  if (document.hidden) return false;
  const mobHide = _actorWinW <= 640 && !ui.mobSpritesOn;
  if (mobHide) return false;
  return Boolean((duckEl && !state.duckPaused) || (bodEl && !state.bodPaused));
}

function animLoop() {
  _animRafId = 0;
  if (!_needsActorLoop()) return;
  if (duckEl && !state.duckPaused) {
    const maxX = Math.max(10, _actorWinW - 88);
    const maxY = Math.max(85, _actorWinH - 110);
    duckX += duckVX; duckY += duckVY;
    if (duckX <= 10) { duckX = 10; duckVX = Math.abs(duckVX); }
    else if (duckX >= maxX) { duckX = maxX; duckVX = -Math.abs(duckVX); }
    if (duckY <= 85) { duckY = 85; duckVY = Math.abs(duckVY); }
    else if (duckY >= maxY) { duckY = maxY; duckVY = -Math.abs(duckVY); }
    if (_supportsTranslateProp) duckEl.style.translate = `${duckX.toFixed(1)}px ${duckY.toFixed(1)}px`;
    else { duckEl.style.left = duckX + "px"; duckEl.style.top = duckY + "px"; }
  }
  if (bodEl && !state.bodPaused) {
    bodX += 1.45;
    if (bodX > _actorWinW + 120) bodX = -1100;
    if (_supportsTranslateProp) bodEl.style.translate = `${bodX.toFixed(1)}px 0px`;
    else bodEl.style.left = bodX + "px";
  }
  _animRafId = requestAnimationFrame(animLoop);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !_animRafId && _needsActorLoop()) _animRafId = requestAnimationFrame(animLoop);
});
function syncActors() {
  const mobHide = _actorWinW <= 640 && !ui.mobSpritesOn;
  if (duckEl) duckEl.style.display = (state.duckPaused || mobHide) ? "none" : "block";
  if (bodEl) bodEl.style.display = (state.bodPaused || mobHide) ? "none" : "flex";
  if (_needsActorLoop()) {
    if (!_animRafId) _animRafId = requestAnimationFrame(animLoop);
  } else if (_animRafId) {
    cancelAnimationFrame(_animRafId);
    _animRafId = 0;
  }
}

function renderKeepFocus(inp) {
  const id = inp && inp.id ? inp.id : "";
  const ph = inp && inp.getAttribute ? (inp.getAttribute("placeholder") || "") : "";
  const start = inp && typeof inp.selectionStart === "number" ? inp.selectionStart : (inp ? inp.value.length : 0);
  const end = inp && typeof inp.selectionEnd === "number" ? inp.selectionEnd : start;
  render();
  let next = id ? document.getElementById(id) : null;
  if (!next && ph) {
    next = Array.from(document.querySelectorAll("input")).find(el => el.getAttribute("placeholder") === ph) || null;
  }
  if (next) { next.focus(); try { next.setSelectionRange(start, end); } catch (e) {} }
}
