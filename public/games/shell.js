// Cellblock 201 Arcade Shell, Navigation & Global Web Audio (extracted verbatim from features/arcade.js — Phase 4)
const ARCADE_GAME_META = {
  "duck-hunt": {
    slug: "duck-hunt",
    iconHtml: `<img src="./assets/duck-hunt.gif" alt="Duck Hunt" class="arcade-duck-ic" loading="lazy" decoding="async">`,
    icon: "🦆",
    kicker: "ARCADE REFLEX · 25s ROUND",
    title: "Duck Hunt",
    tag: "Speed",
    tagClass: "gold",
    startLabel: "🦆 Start Duck Hunt",
    subtitle: "Bonk Ducky as soon as he pops out of any hole. Chain combos for bonus time and hunt Golden Ducks!",
    rules: [
      "Tap directly on the hole where Ducky pops up (or press keys 1–9 on desktop).",
      "👑 Golden Ducks award +3 points — and appear more often during the final 7s Fever Mode!",
      "Every 5× Combo Streak awards +2 Bonus Points AND +2 Extra Seconds (up to 35s)."
    ]
  },
  memory: {
    slug: "memory",
    icon: "🃏",
    kicker: "BRAIN PUZZLE · 3×3 · 4×4 · 5×5",
    title: "Hero Memory Match",
    tag: "Puzzle",
    tagClass: "sky",
    startLabel: "🃏 Start Memory Match",
    subtitle: "Memorize the board during the 4-second preview, then match every Server 201 pair across Easy (3×3), Medium (4×4), or Hard (5×5)!",
    rules: [
      "Choose Easy (3×3 · 4 pairs), Medium (4×4 · 8 pairs), or Hard (5×5 · 12 pairs).",
      "Study every card face during the 4-second memorization countdown before cards flip face down.",
      "Flip two cards at a time — matched pairs stay open until you clear the entire board!"
    ]
  },
  trivia: {
    slug: "trivia",
    icon: "🧠",
    kicker: "SERVER 201 KNOWLEDGE QUIZ",
    title: "Server 201 Trivia",
    tag: "Quiz",
    tagClass: "",
    startLabel: "🧠 Start Trivia Quiz",
    subtitle: "Test your lore on alliances, events, legends, and chaos across Server 201.",
    rules: [
      "Pick the right answer for each question (tap an option or press keys 1–4).",
      "Your final score is recorded directly to the Cellblock Arcade Leaderboard."
    ]
  },
  court: {
    slug: "court",
    icon: "⚖️",
    kicker: "COMMUNITY JURY · LIVE VOTES",
    title: "Server 201 Courtroom",
    tag: "Court",
    tagClass: "rose",
    startLabel: "⚖️ Enter Courtroom",
    subtitle: "Judge real Server 201 charges — vote Guilty or Not Guilty and see how the community jury ruled!",
    rules: [
      "Read each absurd or legendary Server 201 charge and cast your verdict.",
      "Votes update live across the server — and you can submit your own courtroom charges anytime."
    ]
  }
};

function getArcadeGameMeta(slug) {
  return ARCADE_GAME_META[String(slug || "").trim().toLowerCase()] || null;
}

function stopActiveArcadeGames() {
  clearInterval(window._wkT);
  clearTimeout(window._dhPopT);
  clearTimeout(window._memT);
  clearInterval(window._memClockT);
  clearInterval(window._memPreviewT);
  clearTimeout(window._memPreviewEndT);
  clearTimeout(window._trNextT);
  if (window._gameKeyHandler) {
    document.removeEventListener("keydown", window._gameKeyHandler);
    window._gameKeyHandler = null;
  }
  if (typeof syncBgAnthemAutoPause === "function") syncBgAnthemAutoPause();
}

function openArcadeGame(slug) {
  const meta = getArcadeGameMeta(slug);
  if (!meta) { navigate("arcade"); return; }
  if (typeof cleanupBeforeRouteChange === "function") cleanupBeforeRouteChange("arcade");
  ui.activeArcadeGame = meta.slug;
  ui.route = "arcade";
  try { window.history.pushState(null, "", "#/arcade/" + encodeURIComponent(meta.slug)); } catch (e) {
    try { window.history.replaceState(null, "", "#/arcade/" + encodeURIComponent(meta.slug)); } catch (_) {}
  }
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
}

function closeArcadeGame() {
  stopActiveArcadeGames();
  ui.activeArcadeGame = null;
  ui.route = "arcade";
  try { window.history.replaceState(null, "", "#/arcade"); } catch (e) {}
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
}

function _ensureArcadeStage(slug) {
  if (ui.route !== "arcade" || ui.activeArcadeGame !== slug || !document.getElementById("arcade-stage")) {
    openArcadeGame(slug);
  }
  return document.getElementById("arcade-stage");
}

function _arcadeStartFnName(slug) {
  if (slug === "duck-hunt") return "startWhack()";
  if (slug === "memory") return "startMemory()";
  if (slug === "trivia") return "startTrivia()";
  if (slug === "court") return "openCourtModal()";
  return "closeArcadeGame()";
}

function renderArcadeGamePage(slug) {
  const meta = getArcadeGameMeta(slug);
  if (!meta) return renderArcade();
  const iconBadge = meta.iconHtml ? meta.iconHtml : `<span class="arcade-page-emoji">${meta.icon}</span>`;
  const otherGames = Object.values(ARCADE_GAME_META).filter(g => g.slug !== slug);
  const statHtml = slug === "duck-hunt"
    ? `<span class="chip gold">👑 Gold +3 pts</span><span class="chip">🔥 5× = +2s</span><span class="chip">⏱️ 25s Round</span>`
    : slug === "memory"
      ? `<span class="chip sky">🃏 3×3 · 4×4 · 5×5</span><span class="chip gold">👁️ 4s Preview</span><span class="chip">⚡ Lowest Moves Wins</span>`
      : slug === "trivia"
        ? `<span class="chip">🧠 ${((state.triviaQuestions && state.triviaQuestions.length) || (DEFAULT_STATE.triviaQuestions || []).length)} Questions</span><span class="chip">⌨️ Keys 1–4</span>`
        : `<span class="chip rose">⚖️ ${(state.courtCases || []).length} Cases on Docket</span><span class="chip">🗳️ Live Jury</span>`;

  const extraAction = slug === "court" && !hasPerm("games")
    ? `<button type="button" class="btn gold" onclick="openSubmitCourtModal()">${esc(t("arcade.suggestCourt"))}</button>`
    : (slug === "trivia" && isLoggedIn() && !hasPerm("games")
      ? `<button type="button" class="btn primary" onclick="openSuggestTriviaModal()">${esc(t("arcade.suggestTrivia"))}</button>`
      : "");

  const gameLbName = slug === "duck-hunt" ? "Duck Hunt"
    : slug === "memory" ? "Hero Memory Match"
    : slug === "trivia" ? "Server 201 Trivia" : "";
  const gameLb = gameLbName ? (state.leaderboard || []).filter(r => String(r.game || "").toLowerCase().includes(gameLbName.toLowerCase())).slice(0, 5) : [];

  return `
  <div class="arcade-game-page" data-arcade-game="${esc(slug)}">
    <div class="arcade-page-topbar">
      <button type="button" class="btn arcade-back-btn" onclick="closeArcadeGame()">← Back to Arcade</button>
      <div class="arcade-page-top-actions">
        ${extraAction}
        ${(slug === "duck-hunt" || slug === "memory") ? `<button type="button" class="btn" id="ap-mute-btn" onclick="mutateSilent(()=>{state.fxMuted=!state.fxMuted;});this.textContent=state.fxMuted?'🔇 Muted':'🔊 Sound On';">${state.fxMuted ? "🔇 Muted" : "🔊 Sound On"}</button>` : ""}
      </div>
    </div>

    <div class="card glow arcade-page-hero">
      <div class="arcade-page-head">
        <div class="arcade-page-icon">${iconBadge}</div>
        <div style="min-width:0;flex:1;">
          <div class="kicker">${esc(meta.kicker)}</div>
          <h1 class="arcade-page-title">${esc(meta.title)}</h1>
          <p class="arcade-page-sub">${esc(meta.subtitle)}</p>
          <div class="arcade-page-stats">${statHtml}</div>
        </div>
      </div>
    </div>

    <div id="arcade-stage" class="card arcade-stage">
      <div class="arcade-ready-card">
        <div class="arcade-ready-badge">${iconBadge}</div>
        <h2 class="arcade-ready-title">Ready to Play ${esc(meta.title)}?</h2>
        <ul class="arcade-rules-list">
          ${meta.rules.map(r => `<li>${esc(r)}</li>`).join("")}
        </ul>
        <div class="arcade-ready-actions">
          <button type="button" id="arcade-start-btn" class="btn primary arcade-big-start" onclick="${_arcadeStartFnName(slug)}">${esc(meta.startLabel)}</button>
        </div>
      </div>
    </div>

    ${gameLb.length ? `
    <div class="card arcade-mini-lb">
      <div class="arcade-mini-lb-head">
        <h3>🏆 Top ${esc(meta.title)} Scores</h3>
      </div>
      <div class="mob-lb-list">
        ${gameLb.map((row, idx) => `
          <div class="mob-lb-row">
            <div class="mob-lb-left">
              <span class="mob-lb-rank${idx < 3 ? " top" : ""}">#${idx + 1}</span>
              <div style="min-width:0;">
                <div class="mob-lb-player notranslate"><strong>${esc(row.name)}</strong> <span class="chip">${esc(row.alliance)}</span></div>
                <div class="mob-lb-game">${esc(row.date || "")}</div>
              </div>
            </div>
            <div class="mob-lb-right"><span class="mob-lb-score notranslate">${esc(row.score)}</span></div>
          </div>`).join("")}
      </div>
    </div>` : ""}

    <div class="arcade-switcher">
      <div class="arcade-switcher-lbl">More Cellblock Arcade Games</div>
      <div class="arcade-switcher-row">
        <button type="button" class="btn" onclick="navigate('whoami')">🧩 Who Am I?</button>
        ${otherGames.map(g => `<button type="button" class="btn" onclick="openArcadeGame('${esc(g.slug)}')">${esc(g.icon)} ${esc(g.title)}</button>`).join("")}
      </div>
    </div>
  </div>`;
}

function renderArcade() {
  if (ui && ui.activeArcadeGame && getArcadeGameMeta(ui.activeArcadeGame)) {
    return renderArcadeGamePage(ui.activeArcadeGame);
  }
  const lbRows = (state.leaderboard || []).filter(r => !String(r && r.game || "").toLowerCase().includes("rally sync")).slice(0, 12);
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("arcade.kicker"))}</div>
      <h1>${esc(t("arcade.title"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${esc(t("arcade.duckyEaten"))}: <strong>${state.duckEaten}</strong> · ${esc(t("arcade.bodWhips"))}: <strong>${state.bodWhips}</strong></p>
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
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">⚖️</span><span class="chip rose">${esc(t("arcade.tagCourt"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gCourtTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gCourtDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="openArcadeGame('court')">${esc(t("arcade.gCourtBtn"))}</button>
    </div>
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">🃏</span><span class="chip sky">${esc(t("arcade.tagPuzzle"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gMemTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gMemDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="openArcadeGame('memory')">${esc(t("arcade.playBtn"))}</button>
    </div>
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic">🧠</span><span class="chip">${esc(t("arcade.tagQuiz"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gTriviaTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gTriviaDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="openArcadeGame('trivia')">${esc(t("arcade.startQuizBtn"))}</button>
    </div>
    <div class="card arcade-game-card">
      <div class="arcade-card-top"><span class="arcade-ic"><img src="./assets/duck-hunt.gif" alt="Duck Hunt" class="arcade-duck-ic" loading="lazy" decoding="async"></span><span class="chip gold">${esc(t("arcade.tagSpeed"))}</span></div>
      <h3 class="arcade-card-title">${esc(t("arcade.gWhackTitle"))}</h3>
      <p class="arcade-card-desc">${esc(t("arcade.gWhackDesc"))}</p>
      <button type="button" class="btn arcade-play-btn" onclick="openArcadeGame('duck-hunt')">${esc(t("arcade.playBtn"))}</button>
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
    if (kind === "match" || kind === "rallyPerfect") {
      [587.3, 880].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + i * 0.045);
        g.gain.setValueAtTime(0.22, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2 + i * 0.045);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.045); o.stop(now + 0.22 + i * 0.045);
      });
    } else if (kind === "tick") {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(520, now);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.09);
    } else if (kind === "win") {
      [392, 493.8, 587.3, 784].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + i * 0.055);
        g.gain.setValueAtTime(0.2, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.32 + i * 0.055);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.055); o.stop(now + 0.35 + i * 0.055);
      });
    } else if (kind === "quack") {
      [0, 0.14].forEach((off, idx) => {
        const osc = ctx.createOscillator(), filt = ctx.createBiquadFilter(), g = ctx.createGain();
        osc.type = "sawtooth";
        const base = idx ? 620 : 540;
        osc.frequency.setValueAtTime(base, now + off);
        osc.frequency.exponentialRampToValueAtTime(base * 0.56, now + off + 0.1);
        filt.type = "bandpass";
        filt.frequency.setValueAtTime(1150, now + off);
        filt.Q.setValueAtTime(3.6, now + off);
        g.gain.setValueAtTime(0.001, now + off);
        g.gain.linearRampToValueAtTime(0.22, now + off + 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.11);
        osc.connect(filt); filt.connect(g); g.connect(ctx.destination);
        osc.start(now + off); osc.stop(now + off + 0.12);
      });
    } else if (kind === "bonk" || kind === "goldBonk") {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.11);
      g.gain.setValueAtTime(0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.14);
      const qOsc = ctx.createOscillator(), qFilt = ctx.createBiquadFilter(), qG = ctx.createGain();
      qOsc.type = "sawtooth";
      qOsc.frequency.setValueAtTime(kind === "goldBonk" ? 860 : 720, now + 0.04);
      qOsc.frequency.exponentialRampToValueAtTime(360, now + 0.16);
      qFilt.type = "bandpass"; qFilt.frequency.setValueAtTime(1350, now + 0.04); qFilt.Q.setValueAtTime(3.2, now + 0.04);
      qG.gain.setValueAtTime(0.18, now + 0.04); qG.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      qOsc.connect(qFilt); qFilt.connect(qG); qG.connect(ctx.destination);
      qOsc.start(now + 0.04); qOsc.stop(now + 0.18);
      if (kind === "goldBonk") {
        [523, 659, 784, 1046].forEach((freq, i) => {
          const c = ctx.createOscillator(), cg = ctx.createGain();
          c.type = "sine";
          c.frequency.setValueAtTime(freq, now + 0.06 + i * 0.045);
          cg.gain.setValueAtTime(0.16, now + 0.06 + i * 0.045);
          cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22 + i * 0.045);
          c.connect(cg); cg.connect(ctx.destination);
          c.start(now + 0.06 + i * 0.045); c.stop(now + 0.24 + i * 0.045);
        });
      }
    } else if (kind === "miss") {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.07);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.09);
    } else if (kind === "chomp") {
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
