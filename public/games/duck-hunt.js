// Duck Hunt (extracted verbatim from features/arcade.js — Phase 4)
// ---------------------------------------------------------------------------
// 🦆 DUCK HUNT (DEDICATED PAGE)
// ---------------------------------------------------------------------------
const DUCK_HUNT_QUOTES = [
  "QUACK! My head!! 🤕",
  "OW! Not the bill!! 🦆",
  "Hey! I'm too cute to bonk! 😭",
  "QUACK QUACK! Mercy!! 🙏",
  "Bro I just woke up! 😵‍💫",
  "Ducky down! Call Warden! 🚨",
  "Stop eating me! 🍽️",
  "Bonk me again I dare u 😤",
  "MY FEATHERS!! ✨",
  "QUACK! That's a foul! ⚖️"
];
const DUCK_HUNT_HAMMER_SVG = `<svg viewBox="0 0 64 64" width="62" height="62" aria-hidden="true"><g><rect x="36" y="24" width="9" height="35" rx="4" transform="rotate(-22 40 42)" fill="#b46b28" stroke="#2b1606" stroke-width="2.5"/><rect x="8" y="10" width="38" height="22" rx="6" transform="rotate(-22 27 21)" fill="#e6b85c" stroke="#2b1606" stroke-width="2.6"/><rect x="10" y="13" width="8" height="18" rx="3" transform="rotate(-22 14 22)" fill="#fff3c4" opacity="0.85"/><rect x="35" y="6" width="8" height="18" rx="3" transform="rotate(-22 39 15)" fill="#c98a2c"/></g></svg>`;

function _duckHuntSpriteSrc() {
  const custom = gEmoji("whack", "");
  return isImgToken(custom) ? custom : "./assets/duck-hunt.gif";
}

function startWhack() {
  _unlockArcadeAudio();
  stopActiveArcadeGames();
  if (typeof pauseBgAnthemFor === "function") pauseBgAnthemFor("duck-hunt");
  const stage = _ensureArcadeStage("duck-hunt");
  if (!stage) return;

  let score = 0, hits = 0, combo = 0, bestCombo = 0, time = 25, active = -1, isGold = false, prevActive = -1, prevIsGold = false, prevUntil = 0, ended = false, lastQuackAt = 0, feverAnnounced = false;
  const spriteSrc = _duckHuntSpriteSrc();

  stage.innerHTML = `
    <div class="dh-wrap dh-page-wrap">
      <div class="dh-hud">
        <div class="dh-stat"><div class="dh-stat-lbl">Score</div><div class="dh-stat-val" id="dh-s">0</div></div>
        <div class="dh-stat"><div class="dh-stat-lbl">Combo</div><div class="dh-stat-val" id="dh-c">×0</div></div>
        <div class="dh-stat" id="dh-t-box"><div class="dh-stat-lbl">Time</div><div class="dh-stat-val"><span id="dh-t">25</span>s</div></div>
      </div>
      <div class="dh-banner" id="dh-banner">🦆 Tap Ducky when he pops out of a hole!</div>
      <div class="dh-grid" id="dh-grid" style="touch-action:none;">
        ${Array.from({ length: 9 }, (_, i) => `
          <button type="button" class="dh-hole" data-dh="${i}" onclick="if(event.detail===0)window._wk(${i})" aria-label="Hole ${i + 1}">
            <div class="dh-hole-clip">
              <div class="dh-pit"></div>
              <div class="dh-duck-wrap"><img class="dh-duck-img" src="${esc(spriteSrc)}" alt="Ducky" draggable="false"></div>
              <span class="dh-gold-tag">👑 +3</span>
              <div class="dh-rim"></div>
            </div>
          </button>`).join("")}
      </div>
      <div id="dh-end"></div>
      <div class="rs-footer-bar">
        <span class="rs-key-hint">Keys: <kbd>1</kbd>–<kbd>9</kbd> · Tap directly on any hole</span>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <button type="button" class="btn gold" onclick="startWhack()">↻ Restart</button>
          <button type="button" class="btn" onclick="closeArcadeGame()">← Back to Arcade</button>
        </div>
      </div>
    </div>
  `;

  const getHole = (i) => document.querySelector(`#dh-grid .dh-hole[data-dh="${i}"]`);
  const setBanner = (msg) => {
    const b = document.getElementById("dh-banner");
    if (!b) return;
    b.textContent = msg;
    b.classList.remove("is-pop");
    void b.offsetWidth;
    b.classList.add("is-pop");
  };
  const syncHud = () => {
    const sEl = document.getElementById("dh-s");
    const cEl = document.getElementById("dh-c");
    const tEl = document.getElementById("dh-t");
    if (sEl) sEl.textContent = String(score);
    if (cEl) cEl.textContent = combo >= 3 ? `🔥 ×${combo}` : `×${combo}`;
    if (tEl) tEl.textContent = String(Math.max(0, time));
  };
  const clearActive = (keepGrace) => {
    if (active >= 0) {
      if (keepGrace) {
        prevActive = active;
        prevIsGold = isGold;
        prevUntil = performance.now() + 200;
      }
      const prev = getHole(active);
      if (prev) prev.classList.remove("is-up", "is-gold");
    }
    active = -1;
    isGold = false;
  };

  const popNext = () => {
    if (ended || !document.getElementById("dh-grid")) return;
    const prevIdx = active;
    clearActive(true);
    let next = Math.floor(Math.random() * 9);
    if (next === prevIdx) next = (next + 1) % 9;
    active = next;
    isGold = Math.random() < (time <= 7 ? 0.35 : 0.25);
    const hole = getHole(active);
    if (hole) {
      hole.classList.remove("is-bonked", "is-miss");
      hole.classList.add("is-up");
      if (isGold) hole.classList.add("is-gold");
    }
    const now = Date.now();
    if (now - lastQuackAt > 1100) {
      lastQuackAt = now;
      playSfx("quack");
    }
    const delay = time <= 7 ? 950 : (time <= 15 ? 1200 : 1450);
    clearTimeout(window._dhPopT);
    window._dhPopT = setTimeout(() => {
      if (!ended && document.getElementById("dh-grid")) popNext();
    }, delay);
  };

  window._wk = (i) => {
    if (ended || time <= 0) return;
    const hole = getHole(i);
    if (!hole) return;
    const graceHit = (i !== active && i === prevActive && performance.now() <= prevUntil);
    if (i === active || graceHit) {
      const wasGold = graceHit ? prevIsGold : isGold;
      hits += 1;
      combo += 1;
      if (combo > bestCombo) bestCombo = combo;
      const streakBonus = (combo % 5 === 0);
      const pts = (wasGold ? 3 : 1) + (streakBonus ? 2 : 0);
      score += pts;
      if (streakBonus) time = Math.min(35, time + 2);
      if (graceHit) { prevActive = -1; prevUntil = 0; } else { active = -1; isGold = false; }
      syncHud();
      hole.classList.add("is-bonked");
      playSfx(wasGold || streakBonus ? "goldBonk" : "bonk");

      const hammer = document.createElement("div");
      hammer.className = "dh-hammer";
      hammer.innerHTML = DUCK_HUNT_HAMMER_SVG;
      hole.appendChild(hammer);
      setTimeout(() => hammer.remove(), 350);

      const spark = document.createElement("div");
      spark.className = "dh-spark";
      spark.textContent = streakBonus ? `🔥 +${pts} (+2s)` : (wasGold ? "✨ +3!" : (combo >= 3 ? `💥 +${pts}` : "💥"));
      hole.appendChild(spark);
      setTimeout(() => spark.remove(), 420);

      const line = streakBonus
        ? `🔥 ${combo}× STREAK! +2 Bonus Pts & +2s Time!`
        : (wasGold ? "✨ JACKPOT QUACK! +3! 👑" : DUCK_HUNT_QUOTES[Math.floor(Math.random() * DUCK_HUNT_QUOTES.length)]);
      const q = document.createElement("div");
      q.className = "dh-quote";
      q.textContent = line;
      hole.appendChild(q);
      setTimeout(() => q.remove(), 880);
      setBanner(line);

      setTimeout(() => {
        hole.classList.remove("is-up", "is-gold", "is-bonked");
      }, 160);

      clearTimeout(window._dhPopT);
      window._dhPopT = setTimeout(() => {
        if (!ended && document.getElementById("dh-grid")) popNext();
      }, 280);
    } else {
      combo = Math.floor(combo / 2);
      syncHud();
      playSfx("miss");
      hole.classList.remove("is-miss");
      void hole.offsetWidth;
      hole.classList.add("is-miss");
      setTimeout(() => hole.classList.remove("is-miss"), 240);
    }
  };
  const gridEl = document.getElementById("dh-grid");
  if (gridEl) {
    gridEl.addEventListener("pointerdown", (ev) => {
      const holeBtn = ev.target && ev.target.closest ? ev.target.closest(".dh-hole") : null;
      if (!holeBtn) return;
      ev.preventDefault();
      const idx = Number(holeBtn.getAttribute("data-dh"));
      if (Number.isInteger(idx)) window._wk(idx);
    });
  }
  window._gameKeyHandler = (ev) => {
    const n = Number(ev.key);
    if (n >= 1 && n <= 9 && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
      ev.preventDefault();
      if (typeof window._wk === "function") window._wk(n - 1);
    }
  };
  document.addEventListener("keydown", window._gameKeyHandler);

  popNext();
  window._wkT = setInterval(() => {
    if (!document.getElementById("dh-grid")) {
      clearInterval(window._wkT);
      clearTimeout(window._dhPopT);
      return;
    }
    time -= 1;
    const tEl = document.getElementById("dh-t");
    const tBox = document.getElementById("dh-t-box");
    if (tEl) tEl.textContent = String(Math.max(0, time));
    if (tBox) {
      const isFever = time <= 7 && time > 0;
      tBox.classList.toggle("is-fever", isFever);
      if (isFever && !feverAnnounced) {
        feverAnnounced = true;
        setBanner("🔥 FEVER MODE! More Gold Ducks (👑 +3) popping!");
      }
    }
    if (time <= 0) {
      ended = true;
      clearInterval(window._wkT);
      clearTimeout(window._dhPopT);
      clearActive();
      if (score > 0) recordArcadeScore("Duck Hunt", score + " pts");
      setBanner(score >= 30 ? "🏆 SUPREME DUCK BONKER!" : (score >= 18 ? "🔥 LEGENDARY DUCK HUNTER!" : (score >= 10 ? "🦆 Nice bonking, Warden!" : "🦆 Warm-up complete — bonk 'em again!")));
      const endEl = document.getElementById("dh-end");
      if (endEl) {
        endEl.innerHTML = `<div class="dh-end-card"><h4>🏁 Time's Up! Score: ${score} pts</h4><p>Ducks bonked: <strong>${hits}</strong> · Best combo: <strong>×${bestCombo}</strong></p><button type="button" class="btn primary" onclick="startWhack()">🦆 Play Again</button></div>`;
      }
      toast("🦆 Duck Hunt Score: " + score + " pts!");
    }
  }, 1000);
}
window.startDuckHunt = startWhack;
