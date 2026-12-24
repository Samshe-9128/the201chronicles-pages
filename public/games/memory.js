// Hero Memory Match — 3x3 (Easy), 4x4 (Medium), 5x5 (Hard) with 4s Memorization Preview
// ---------------------------------------------------------------------------
// 🃏 HERO MEMORY MATCH (DEDICATED PAGE)
// ---------------------------------------------------------------------------
const MEMORY_DIFFICULTIES = {
  easy:   { id: "easy",   label: "Easy",   grid: 3, pairs: 4,  hasEmpty: true,  desc: "3×3 · 4 Pairs" },
  medium: { id: "medium", label: "Medium", grid: 4, pairs: 8,  hasEmpty: false, desc: "4×4 · 8 Pairs" },
  hard:   { id: "hard",   label: "Hard",   grid: 5, pairs: 12, hasEmpty: true,  desc: "5×5 · 12 Pairs" }
};

const MEMORY_EXTRA_ICONS = ["🔥", "⚡", "💎", "🦅", "🏆", "🎯", "🌟", "🦁", "🧭", "🗝️", "🔮", "🦊"];

function _buildMemoryDeck(diffId) {
  const cfg = MEMORY_DIFFICULTIES[diffId] || MEMORY_DIFFICULTIES.medium;
  const customBase = gEmoji("memory", ["👑", "🦆", "⚔️", "🐉", "🛡️", "🐺"]);
  const uniquePool = [];
  const seen = new Set();
  const pushUnique = (tok) => {
    const key = String(tok || "").trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    uniquePool.push(tok);
  };
  (Array.isArray(customBase) ? customBase : []).forEach(pushUnique);
  MEMORY_EXTRA_ICONS.forEach(pushUnique);

  const chosen = uniquePool.slice(0, cfg.pairs);
  const cards = [];
  chosen.forEach((tok, pairId) => {
    cards.push({ empty: false, pairId, token: tok });
    cards.push({ empty: false, pairId, token: tok });
  });

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = cards[i];
    cards[i] = cards[j];
    cards[j] = tmp;
  }

  if (cfg.hasEmpty) {
    const centerIdx = Math.floor((cfg.grid * cfg.grid) / 2);
    cards.splice(centerIdx, 0, { empty: true, pairId: -1, token: "" });
  }
  return { cfg, cards };
}

function setMemoryDifficulty(diffId) {
  const valid = MEMORY_DIFFICULTIES[diffId] ? diffId : "medium";
  ui.memoryDifficulty = valid;
  startMemory(valid);
}

function startMemory(diffOverride) {
  stopActiveArcadeGames();
  const stage = _ensureArcadeStage("memory");
  if (!stage) return;

  const activeDiff = MEMORY_DIFFICULTIES[diffOverride]
    ? diffOverride
    : (MEMORY_DIFFICULTIES[ui.memoryDifficulty] ? ui.memoryDifficulty : "medium");
  ui.memoryDifficulty = activeDiff;

  const { cfg, cards } = _buildMemoryDeck(activeDiff);
  let flipped = [];
  const matched = new Set();
  let moves = 0;
  let secs = 0;
  let won = false;
  let busy = false;
  let previewing = true;
  let countdown = 4;

  const updateHud = () => {
    const mEl = document.getElementById("mem-moves");
    const pEl = document.getElementById("mem-pairs");
    const sEl = document.getElementById("mem-secs");
    if (mEl) mEl.textContent = String(moves);
    if (pEl) pEl.textContent = `${matched.size / 2}/${cfg.pairs}`;
    if (sEl) sEl.textContent = String(secs);
  };

  const setBanner = (html, cls = "") => {
    const st = document.getElementById("mem-st");
    if (!st) return;
    st.className = "dh-banner" + (cls ? " " + cls : "");
    st.innerHTML = html;
  };

  const syncCardVisuals = (mismatchPair) => {
    const g = document.getElementById("mem-g");
    if (!g) return;
    g.classList.toggle("is-previewing", previewing);
    g.classList.toggle("is-busy", busy);
    cards.forEach((cell, idx) => {
      if (cell.empty) return;
      const btn = g.querySelector(`[data-mem-idx="${idx}"]`);
      if (!btn) return;
      const isMatched = matched.has(idx);
      const isFaceUp = previewing || isMatched || flipped.includes(idx);
      const isMismatch = Array.isArray(mismatchPair) && mismatchPair.includes(idx);
      btn.classList.toggle("is-flipped", isFaceUp);
      btn.classList.toggle("is-preview", previewing);
      btn.classList.toggle("is-matched", isMatched);
      btn.classList.toggle("is-mismatch", isMismatch);
      btn.setAttribute("aria-pressed", isFaceUp ? "true" : "false");
      btn.disabled = previewing || isMatched;
    });
  };

  stage.innerHTML = `
    <div class="mem-arena mem-size-${cfg.grid}">
      <div class="arcade-diff-bar" role="group" aria-label="Memory Match difficulty">
        ${Object.values(MEMORY_DIFFICULTIES).map(d => `
          <button type="button" class="arcade-diff-btn${d.id === activeDiff ? " is-active" : ""}" data-mem-diff="${d.id}" onclick="setMemoryDifficulty('${d.id}')">
            <span>${d.label}</span>
            <span class="arcade-diff-count">${d.grid}×${d.grid}</span>
          </button>`).join("")}
      </div>

      <div class="dh-hud">
        <div class="dh-stat"><div class="dh-stat-lbl">Moves</div><div class="dh-stat-val" id="mem-moves">0</div></div>
        <div class="dh-stat"><div class="dh-stat-lbl">Pairs</div><div class="dh-stat-val" id="mem-pairs">0/${cfg.pairs}</div></div>
        <div class="dh-stat"><div class="dh-stat-lbl">Time</div><div class="dh-stat-val"><span id="mem-secs">0</span>s</div></div>
      </div>

      <div id="mem-st" class="dh-banner is-preview-banner" role="status" aria-live="polite">
        👁️ Memorize the board! Cards flip in <span id="mem-countdown" class="mem-countdown-pill">4</span>
      </div>

      <div id="mem-g" class="mem-grid mem-grid-${cfg.grid} is-previewing">
        ${cards.map((cell, i) => {
          if (cell.empty) {
            return `<div class="mem-empty-slot" data-mem-empty="true" aria-hidden="true" title="Center Crest"><span>201</span></div>`;
          }
          return `
            <button type="button" class="mem-card is-flipped is-preview" data-mem-idx="${i}" data-mem-pair="${cell.pairId}" aria-label="Memory card ${i + 1}" aria-pressed="true" disabled onclick="window._mem(${i})">
              <span class="mem-card-inner">
                <span class="mem-face mem-face-back" aria-hidden="true">?</span>
                <span class="mem-face mem-face-front">${renderGameToken(cell.token)}</span>
              </span>
            </button>`;
        }).join("")}
      </div>

      <div id="mem-end"></div>

      <div class="rs-footer-bar">
        <span class="mem-diff-meta">${esc(cfg.label)} · ${esc(cfg.desc)}</span>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn gold" id="mem-restart-btn" onclick="startMemory('${cfg.id}')">↻ Restart</button>
          <button type="button" class="btn" onclick="closeArcadeGame()">← Back to Arcade</button>
        </div>
      </div>
    </div>
  `;

  window._memState = () => ({
    difficulty: cfg.id,
    grid: cfg.grid,
    pairs: cfg.pairs,
    previewing,
    countdown,
    busy,
    won,
    moves,
    secs,
    matchedPairs: matched.size / 2,
    flippedCount: flipped.length,
    cards: cards.map(c => ({ empty: c.empty, pairId: c.pairId, token: c.token }))
  });

  const startClock = () => {
    clearInterval(window._memClockT);
    window._memClockT = setInterval(() => {
      if (won || !document.getElementById("mem-g")) {
        clearInterval(window._memClockT);
        return;
      }
      secs += 1;
      const sEl = document.getElementById("mem-secs");
      if (sEl) sEl.textContent = String(secs);
    }, 1000);
  };

  // 4-second memorization countdown: 4 -> 3 -> 2 -> 1 -> flip face down & start
  playSfx("tick");
  window._memPreviewT = setInterval(() => {
    if (!document.getElementById("mem-g")) {
      clearInterval(window._memPreviewT);
      return;
    }
    countdown -= 1;
    if (countdown >= 1) {
      playSfx("tick");
      const cdEl = document.getElementById("mem-countdown");
      if (cdEl) cdEl.textContent = String(countdown);
    } else {
      clearInterval(window._memPreviewT);
      previewing = false;
      syncCardVisuals();
      setBanner(`🃏 Match all ${cfg.pairs} pairs — go!`, "is-pop");
      startClock();
    }
  }, 1000);

  window._mem = (i) => {
    if (previewing || busy || won) return;
    const cell = cards[i];
    if (!cell || cell.empty) return;
    if (flipped.length >= 2 || flipped.includes(i) || matched.has(i)) return;

    flipped.push(i);
    syncCardVisuals();

    if (flipped.length === 2) {
      moves += 1;
      updateHud();
      const [a, b] = flipped;
      if (cards[a].pairId === cards[b].pairId) {
        matched.add(a);
        matched.add(b);
        flipped = [];
        playSfx("match");
        updateHud();
        syncCardVisuals();
        if (matched.size === cfg.pairs * 2) {
          won = true;
          clearInterval(window._memClockT);
          playSfx("win");
          const lbEntry = {
            name: (state.vipUser && state.vipUser.name) ? state.vipUser.name : "Guest Inmate",
            alliance: (state.vipUser && state.vipUser.alliance) ? state.vipUser.alliance : "201",
            game: `Hero Memory Match (${cfg.label})`,
            score: `${moves} moves · ${secs}s`,
            date: formatShortDate()
          };
          mutateSilent(() => {
            state.leaderboard = state.leaderboard || [];
            state.leaderboard.unshift(lbEntry);
            state.leaderboard = state.leaderboard.slice(0, 20);
          });
          if (typeof syncPublicScore === "function") syncPublicScore(lbEntry);
          setBanner(`🎉 Cleared ${cfg.label} (${cfg.grid}×${cfg.grid}) in ${moves} moves (${secs}s)!`, "is-pop");
          const endEl = document.getElementById("mem-end");
          if (endEl) {
            endEl.innerHTML = `
              <div class="dh-end-card">
                <h4>🏆 ${esc(cfg.label)} Board Cleared!</h4>
                <p><strong>${moves}</strong> moves · <strong>${cfg.pairs}/${cfg.pairs}</strong> pairs · <strong>${secs}s</strong></p>
                <div style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap;">
                  <button type="button" class="btn primary" id="mem-play-again-btn" onclick="startMemory('${cfg.id}')">🃏 Play Again</button>
                  ${cfg.id !== "hard" ? `<button type="button" class="btn gold" onclick="setMemoryDifficulty('${cfg.id === "easy" ? "medium" : "hard"}')">Try ${cfg.id === "easy" ? "4×4 Medium" : "5×5 Hard"} →</button>` : ""}
                </div>
              </div>`;
          }
          toast(`🎉 Cleared ${cfg.label} in ${moves} moves!`);
        }
      } else {
        busy = true;
        playSfx("miss");
        syncCardVisuals([a, b]);
        clearTimeout(window._memT);
        window._memT = setTimeout(() => {
          flipped = [];
          busy = false;
          syncCardVisuals();
        }, 650);
      }
    }
  };
}
