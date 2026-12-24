// ---------------------------------------------------------------------------
// FIRST-TIME VISITOR GATE ("Are you from 201?") + 6-QUESTION ALLIANCE QUIZ
// ---------------------------------------------------------------------------
const ALLIANCE_QUIZ_QUESTIONS = [
  {
    q: "1. Your average day in-game?",
    opts: [
      { badge: "🅰️", text: "Log in whenever I remember.", code: "ROF" },
      { badge: "🅱️", text: "Farm peacefully & worship the Squeak.", code: "NBD" },
      { badge: "🇨", text: "Check my crying bank account & bully Omar.", code: "SoA" },
      { badge: "🇩", text: "Follow a strict R4 checklist with a questionable pizza.", code: "HAV" }
    ]
  },
  {
    q: "2. Thoughts on pineapple on pizza?",
    opts: [
      { badge: "🅰️", text: "War crime… unless an Aussie leader orders it.", code: "HAV" },
      { badge: "🅱️", text: "Don't care, wake me up on the weekend.", code: "ROF" },
      { badge: "🇨", text: "Waste of money—buy a shop bundle instead.", code: "SoA" },
      { badge: "🇩", text: "Fine by me as long as the fields are full.", code: "NBD" }
    ]
  },
  {
    q: "3. Pick your spirit mascot:",
    opts: [
      { badge: "🅰️", text: "A chill koala with a black credit card.", code: "SoA" },
      { badge: "🅱️", text: "A naughty panda holding a rulebook.", code: "HAV" },
      { badge: "🇨", text: "A sleepy rat whispering \"Squeak!\"", code: "NBD" },
      { badge: "🇩", text: "A sloth in a hammock (back tomorrow).", code: "ROF" }
    ]
  },
  {
    q: "4. Omar appears in chat. You:",
    opts: [
      { badge: "🅰️", text: "Wave politely and log off.", code: "ROF" },
      { badge: "🅱️", text: "Grab popcorn and watch him get bullied.", code: "SoA" },
      { badge: "🇨", text: "Ask him for farm donations.", code: "NBD" },
      { badge: "🇩", text: "Check the R4 notes for the official Omar protocol.", code: "HAV" }
    ]
  },
  {
    q: "5. Your biggest in-game fear:",
    opts: [
      { badge: "🅰️", text: "A foreign alliance tagging me for a \"chat.\"", code: "SoA" },
      { badge: "🅱️", text: "A naughty panda ruining the organization.", code: "HAV" },
      { badge: "🇨", text: "Forgetting my shield while binge-watching TV.", code: "ROF" },
      { badge: "🇩", text: "Empty farms or the Squeak cult losing power.", code: "NBD" }
    ]
  },
  {
    q: "6. Your server motto:",
    opts: [
      { badge: "🅰️", text: "\"Just let me farm in peace—Squeak!\"", code: "NBD" },
      { badge: "🅱️", text: "\"Who needs savings when you have koalas?\"", code: "SoA" },
      { badge: "🇨", text: "\"It's just a game, I'll be back eventually.\"", code: "ROF" },
      { badge: "🇩", text: "\"Order is everything. Yes, pineapple belongs on pizza.\"", code: "HAV" }
    ]
  }
];
const ALLIANCE_QUIZ_RESULTS = {
  HAV: { title: "HAV — Haven", color: "#36d6a0", img: "./assets/bloomin-avatar.jpg", tagline: "Organized Chaos, Rulebooks & Pineapple Pizza", desc: "Order is everything — and yes, pineapple belongs on pizza when Queen Bloomin orders it. You thrive on clean R4 checklists, sharp SvS defense, and keeping naughty pandas in line." },
  SoA: { title: "SoA — Son of Anarchy", color: "#f5c451", img: "./assets/omar-poster.jpg", tagline: "Black Credit Cards, Koalas & Bullying Omar", desc: "Who needs savings when you have koalas and shop bundles? You're here for fierce rallies, popcorn-ready World Chat drama, and reminding Omar who's really running the show." },
  NBD: { title: "NBD — Never Bow Down", color: "#68b5ff", img: "./assets/squeak-poster.jpg", tagline: "Peaceful Farms & Devoted to the Squeak", desc: "Just let you farm in peace — Squeak! You bring the warmest vibes on Server 201, keep the fields full, and always show up with kindness and reinforcements when it counts." },
  ROF: { title: "ROF — Rise of Farkers", color: "#ff6b81", img: "./assets/sam-poster.jpg", tagline: "Sloth in a Hammock · Certified 🙄 Energy", desc: "It's just a game — you'll be back eventually! Maximum chill, weekend warrior energy, and Sam-approved 🙄 reactions. Just don't forget your shield while binge-watching TV." }
};
let _aqState = { step: "gate", from201: null, qIdx: 0, answers: [] };

function markOnboardSeen(extra) {
  const prev = safeJsonParse(safeStorageGet(ONBOARD_KEY, "{}"), {});
  safeStorageSet(ONBOARD_KEY, JSON.stringify(Object.assign(prev, { seen: true, at: Date.now() }, extra || {})));
}
function openAllianceQuizModal(startAtGate) {
  _aqState = { step: startAtGate === false ? "quiz" : "gate", from201: null, qIdx: 0, answers: [] };
  renderAllianceQuizModal();
}
function aqSetOrigin(is201) {
  _aqState.from201 = Boolean(is201);
  markOnboardSeen({ from201: Boolean(is201) });
  _aqState.step = is201 ? "quiz" : "outsider";
  _aqState.qIdx = 0;
  _aqState.answers = [];
  renderAllianceQuizModal();
}
function aqPickOption(code) {
  _aqState.answers[_aqState.qIdx] = code;
  if (_aqState.qIdx + 1 < ALLIANCE_QUIZ_QUESTIONS.length) {
    _aqState.qIdx++;
    _aqState.step = "quiz";
  } else {
    _aqState.step = "result";
    markOnboardSeen({ completedQuiz: true });
  }
  renderAllianceQuizModal();
}
function aqPrevQuestion() {
  if (_aqState.qIdx > 0) {
    _aqState.qIdx--;
    renderAllianceQuizModal();
  } else {
    _aqState.step = "gate";
    renderAllianceQuizModal();
  }
}
function aqSkip() {
  markOnboardSeen({ skipped: true });
  closeModal();
}
function renderAllianceQuizModal() {
  if (_aqState.step === "gate") {
    openModal(`
      <div style="text-align:center;padding:0.35rem 0;">
        <div class="kicker">${esc(t("quiz.gateKicker"))}</div>
        <h2 class="news-serif" style="font-size:1.7rem;margin:0.2rem 0 0.5rem;">${esc(t("quiz.gateTitle"))}</h2>
        <p style="color:var(--text-dim);font-size:0.9rem;margin:0 auto 1.2rem;max-width:440px;">${esc(t("quiz.gateDesc"))}</p>
        <div style="display:flex;flex-direction:column;gap:0.65rem;max-width:380px;margin:0 auto;">
          <button type="button" class="btn gold" style="padding:0.85rem 1.1rem;font-size:0.95rem;" onclick="aqSetOrigin(true)">${esc(t("quiz.gateYes"))}</button>
          <button type="button" class="btn" style="padding:0.82rem 1.1rem;font-size:0.92rem;" onclick="aqSetOrigin(false)">${esc(t("quiz.gateNo"))}</button>
        </div>
        <div style="margin-top:0.95rem;">
          <button type="button" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;cursor:pointer;text-decoration:underline;" onclick="aqSkip()">${esc(t("quiz.skipNow"))}</button>
        </div>
      </div>
    `);
    return;
  }
  if (_aqState.step === "outsider") {
    openModal(`
      <div style="text-align:center;padding:0.35rem 0;">
        <div class="kicker">${esc(t("quiz.outKicker"))}</div>
        <h2 class="news-serif" style="font-size:1.65rem;margin:0.2rem 0 0.55rem;">${esc(t("quiz.outTitle"))}</h2>
        <p style="color:var(--text-dim);font-size:0.9rem;margin:0 auto 1.15rem;max-width:460px;">${esc(t("quiz.outDesc"))}</p>
        <div style="display:flex;flex-direction:column;gap:0.6rem;max-width:380px;margin:0 auto;">
          <button type="button" class="btn gold" style="padding:0.8rem 1rem;" onclick="_aqState.step='quiz';renderAllianceQuizModal()">${esc(t("quiz.takeQuiz"))}</button>
          <button type="button" class="btn" style="padding:0.75rem 1rem;" onclick="aqSkip();navigate('migrate')">${esc(t("quiz.checkMigrate"))}</button>
          <button type="button" class="btn" style="padding:0.72rem 1rem;opacity:0.85;" onclick="aqSkip()">${esc(t("quiz.exploreBtn"))}</button>
        </div>
      </div>
    `);
    return;
  }
  if (_aqState.step === "quiz") {
    const total = ALLIANCE_QUIZ_QUESTIONS.length;
    const cur = ALLIANCE_QUIZ_QUESTIONS[_aqState.qIdx];
    const pct = Math.round(((_aqState.qIdx + 1) / total) * 100);
    openModal(`
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.45rem;">
          <span class="kicker" style="margin:0;">${esc(t("quiz.quizKicker"))}</span>
          <span class="chip" style="font-size:0.68rem;">${_aqState.qIdx + 1} / ${total}</span>
        </div>
        <div style="height:6px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;margin-bottom:1rem;">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#f3d285,#d4a03d);border-radius:999px;transition:width 0.25s ease;"></div>
        </div>
        <h3 class="news-serif" style="font-size:1.3rem;margin:0 0 0.85rem;color:#faf8f4;">${esc(cur.q)}</h3>
        <div style="display:flex;flex-direction:column;gap:0.55rem;">
          ${cur.opts.map(o => `
            <button type="button" class="btn" style="justify-content:flex-start;text-align:left;padding:0.78rem 0.9rem;line-height:1.38;width:100%;" onclick="aqPickOption('${o.code}')">
              <span style="font-size:1.1rem;flex-shrink:0;">${o.badge}</span>
              <span>${esc(o.text)}</span>
            </button>
          `).join("")}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:1rem;">
          <button type="button" class="btn" style="padding:0.42rem 0.78rem;font-size:0.8rem;" onclick="aqPrevQuestion()">${esc(t("quiz.backBtn"))}</button>
          <button type="button" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;cursor:pointer;" onclick="aqSkip()">${esc(t("quiz.skipQuiz"))}</button>
        </div>
      </div>
    `);
    return;
  }
  // Result screen
  const counts = { HAV: 0, SoA: 0, NBD: 0, ROF: 0 };
  _aqState.answers.forEach(c => { if (counts[c] !== undefined) counts[c]++; });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const winCode = sorted[0][0];
  const res = ALLIANCE_QUIZ_RESULTS[winCode];
  const shareText = `🏛️ I took the Cellblock 201 Alliance Quiz and got [${winCode}] ${res.title.split(" — ")[1]}! (${res.tagline})`;
  openModal(`
    <div style="text-align:center;">
      <div class="kicker">${esc(t("quiz.matchKicker"))}</div>
      <img src="${esc(safeImgSrc(res.img, "./assets/hero-bg.jpg"))}" alt="${esc(res.title)}" decoding="async" style="width:108px;height:108px;border-radius:20px;object-fit:cover;object-position:top center;border:3px solid ${safeHexColor(res.color)};margin:0.35rem auto 0.7rem;display:block;box-shadow:0 10px 28px rgba(0,0,0,0.5);">
      <h2 class="news-serif" style="font-size:1.65rem;color:${safeHexColor(res.color)};margin:0;">${esc(res.title)}</h2>
      <div style="font-size:0.84rem;font-weight:700;color:var(--gold-soft);margin:0.25rem 0 0.65rem;">${esc(res.tagline)}</div>
      <p style="color:var(--text-dim);font-size:0.9rem;line-height:1.55;margin:0 auto 0.95rem;max-width:460px;">${esc(res.desc)}</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.4rem;margin-bottom:1.1rem;">
        ${sorted.map(([k, v]) => `<span class="chip" style="${k === winCode ? `border-color:${safeHexColor(res.color)};color:${safeHexColor(res.color)};` : "opacity:0.72;"}">${esc(k)}: ${v}/6</span>`).join("")}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.55rem;justify-content:center;">
        <button type="button" class="btn gold" onclick="copyTextValue('${escJs(shareText)}','📋 Result copied — paste it in Server 201 chat!')">${esc(t("quiz.copyResult"))}</button>
        <button type="button" class="btn" onclick="openAllianceQuizModal(false)">${esc(t("quiz.retakeBtn"))}</button>
        <button type="button" class="btn" onclick="closeModal()">${esc(t("quiz.enterHub"))}</button>
      </div>
    </div>
  `);
}
function maybeShowFirstTimeQuiz() {
  try {
    const saved = safeJsonParse(safeStorageGet(ONBOARD_KEY, null), null);
    if (saved && saved.seen) return;
    if (state.maintenance && state.maintenance.active && !isSamAdmin()) return;
    const mr = document.getElementById("modal-root");
    if (mr && mr.innerHTML.trim().length > 0) return;
    openAllianceQuizModal(true);
  } catch (e) {}
}
