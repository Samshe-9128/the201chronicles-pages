// ---------------------------------------------------------------------------
// PAGE RENDERERS
// ---------------------------------------------------------------------------
function renderHub() {
  const riddlesList = Array.isArray(state.riddles) ? state.riddles : [];
  const solvedList = Array.isArray(state.solvedRiddles) ? state.solvedRiddles : [];
  const hubIdx = riddlesList.length ? (ui.hubRiddleIdx % riddlesList.length) : 0;
  const r = riddlesList[hubIdx] || DEFAULT_STATE.riddles[0];
  const cfg = state.siteConfig || {};
  const isEn = getActiveLang() === "en";
  const heroKicker = isEn ? (cfg.heroKicker || t("heroKicker")) : t("heroKicker");
  const heroTitle = isEn ? (cfg.heroTitleEn || t("heroTitle")) : t("heroTitle");
  const heroDesc = isEn ? (cfg.heroDescEn || t("heroDesc")) : t("heroDesc");
  const alliancesList = getAlliances();
  const giftList = state.giftCodes || [];
  return `
  <div class="mob-only mob-hub-top">
    <div class="mob-story-ring" aria-label="Server 201 Spotlights">
      ${alliancesList.map(a => `
        <button type="button" class="mob-story-bubble" style="--ring:${esc(a.color)};" onclick="openSpotlightSheet('alliance','${escJs(a.code)}')">
          <span class="mob-story-av"><img src="${esc(a.img)}" alt="${esc(a.code)}" loading="lazy" decoding="async"></span>
          <span class="mob-story-lbl notranslate">${esc(a.code)}</span>
        </button>`).join("")}
      <button type="button" class="mob-story-bubble" style="--ring:#f5c451;" onclick="openSpotlightSheet('riddle','${hubIdx}')">
        <span class="mob-story-av mob-story-ic">${typeof mobIconSvg === "function" ? mobIconSvg("puzzle", true, "mob-story-svg") : "🧩"}</span>
        <span class="mob-story-lbl">${esc(t("riddleDay").split(" ")[0] || "Riddle")}</span>
      </button>
      <button type="button" class="mob-story-bubble" style="--ring:#36d6a0;" onclick="openSpotlightSheet('omar','latest')">
        <span class="mob-story-av mob-story-ic">${typeof mobIconSvg === "function" ? mobIconSvg("tv", true, "mob-story-svg") : "📺"}</span>
        <span class="mob-story-lbl notranslate">Omar TV</span>
      </button>
    </div>
    <section class="mob-bento-hero">
      <div class="mob-bento-head">
        <div class="kicker" style="margin:0;">${esc(heroKicker)}</div>
        <h1 class="mob-bento-title" data-edit-text="hero-title">${esc(eText("hero-title", heroTitle))}</h1>
      </div>
      <button type="button" id="mob-next-event-pill" class="mob-next-event-pill" onclick="ui.alliancesTab='upcoming';navigate('alliances')">
        <span class="mob-live-dot"></span>
        <span class="mob-next-ev-txt">${esc(t("calcSt"))}</span>
      </button>
      <div class="mob-cta-grid">
        <button type="button" class="btn primary mob-cta-btn" onclick="openAllianceQuizModal(true)"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("quiz", true, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(t("quizBtn")) : t("quizBtn"))}</span></button>
        <button type="button" class="btn mob-cta-btn" onclick="navigate('whoami')"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("whoami", false, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(t("whoAmIBtn")) : t("whoAmIBtn"))}</span></button>
        <button type="button" class="btn gold-outline mob-cta-btn" onclick="navigate('vip')"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("vip", false, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(t("openVip")) : t("openVip"))}</span></button>
        <button type="button" class="btn mob-cta-btn" onclick="navigate('board')"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("board", false, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(t("openBoard")) : t("openBoard"))}</span></button>
      </div>
    </section>
    ${giftList.length ? `
    <div class="mob-gift-bar">
      <div class="mob-gift-head">
        <span class="mob-gift-kicker"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("gift", true, "mob-kicker-svg") : "🎁"}</span><span>${esc(t("hub.giftCodes"))}</span></span>
      </div>
      <div class="mob-gift-strip">
        ${giftList.map(g => `
          <button type="button" class="mob-gift-chip" onclick="copyGiftChip(this,'${escJs(g.code)}','${escJs(t("hub.codeCopied"))}')">
            <code class="notranslate">${esc(g.code)}</code>
            <span class="mob-gift-copy">${typeof mobIconSvg === "function" ? mobIconSvg("copy", false, "mob-copy-svg") : "📋"}</span>
          </button>`).join("")}
      </div>
    </div>` : ""}
  </div>

  ${typeof renderXmasHubStageHtml === "function" ? renderXmasHubStageHtml() : ""}
  <section class="hero desk-only-grid">
    <div>
      <div class="kicker">${esc(heroKicker)}</div>
      <h1 data-edit-text="hero-title" style="font-size:clamp(2rem,4.5vw,3rem);line-height:1.08;">${esc(eText("hero-title", heroTitle))}</h1>
      <p data-edit-text="hero-desc" style="color:var(--text-dim);margin:0.65rem 0 1.25rem;max-width:560px;">${esc(eText("hero-desc", heroDesc))}</p>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
        <button class="btn primary" onclick="openAllianceQuizModal(true)">${esc(t("quizBtn"))}</button>
        <button class="btn" onclick="navigate('whoami')">${esc(t("whoAmIBtn"))}</button>
        <button class="btn" style="border-color:rgba(230,184,92,0.45);color:#f5d387;" onclick="navigate('vip')">🔐 ${esc(t("openVip"))}</button>
        <button class="btn" onclick="navigate('board')">📋 ${esc(t("openBoard"))}</button>
      </div>
    </div>
    <div class="card gold" style="background:rgba(11,18,36,0.72);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="chip gold">🧩 ${esc(t("riddleDay"))}</span>
        <span style="font-size:0.76rem;color:var(--text-muted);">${riddlesList.filter(x => solvedList.includes(x.id)).length}/${riddlesList.length}</span>
      </div>
      <p style="font-size:1.05rem;font-weight:600;margin:0.75rem 0;">“<span ${typeof trAttr === "function" ? trAttr(r.clue, "riddle:" + hubIdx) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("riddle:" + hubIdx, r.clue)) || r.clue)}</span>”</p>
      <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
        <button class="btn primary" onclick="ui.riddleIdx=${hubIdx};ui.showHint=false;ui.riddleFeedback='';navigate('whoami')">${esc(t("guessBtn"))}</button>
        <button class="btn" onclick="pickRandomHubRiddle()" title="Random riddle" aria-label="Random riddle">🎲</button>
        <button class="btn" onclick="toast('Hint: ${escJs(r.hint)}')" title="Show hint" aria-label="Show hint">💡</button>
      </div>
    </div>
  </section>

  ${renderHomeNewsSection()}

  <div class="section-head desk-only-flex">
    <h2>${esc(t("alliancesTitle"))}</h2>
    <button class="btn" onclick="navigate('alliances')">${esc(t("eventsBtn"))}</button>
  </div>
  <div class="grid-4 alliance-grid desk-only-grid">
    ${alliancesList.map(a => `
      <div class="card alliance-card leader-card" style="--ldr:${esc(a.color)};text-align:center;cursor:pointer;align-items:center;" onclick="navigate('alliances')">
        <img loading="lazy" decoding="async" data-edit-img="alliance-${esc(a.code)}" src="${esc(a.img)}" alt="${esc(a.name)}" style="width:96px;height:96px;border-radius:18px;object-fit:cover;border:2px solid ${esc(a.color)};box-shadow:0 6px 18px rgba(0,0,0,0.45);margin:0 auto 0.45rem;display:block;">
        <div class="alliance-code-serif notranslate">${esc(a.code)}</div>
        <div class="alliance-title-clean notranslate">${esc(a.name)}</div>
        <div class="alliance-lead-pill notranslate">👑 ${esc(a.lead)}</div>
      </div>`).join("")}
  </div>

  <div class="grid-3 desk-only-grid" style="margin-top:1.5rem;">
    <div class="card glow">
      <span class="chip">${esc(t("omarChip"))}</span>
      <h3 style="margin-top:0.55rem;">${esc(t("omarTitle"))}</h3>
      <p style="font-size:0.88rem;color:var(--text-dim);">${esc(t("omarDesc"))}</p>
      <button class="btn primary" onclick="navigate('omar')">${esc(t("watchBtn"))}</button>
    </div>
    <div class="card gold">
      <span class="chip gold">${esc(t("vipChip"))}</span>
      <h3 style="margin-top:0.55rem;">${esc(t("vipTitle"))}</h3>
      <p style="font-size:0.88rem;color:var(--text-dim);">${esc(t("vipDesc"))}</p>
      <button class="btn gold" onclick="navigate('vip')">🔐 ${esc(t("openVip"))}</button>
    </div>
    <div class="card">
      <span class="chip sky">${esc(t("boardChip"))}</span>
      <h3 style="margin-top:0.55rem;">${esc(t("boardCardTitle"))}</h3>
      <p style="font-size:0.88rem;color:var(--text-dim);">${esc(t("boardCardDesc"))}</p>
      <button class="btn" onclick="navigate('board')">${esc(t("openBtn"))}</button>
    </div>
  </div>

  <div class="grid-2 desk-only-grid" style="margin-top:1.5rem;">
    <div class="card">
      <div class="kicker">${esc(t("clockKicker"))}</div>
      <h3 style="margin-top:0.25rem;">${esc(t("nextEventTitle"))}</h3>
      <div id="next-event-box" style="margin-top:0.65rem;padding:0.85rem;border-radius:12px;background:var(--bg-2);border:1px solid var(--border);">
        <div style="font-size:0.82rem;color:var(--text-muted);">${esc(t("calcSt"))}</div>
      </div>
    </div>
    <div class="card gold">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
        <div><div class="kicker">${esc(t("hub.freeRewards"))}</div><h3 style="margin-top:0.2rem;">${esc(t("hub.giftCodes"))}</h3></div>
        ${!isLoggedIn()
          ? `<button class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;" onclick="navigate('vip')">🔒 ${esc(t("signInBtn"))}</button>`
          : (!isSamAdmin() ? `<button class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;" onclick="openAddGiftCodeModal()">${esc(t("hub.suggest"))}</button>` : "")}
      </div>
      <div style="display:flex;flex-direction:column;gap:0.5rem;margin-top:0.65rem;">
        ${giftList.length ? giftList.map((g) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;padding:0.55rem 0.75rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);">
            <div><code class="notranslate" style="color:var(--gold-soft);font-size:0.95rem;font-weight:800;">${esc(g.code)}</code> <span ${typeof trAttr === "function" ? trAttr(g.reward || "") : ""} style="font-size:0.78rem;color:var(--text-muted);margin-left:0.35rem;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", g.reward || "")) || g.reward || "")}</span></div>
            <div style="display:flex;gap:0.35rem;">
              <button class="btn primary" style="padding:0.26rem 0.55rem;font-size:0.82rem;" title="${esc(t("hub.copyCode"))}" aria-label="${esc(t("hub.copyCode"))}" onclick="copyTextValue('${escJs(g.code)}','${escJs(t("hub.codeCopied"))}')">📋</button>
            </div>
          </div>`).join("") : `<div style="font-size:0.84rem;color:var(--text-muted);">${esc(t("hub.noGiftCodes"))}</div>`}
      </div>
    </div>
  </div>

  <div class="section-head">
    <h2>${esc(t("hub.pollsTitle"))}</h2>
    ${!isLoggedIn() ? `<button class="btn" style="font-size:0.76rem;" onclick="navigate('vip')">🔒 ${esc(t("signInBtn"))}</button>` : (!isSamAdmin() ? `<button class="btn gold" style="font-size:0.78rem;" onclick="openAddPollModal()">${esc(t("hub.suggestPoll"))}</button>` : "")}
  </div>
  <div class="grid-2">
    ${(state.polls || []).length ? (state.polls || []).map((pl, pi) => {
      const totalV = (pl.votes || []).reduce((a, b) => a + Number(b || 0), 0);
      const myVote = (state.votedPolls || {})[pl.id];
      return `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;margin-bottom:0.65rem;">
          <h3 ${typeof trAttr === "function" ? trAttr(pl.q, "poll:" + pi) : ""} style="margin:0;font-size:1.02rem;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("poll:" + pi, pl.q)) || pl.q)}</h3>
          <div style="display:flex;align-items:center;gap:0.3rem;flex-shrink:0;">${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("poll", pi) : ""}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.45rem;">
          ${(pl.opts || []).map((opt, oi) => {
            const v = Number((pl.votes || [])[oi] || 0);
            const pct = totalV ? Math.round((v / totalV) * 100) : 0;
            const picked = myVote === oi;
            return `<button type="button" onclick="votePoll(${pi},${oi})" style="position:relative;overflow:hidden;text-align:left;padding:0.55rem 0.75rem;border-radius:10px;border:1px solid ${picked ? 'var(--gold)' : 'var(--border)'};background:var(--bg-2);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
              <span style="position:absolute;inset:0 auto 0 0;width:${pct}%;background:${picked ? 'rgba(230,184,92,0.24)' : 'rgba(230,184,92,0.11)'};pointer-events:none;"></span>
              <span style="position:relative;z-index:1;font-weight:${picked ? '700' : '500'};">${picked ? '✅ ' : ''}<span ${typeof trAttr === "function" ? trAttr(opt, "poll:" + pi) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("poll:" + pi, opt)) || opt)}</span></span>
              <span style="position:relative;z-index:1;font-size:0.78rem;color:var(--gold-soft);font-weight:700;">${pct}% (${v})</span>
            </button>`;
          }).join("")}
        </div>
        <div style="font-size:0.74rem;color:var(--text-muted);margin-top:0.55rem;">${totalV} ${esc(t("hub.votes"))} · ${esc(myVote !== undefined ? t("hub.youVoted") : t("hub.clickToVote"))}</div>
      </div>`;
    }).join("") : `<div class="card" style="color:var(--text-muted);">${esc(t("hub.noPolls"))}</div>`}
  </div>

  <div class="card gold" style="margin-top:1.5rem;display:flex;flex-wrap:wrap;gap:1.25rem;align-items:center;justify-content:space-between;">
    <div style="display:flex;gap:1.1rem;align-items:center;flex-wrap:wrap;">
      <img loading="lazy" decoding="async" src="./assets/bloomin-poster.jpg" alt="Server 201 Wanted Poster" style="width:110px;border-radius:12px;border:2px solid var(--gold);cursor:pointer;" onclick="openPosterModal()">
      <div>
        <div class="kicker" style="color:var(--gold);">${esc(t("hub.recruitingKicker"))}</div>
        <h3 style="font-size:1.35rem;">${esc(t("hub.recruitingTitle"))}</h3>
        <p style="font-size:0.88rem;color:var(--text-dim);margin:0;">${esc(t("hub.recruitingDesc"))}</p>
      </div>
    </div>
    <button class="btn gold" onclick="navigate('migrate')">${esc(t("hub.applyBtn"))}</button>
  </div>`;
}

function renderWhoAmI() {
  const riddlesList = Array.isArray(state.riddles) ? state.riddles : [];
  const solvedList = Array.isArray(state.solvedRiddles) ? state.solvedRiddles : [];
  const curIdx = riddlesList.length ? (ui.riddleIdx % riddlesList.length) : 0;
  const r = riddlesList[curIdx] || DEFAULT_STATE.riddles[0];
  const solved = solvedList.includes(r.id);
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("whoami.kicker"))}</div>
      <h1>${esc(t("whoami.title"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${esc(t("whoami.desc"))}</p>
    </div>
    <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;">
      <span class="chip">✅ ${riddlesList.filter(x => solvedList.includes(x.id)).length}/${riddlesList.length}</span>
      <span class="chip gold">🔥 ${state.riddleStreak || 0}</span>
      ${!hasPerm("riddles") ? `<button class="btn gold" onclick="openSubmitRiddleModal()">${esc(t("hub.suggest"))}</button>` : ""}
    </div>
  </div>

  <div class="card glow" style="max-width:720px;margin:1.25rem auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
      <span class="chip">${esc(t("whoami.riddleBadge"))}</span>
      <div style="display:flex;align-items:center;gap:0.4rem;">
        ${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("riddle", curIdx) : ""}
        ${solved ? `<span class="chip">${esc(t("whoami.solved"))}</span>` : `<span style="font-size:0.78rem;color:var(--text-muted);">${esc(t("whoami.by"))} <span class="notranslate">${esc(r.author)}</span></span>`}
      </div>
    </div>
    <p style="font-size:1.3rem;font-weight:700;line-height:1.45;margin:1.15rem 0;">“<span ${typeof trAttr === "function" ? trAttr(r.clue, "riddle:" + curIdx) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("riddle:" + curIdx, r.clue)) || r.clue)}</span>”</p>
    ${ui.showHint ? `<div class="card" style="background:var(--bg-2);margin-bottom:0.9rem;font-size:0.9rem;color:var(--gold);">${esc(t("whoami.hintLabel"))}: <span ${typeof trAttr === "function" ? trAttr(r.hint, "riddle:" + curIdx) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("riddle:" + curIdx, r.hint)) || r.hint)}</span></div>` : ""}
    <form onsubmit="checkRiddle(event)">
      <div style="display:flex;gap:0.5rem;">
        <input class="input" name="guess" placeholder="${esc(t("whoami.guessPh"))}" autocomplete="off" required>
        <button type="submit" class="btn primary">${esc(t("whoami.goBtn"))}</button>
      </div>
    </form>
    ${ui.riddleFeedback ? `<div style="margin-top:0.85rem;font-weight:700;color:${ui.riddleFeedback.startsWith('✅') ? '#5be6b6' : 'var(--rose)'};">${esc(ui.riddleFeedback)}</div>` : ""}
    <div style="display:flex;flex-wrap:wrap;gap:0.45rem;margin-top:1.15rem;">
      <button class="btn" onclick="ui.showHint=!ui.showHint;render()">${esc(t("whoami.hintLabel"))}</button>
      <button class="btn" onclick="ui.riddleFeedback='${escJs(t("whoami.answerPrefix"))}: ${escJs(r.answer)}';render()">${esc(t("whoami.revealBtn"))}</button>
      <button class="btn gold" onclick="pickRandomRiddle()">${esc(t("whoami.nextBtn"))}</button>
    </div>
  </div>`;
}

function openSubmitRiddleModal() {
  openModal(`
    <h3>📋 ${isSamAdmin() ? "Add / Paste Riddles" : "Suggest a Riddle for Approval"}</h3>
    <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 0.65rem;">Add one riddle below, or paste multiple lines using <code>Riddle | Answer | Hint</code>.</p>
    <form onsubmit="addRiddle(event)">
      ${!isLoggedIn() ? `<label class="field-label">Your Name (optional)</label><input class="input" name="author" maxlength="40" placeholder="e.g. Inmate 201">` : ""}
      <label class="field-label">Riddle(s) *</label>
      <textarea class="textarea" name="clue" required placeholder="Single riddle OR paste multiple lines:&#10;I love belly dancing... | Omar | SoA Lead"></textarea>
      <div class="grid-2" style="gap:0.65rem;">
        <div><label class="field-label">Answer (for single riddle)</label><input class="input" name="answer" placeholder="e.g. Omar"></div>
        <div><label class="field-label">Hint (optional)</label><input class="input" name="hint" placeholder="Clue or hint"></div>
      </div>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${hasPerm("riddles") ? "+ Publish Riddle(s)" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}

function getOmarVideoSlug(v) {
  return String((v && (v.youtubeId || v.id)) || "").trim();
}

function getOmarShareUrl(slug) {
  const base = (location.origin && location.origin !== "null")
    ? (location.origin + location.pathname)
    : location.href.split("#")[0];
  return base + "#/omar/" + encodeURIComponent(String(slug || "").trim());
}

function openOmarWatch(slug) {
  const clean = String(slug || "").trim();
  if (!clean) return;
  if (typeof cleanupBeforeRouteChange === "function") cleanupBeforeRouteChange("omar");
  ui.activeOmarVideoId = clean;
  ui.route = "omar";
  try { window.history.pushState(null, "", "#/omar/" + encodeURIComponent(clean)); } catch (e) {
    try { window.history.replaceState(null, "", "#/omar/" + encodeURIComponent(clean)); } catch (_) {}
  }
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
}

function closeOmarWatch() {
  ui.activeOmarVideoId = null;
  try { window.history.replaceState(null, "", "#/omar"); } catch (e) {}
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
}

function toggleOmarCinemaMode() {
  ui.omarCinemaMode = !ui.omarCinemaMode;
  render();
}

function copyOmarShareLink(slug, btnEl) {
  const url = getOmarShareUrl(slug);
  const doneMsg = "🔗 Shareable Omar TV link copied!";
  if (typeof copyTextValue === "function") {
    copyTextValue(url, doneMsg);
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => toast(doneMsg)).catch(() => toast(url));
  } else {
    toast(url);
  }
  if (btnEl && btnEl.isConnected) {
    const prev = btnEl.dataset.origLabel || btnEl.innerHTML;
    btnEl.dataset.origLabel = prev;
    btnEl.classList.add("is-copied");
    btnEl.innerHTML = "✓ Copied!";
    clearTimeout(btnEl._cpTimer);
    btnEl._cpTimer = setTimeout(() => {
      if (btnEl.isConnected) {
        btnEl.classList.remove("is-copied");
        btnEl.innerHTML = prev;
      }
    }, 1800);
  }
}

async function shareOmarVideo(slug, title) {
  const url = getOmarShareUrl(slug);
  const shareTitle = title ? `${title} · Omar TV · Cellblock 201` : "Omar TV · Cellblock 201";
  if (navigator.share) {
    try { await navigator.share({ title: shareTitle, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  copyOmarShareLink(slug);
}

function renderOmarWatchPage(video, list, activeIdx) {
  const isLocalFile = location.protocol === "file:";
  const slug = getOmarVideoSlug(video);
  const ytId = typeof safeYtId === "function" ? safeYtId(video.youtubeId) : String(video.youtubeId || "").trim();
  const shareUrl = getOmarShareUrl(slug);
  const prevVid = list.length > 1 ? list[(activeIdx - 1 + list.length) % list.length] : null;
  const nextVid = list.length > 1 ? list[(activeIdx + 1) % list.length] : null;
  const cinema = Boolean(ui.omarCinemaMode);
  const embedSrc = ytId ? `https://www.youtube-nocookie.com/embed/${esc(ytId)}?autoplay=1&rel=0&modestbranding=1` : "";

  return `
  <section class="omar-watch-page">
    <div class="omar-watch-topbar">
      <button type="button" class="btn omar-back-btn" onclick="closeOmarWatch()">
        <span aria-hidden="true">←</span>
        <span>All Omar Videos</span>
      </button>
      <div class="omar-watch-top-actions">
        <button type="button" class="btn desk-only ${cinema ? "primary" : ""}" onclick="toggleOmarCinemaMode()" title="${cinema ? "Switch to Standard View" : "Expand Cinema Wide Player"}">${cinema ? "◫ Standard" : "🖥️ Cinema Mode"}</button>
        <button type="button" class="btn gold" onclick="copyOmarShareLink('${escJs(slug)}', this)">🔗 Copy Link</button>
        <button type="button" class="btn" onclick="shareOmarVideo('${escJs(slug)}','${escJs(video.title || "Omar TV")}')">📤 Share</button>
      </div>
    </div>

    <div class="omar-watch-layout ${cinema ? "is-cinema" : ""}">
      <div class="omar-watch-main">
        <div class="omar-player-stage">
          <div class="omar-player-glow" aria-hidden="true"></div>
          <div class="omar-player-frame">
            ${isLocalFile
              ? `<div class="omar-local-fallback">
                  ${ytId ? `<img src="https://i.ytimg.com/vi/${esc(ytId)}/hqdefault.jpg" alt="${esc(video.title)}" class="omar-local-bg">` : ""}
                  <div class="omar-local-scrim">
                    <div class="omar-local-badge">📺 Built-In Cinema Player</div>
                    <h3>${esc(video.title)}</h3>
                    <p>YouTube blocks inline embeds on <code>file://</code>. Open via <code>OPEN-IN-CHROME.bat</code> or the live website to play directly inside this cinema player.</p>
                    <div style="display:flex;gap:0.55rem;flex-wrap:wrap;justify-content:center;">
                      ${ytId ? `<a class="btn gold" href="https://www.youtube.com/watch?v=${esc(ytId)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">▶ Watch on YouTube ↗</a>` : ""}
                      <button type="button" class="btn" onclick="copyOmarShareLink('${escJs(slug)}', this)">🔗 Copy Website Link</button>
                    </div>
                  </div>
                </div>`
              : (ytId
                ? `<iframe class="omar-player-iframe" src="${embedSrc}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen title="${esc(video.title)}"></iframe>`
                : `<div class="omar-local-fallback"><div class="omar-local-scrim"><div style="font-size:2rem;">📺</div><h3>Video link unavailable</h3><p>This slot does not have a YouTube video ID yet.</p></div></div>`)}
          </div>
        </div>

        <div class="card omar-now-playing">
          <div class="omar-np-head">
            <div class="omar-np-badges">
              <span class="omar-live-pill"><span class="omar-live-dot" aria-hidden="true"></span>NOW PLAYING</span>
              ${activeIdx >= 0 ? `<span class="chip">Video ${activeIdx + 1} of ${list.length}</span>` : `<span class="chip">Shared Video</span>`}
            </div>
            ${list.length > 1 ? `<div class="omar-np-nav">
              <button type="button" class="btn omar-step-btn" onclick="openOmarWatch('${escJs(getOmarVideoSlug(prevVid))}')">← Prev</button>
              <button type="button" class="btn omar-step-btn" onclick="openOmarWatch('${escJs(getOmarVideoSlug(nextVid))}')">Next →</button>
            </div>` : ""}
          </div>

          <h1 class="omar-np-title">${esc(video.title || "Omar TV Video")}</h1>
          ${video.note ? `<p class="omar-np-note">${esc(video.note)}</p>` : ""}

          <div class="omar-share-box">
            <div class="omar-share-label">
              <span>🔗 Direct Shareable Link</span>
              <span class="omar-share-hint">Anyone with this link lands right on this video</span>
            </div>
            <div class="omar-share-row">
              <input type="text" class="input omar-share-url" value="${esc(shareUrl)}" readonly aria-label="Shareable video link" onclick="this.select()">
              <button type="button" class="btn gold omar-copy-btn" onclick="copyOmarShareLink('${escJs(slug)}', this)">📋 Copy Link</button>
              ${ytId ? `<a class="btn omar-yt-btn" href="https://www.youtube.com/watch?v=${esc(ytId)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">YouTube ↗</a>` : ""}
            </div>
          </div>

          <div class="omar-creator-strip">
            <img src="./assets/omar-poster.jpg" alt="OmarTawGaming" class="omar-creator-avatar" onclick="openOmarPosterModal()">
            <div class="omar-creator-meta">
              <div class="omar-creator-name">OmarTawGaming <span class="chip" style="font-size:0.68rem;padding:0.1rem 0.45rem;">SoA · Server 201</span></div>
              <div class="omar-creator-sub">@omartaw1 · Lands of Jail Guides, SvS Battles &amp; Highlights</div>
            </div>
            <a class="btn primary" href="${esc(LOCKED_OMAR_CHANNEL_URL)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">📺 Channel ↗</a>
          </div>
        </div>
      </div>

      <aside class="card omar-upnext-panel" aria-label="Up Next Playlist">
        <div class="omar-upnext-head">
          <div>
            <div class="kicker" style="margin-bottom:0.15rem;">OMAR TV PLAYLIST</div>
            <h3>Up Next</h3>
          </div>
          <span class="chip">${list.length} ${list.length === 1 ? "video" : "videos"}</span>
        </div>
        <div class="omar-upnext-list">
          ${list.map((v, i) => {
            const vSlug = getOmarVideoSlug(v);
            const isCurr = vSlug === slug;
            return `
            <button type="button" class="omar-upnext-item ${isCurr ? "is-active" : ""}" onclick="openOmarWatch('${escJs(vSlug)}')">
              <div class="omar-upnext-thumb">
                ${v.youtubeId
                  ? `<img loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${esc(v.youtubeId)}/mqdefault.jpg" alt="${esc(v.title)}">`
                  : `<div class="omar-upnext-ph">📺</div>`}
                <span class="omar-upnext-badge">${isCurr ? "▶ Playing" : `#${i + 1}`}</span>
              </div>
              <div class="omar-upnext-info">
                <div class="omar-upnext-title">${esc(v.title)}</div>
                ${v.note ? `<div class="omar-upnext-note">${esc(v.note)}</div>` : ""}
              </div>
            </button>`;
          }).join("")}
        </div>
      </aside>
    </div>
  </section>`;
}

function renderOmarTV() {
  const list = Array.isArray(state.omarVideos) ? state.omarVideos : [];
  if (ui.activeOmarVideoId) {
    const target = String(ui.activeOmarVideoId).trim();
    const activeIdx = list.findIndex(v => v && (String(v.youtubeId || "") === target || String(v.id || "") === target));
    if (activeIdx >= 0) {
      return renderOmarWatchPage(list[activeIdx], list, activeIdx);
    }
    if (typeof _cloudSyncDone !== "undefined" && !_cloudSyncDone) {
      return `<section><div class="card" style="text-align:center;padding:2.5rem 1rem;color:var(--text-dim);">📺 Loading Omar TV player…</div></section>`;
    }
    if (/^[A-Za-z0-9_-]{11}$/.test(target)) {
      return renderOmarWatchPage({
        id: "yt-" + target,
        youtubeId: target,
        title: "Omar TV — Featured Video",
        note: "OmarTawGaming (@omartaw1) · Shared Server 201 Video"
      }, list, -1);
    }
    ui.activeOmarVideoId = null;
  }

  const isLocalFile = location.protocol === "file:";
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("omar.kicker"))}</div>
      <h1>${esc(t("omar.title"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${isLocalFile ? "Double-click <code>OPEN-IN-CHROME.bat</code> in your project folder to play videos directly inside the built-in player (YouTube blocks inline embeds on <code>file://</code>)." : esc(t("omar.desc"))}</p>
    </div>
    <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
      <a class="btn primary" href="${esc(LOCKED_OMAR_CHANNEL_URL)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">📺 @omartaw1 ↗</a>
      ${!isLoggedIn() ? `<button class="btn gold" onclick="navigate('vip')">🔒 ${esc(t("signInBtn"))}</button>` : (!isSamAdmin() ? `<button class="btn gold" onclick="openAddVideoModal()">${esc(t("hub.suggest"))}</button>` : "")}
    </div>
  </div>
  <div class="card" style="display:flex;gap:1.1rem;align-items:center;flex-wrap:wrap;margin-bottom:1.15rem;border-color:rgba(245,196,81,0.38);">
    <img loading="lazy" decoding="async" src="./assets/omar-poster.jpg" data-edit-img="poster-omar" alt="Omar — The 'NO' King Poster" style="width:130px;height:130px;object-fit:cover;border-radius:12px;border:2px solid var(--gold);cursor:pointer;flex-shrink:0;" onclick="openOmarPosterModal()">
    <div style="flex:1;min-width:220px;">
      <div class="kicker" style="margin-bottom:0.2rem;">${esc(t("omar.posterKicker"))}</div>
      <h3 style="margin:0 0 0.3rem;font-size:1.2rem;">${esc(t("omar.posterTitle"))}</h3>
      <p style="margin:0 0 0.55rem;font-size:0.86rem;color:var(--text-dim);">${esc(t("omar.posterDesc"))}</p>
      <button class="btn gold" style="padding:0.32rem 0.75rem;font-size:0.78rem;" onclick="openOmarPosterModal()">${esc(t("omar.posterBtn"))}</button>
    </div>
  </div>
  ${ui.omarFeedError ? `<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;margin-bottom:1rem;border-color:rgba(251,113,133,0.45);background:rgba(251,113,133,0.08);"><span style="font-size:0.86rem;color:var(--text-dim);">📺 Couldn't load latest videos right now.</span><button type="button" class="btn gold" style="padding:0.32rem 0.78rem;font-size:0.78rem;" onclick="syncOmarFeed(true)">🔄 Tap to retry</button></div>` : ""}
  <div class="grid-3">
    ${list.map((v, vIdx) => {
      const slug = getOmarVideoSlug(v);
      return `
      <div class="card omar-grid-card">
        <div class="video-box omar-grid-thumb" ${slug ? `style="cursor:pointer;position:relative;overflow:hidden;padding:0;" onclick="openOmarWatch('${escJs(slug)}')"` : ""}>
          ${v.youtubeId
            ? `<img loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg" alt="${esc(v.title)}" style="width:100%;height:100%;object-fit:cover;display:block;">
               <div class="omar-thumb-overlay">
                 <div class="omar-play-orb" aria-hidden="true">▶</div>
                 <span class="omar-watch-tag">Watch in Cinema Player</span>
               </div>`
            : `<div style="font-size:2rem;margin-bottom:0.4rem;">▶️</div><strong>YouTube Embed Slot</strong><span style="font-size:0.8rem;margin-top:0.25rem;">Click "+ Add YouTube Video" or send Omar's link to embed here.</span>`}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.45rem;margin-top:0.75rem;">
          <h3 style="margin:0;font-size:1.08rem;${slug ? "cursor:pointer;" : ""}" ${slug ? `onclick="openOmarWatch('${escJs(slug)}')"` : ""}>${esc(v.title)}</h3>
        </div>
        <p style="font-size:0.84rem;color:var(--text-dim);margin:0.38rem 0 0.72rem;">${esc(v.note)}</p>
        ${slug ? `<div class="omar-card-actions">
          <button type="button" class="btn gold" style="padding:0.34rem 0.78rem;font-size:0.78rem;" onclick="openOmarWatch('${escJs(slug)}')">▶ Watch</button>
          <button type="button" class="btn" style="padding:0.34rem 0.72rem;font-size:0.78rem;" onclick="copyOmarShareLink('${escJs(slug)}', this)">🔗 Share Link</button>
          ${v.youtubeId ? `<a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" target="_blank" rel="noopener noreferrer" style="font-size:0.76rem;color:var(--gold);text-decoration:none;font-weight:600;white-space:nowrap;margin-left:auto;">YouTube ↗</a>` : ""}
        </div>` : ""}
      </div>`;
    }).join("")}
  </div>`;
}

function getAuthAllianceAccent(code) {
  const map = { HAV: "#f5c451", SoA: "#fb7185", ROF: "#36d6a0", NBD: "#68b5ff" };
  return map[code] || "#f5c451";
}

function switchVipAuthMode(mode) {
  ui.vipAuthMode = mode === "signup" ? "signup" : "signin";
  render();
}

function selectAuthAlliance(code, btnEl) {
  ui.vipAuthAlliance = code;
  const shell = document.getElementById("auth-gate-shell");
  if (!shell) return;
  shell.querySelectorAll("input[name='alliance']").forEach(inp => { inp.value = code; });
  shell.querySelectorAll(".auth-al-chip").forEach(b => {
    const active = b.dataset.al === code;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", active ? "true" : "false");
  });
  const card = document.getElementById("auth-live-id-card");
  if (card) {
    card.style.setProperty("--al-accent", getAuthAllianceAccent(code));
    card.classList.remove("pulse-pop");
    void card.offsetWidth;
    card.classList.add("pulse-pop");
  }
  const badge = document.getElementById("auth-card-al-badge");
  if (badge) badge.textContent = code;
  const alObj = getAlliances().find(a => a.code === code);
  const sub = document.getElementById("auth-card-al-name");
  if (sub && alObj) sub.textContent = alObj.name;
}

function toggleAuthPass(btn) {
  const wrap = btn && btn.closest(".auth-input-shell");
  const inp = wrap && wrap.querySelector("input");
  if (!inp) return;
  const show = inp.type === "password";
  inp.type = show ? "text" : "password";
  btn.textContent = show ? "🙈" : "👁️";
  btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
}

const _RESERVED_USERNAMES_UI = new Set([
  "admin", "owner", "root", "system", "mod", "moderator", "staff", "support", "cellblock"
]);
let _authUserTimer = null;
let _authUserSeq = 0;
let _authUserLastChecked = "";
let _authUserLastState = "idle"; // "idle" | "checking" | "available" | "taken" | "reserved" | "invalid"

function _updateSignupSubmitState(formEl) {
  if (!formEl || formEl.dataset.authMode !== "signup") return;
  const submitBtn = formEl.querySelector("button[type='submit']");
  if (!submitBtn || submitBtn.dataset.busy === "1") return;
  const passVal = String((formEl.querySelector("input[name='pass']") || {}).value || "");
  const pass2Val = String((formEl.querySelector("input[name='pass2']") || {}).value || "");
  const blockedUser = _authUserLastState === "taken" || _authUserLastState === "reserved" || _authUserLastState === "invalid";
  const badMatch = Boolean(pass2Val && pass2Val !== passVal);
  submitBtn.disabled = blockedUser || badMatch;
}

function _scheduleSignupUsernameCheck(formEl, rawUser) {
  const statusEl = document.getElementById("auth-user-status");
  if (!statusEl) return;
  const u = String(rawUser || "").trim();
  clearTimeout(_authUserTimer);

  if (!u) {
    _authUserLastChecked = "";
    _authUserLastState = "idle";
    statusEl.textContent = "";
    statusEl.className = "auth-user-status";
    _updateSignupSubmitState(formEl);
    return;
  }
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(u)) {
    _authUserLastChecked = u;
    _authUserLastState = "invalid";
    statusEl.textContent = "✕ 3–30 chars: letters, numbers, . _ - only";
    statusEl.className = "auth-user-status bad";
    _updateSignupSubmitState(formEl);
    return;
  }
  if (_RESERVED_USERNAMES_UI.has(u.toLowerCase())) {
    _authUserLastChecked = u;
    _authUserLastState = "reserved";
    statusEl.textContent = "✕ Reserved username — choose another";
    statusEl.className = "auth-user-status bad";
    _updateSignupSubmitState(formEl);
    return;
  }
  if (u === _authUserLastChecked && (_authUserLastState === "available" || _authUserLastState === "taken")) {
    _updateSignupSubmitState(formEl);
    return;
  }

  _authUserLastState = "checking";
  statusEl.textContent = "◌ Checking availability...";
  statusEl.className = "auth-user-status checking";
  const seq = ++_authUserSeq;

  _authUserTimer = setTimeout(async () => {
    const inp = formEl.querySelector("input[name='username']");
    if (!inp || !inp.isConnected || String(inp.value || "").trim() !== u) return;

    let res = null;
    if (typeof _apiLive !== "undefined" && _apiLive && typeof apiCheckUsername === "function") {
      res = await apiCheckUsername(u);
    } else {
      const takenLocal = (state.admins || []).some(a => String(a.username || "").toLowerCase() === u.toLowerCase());
      res = { ok: true, available: !takenLocal, reason: takenLocal ? "taken" : "available" };
    }

    // Out-of-order guard: only apply if this is still the latest check and matches the live input value
    const liveInp = formEl.querySelector("input[name='username']");
    const liveStatus = document.getElementById("auth-user-status");
    if (seq !== _authUserSeq || !liveInp || !liveInp.isConnected || !liveStatus) return;
    if (String(liveInp.value || "").trim() !== u) return;

    _authUserLastChecked = u;
    if (res && res.ok) {
      if (res.available) {
        _authUserLastState = "available";
        liveStatus.textContent = "✓ Available";
        liveStatus.className = "auth-user-status ok";
      } else if (res.reason === "reserved") {
        _authUserLastState = "reserved";
        liveStatus.textContent = "✕ Reserved username — choose another";
        liveStatus.className = "auth-user-status bad";
      } else if (res.reason === "invalid") {
        _authUserLastState = "invalid";
        liveStatus.textContent = "✕ Invalid format (3–30 chars: letters, numbers, . _ -)";
        liveStatus.className = "auth-user-status bad";
      } else {
        _authUserLastState = "taken";
        liveStatus.textContent = "✕ Already taken — try another or sign in";
        liveStatus.className = "auth-user-status bad";
      }
    } else if (res && res.status === 429) {
      _authUserLastState = "idle";
      liveStatus.textContent = "⏳ Too many checks — wait a moment";
      liveStatus.className = "auth-user-status checking";
    } else {
      _authUserLastState = "idle";
      liveStatus.textContent = "";
      liveStatus.className = "auth-user-status";
    }
    _updateSignupSubmitState(formEl);
  }, 360);
}

function syncAuthCardPreview(formEl) {
  if (!formEl) return;
  const mode = formEl.dataset.authMode || "signin";
  const nameVal = String((formEl.querySelector("input[name='label']") || formEl.querySelector("input[name='name']") || {}).value || "").trim();
  const userVal = String((formEl.querySelector("input[name='username']") || formEl.querySelector("input[name='name']") || {}).value || "").trim();
  const passVal = String((formEl.querySelector("input[name='pass']") || {}).value || "");
  const pass2El = formEl.querySelector("input[name='pass2']");
  const pass2Val = pass2El ? String(pass2El.value || "") : "";

  const nameOut = document.getElementById("auth-card-callsign");
  const handleOut = document.getElementById("auth-card-handle");
  const statusOut = document.getElementById("auth-card-status");
  const progFill = document.getElementById("auth-step-fill");

  if (nameOut) nameOut.textContent = nameVal || (mode === "signup" ? "NEW RECRUIT" : "CELLBLOCK AGENT");
  if (handleOut) handleOut.textContent = userVal ? ("@" + userVal.replace(/^@/, "")) : "@server201";

  let pct = 25; // Alliance pre-selected
  if (nameVal || userVal) pct += 30;
  if (passVal.length >= (mode === "signup" ? 8 : 3)) pct += (mode === "signup" ? 25 : 45);
  if (mode === "signup" && pass2Val && pass2Val === passVal && passVal.length >= 8) pct += 20;
  if (progFill) progFill.style.width = Math.min(100, pct) + "%";

  if (statusOut) {
    if (pct >= 100) {
      statusOut.textContent = mode === "signup" ? "● READY TO FORGE PASS" : "● READY TO UNLOCK";
      statusOut.classList.add("is-ready");
    } else if (nameVal || userVal) {
      statusOut.textContent = "◌ AWAITING PASSKEY";
      statusOut.classList.remove("is-ready");
    } else {
      statusOut.textContent = "◌ STANDBY · ENTER CALLSIGN";
      statusOut.classList.remove("is-ready");
    }
  }

  // Password strength + match meter + live username availability on Sign Up
  if (mode === "signup") {
    _scheduleSignupUsernameCheck(formEl, userVal);
    let score = 0;
    if (passVal.length >= 8) score++;
    if (/[A-Z]/.test(passVal) && /[a-z]/.test(passVal)) score++;
    if (/\d/.test(passVal)) score++;
    if (/[^A-Za-z0-9]/.test(passVal) || passVal.length >= 12) score++;
    const labels = ["Enter 8+ chars", "Weak Key", "Guarded Key", "Warden Key", "T11 Fortress"];
    const bar = document.getElementById("auth-strength-meter");
    const lbl = document.getElementById("auth-strength-lbl");
    if (bar) bar.dataset.level = String(passVal ? Math.max(1, score) : 0);
    if (lbl) lbl.textContent = passVal ? labels[Math.max(1, score)] : labels[0];
    const matchBadge = document.getElementById("auth-match-badge");
    if (matchBadge) {
      if (!pass2Val) { matchBadge.textContent = ""; matchBadge.className = "auth-match-badge"; }
      else if (pass2Val === passVal) { matchBadge.textContent = "✓ Keys match"; matchBadge.className = "auth-match-badge ok"; }
      else { matchBadge.textContent = "✕ Keys differ"; matchBadge.className = "auth-match-badge bad"; }
    }
    _updateSignupSubmitState(formEl);
  }

  const errBox = document.getElementById("auth-inline-error");
  if (errBox && errBox.style.display !== "none") errBox.style.display = "none";
}

function renderVIP() {
  if (!state.vipUser) {
    const mode = ui.vipAuthMode === "signup" ? "signup" : "signin";
    const alliances = getAlliances();
    const selAl = ui.vipAuthAlliance && alliances.some(a => a.code === ui.vipAuthAlliance)
      ? ui.vipAuthAlliance
      : ((alliances[0] && alliances[0].code) || "HAV");
    const selAlObj = alliances.find(a => a.code === selAl) || { code: selAl, name: "Server 201" };
    const accent = getAuthAllianceAccent(selAl);

    const alliancePickerHtml = `
      <div class="auth-alliance-grid" role="group" aria-label="${esc(t("vip.allianceLabel"))}">
        ${alliances.map(a => {
          const isAct = a.code === selAl;
          const col = getAuthAllianceAccent(a.code);
          return `<button type="button" class="auth-al-chip ${isAct ? "active" : ""}" data-al="${esc(a.code)}" style="--al-accent:${col};" aria-pressed="${isAct ? "true" : "false"}" onclick="selectAuthAlliance('${escJs(a.code)}', this)">
            <span class="auth-al-dot" aria-hidden="true"></span>
            <span class="auth-al-code">${esc(a.code)}</span>
          </button>`;
        }).join("")}
      </div>`;

    return `
    <section id="auth-gate-shell" class="auth-gate-shell">
      <div class="auth-gate-head">
        <div>
          <div class="kicker">${esc(t("vip.kicker"))} · SECURITY GATEHOUSE</div>
          <h1 style="margin:0.15rem 0 0.25rem;">${esc(t("vip.title"))}</h1>
          <p style="color:var(--text-dim);margin:0;font-size:0.9rem;">${esc(t("vip.desc"))}</p>
        </div>
        <div class="auth-mode-tabs ${mode === "signup" ? "is-signup" : ""}" role="tablist" aria-label="Authentication Mode">
          <span class="auth-mode-slider" aria-hidden="true"></span>
          <button type="button" role="tab" aria-selected="${mode === "signin" ? "true" : "false"}" class="auth-mode-btn ${mode === "signin" ? "active" : ""}" onclick="switchVipAuthMode('signin')">🔐 Sign In</button>
          <button type="button" role="tab" aria-selected="${mode === "signup" ? "true" : "false"}" class="auth-mode-btn ${mode === "signup" ? "active" : ""}" onclick="switchVipAuthMode('signup')">✨ Create Pass</button>
        </div>
      </div>

      <div class="auth-stage-grid">
        <div class="auth-id-stage">
          <div id="auth-live-id-card" class="auth-id-card" style="--al-accent:${accent};">
            <div class="auth-scan-beam" aria-hidden="true"></div>
            <div class="auth-id-top">
              <div class="auth-id-brand">
                <span class="auth-id-chip">201</span>
                <div>
                  <div class="auth-id-org">CELLBLOCK 201</div>
                  <div class="auth-id-sub">SERVER 201 · CLEARANCE PASS</div>
                </div>
              </div>
              <span id="auth-card-al-badge" class="auth-id-al-badge">${esc(selAl)}</span>
            </div>

            <div class="auth-id-body">
              <div class="auth-id-avatar" aria-hidden="true">${mode === "signup" ? "🪪" : "🛡️"}</div>
              <div class="auth-id-identity">
                <div id="auth-card-callsign" class="auth-id-callsign">${mode === "signup" ? "NEW RECRUIT" : "CELLBLOCK AGENT"}</div>
                <div id="auth-card-handle" class="auth-id-handle">@server201</div>
                <div id="auth-card-al-name" class="auth-id-al-name">${esc(selAlObj.name)}</div>
              </div>
            </div>

            <div class="auth-id-progress-wrap">
              <div class="auth-id-prog-meta">
                <span id="auth-card-status" class="auth-card-status">◌ STANDBY · ENTER CALLSIGN</span>
                <span class="auth-id-mode-tag">${mode === "signup" ? "NEW MEMBER" : "GATEHOUSE"}</span>
              </div>
              <div class="auth-step-track"><div id="auth-step-fill" class="auth-step-fill" style="width:25%;"></div></div>
            </div>

            <div class="auth-id-footer">
              <div class="auth-barcode" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
              <span class="auth-id-stamp">UTC-02:00 · VERIFIED</span>
            </div>
          </div>

          <div class="auth-perks-strip">
            <div class="auth-perk-item"><span>🏆</span><span>Tension's T11 &amp; 4★+ SSR Roster</span></div>
            <div class="auth-perk-item"><span>📩</span><span>Submit News, Videos &amp; Riddles</span></div>
            <div class="auth-perk-item"><span>🛡️</span><span>Instant Admin Board Access</span></div>
          </div>
        </div>

        <div id="auth-form-card" class="card auth-form-card ${mode === "signup" ? "glow" : "gold"}">
          <div id="auth-vault-overlay" class="auth-vault-overlay" aria-live="polite" hidden>
            <div class="auth-radar">
              <div class="auth-radar-ring outer"></div>
              <div class="auth-radar-ring inner"></div>
              <div id="auth-radar-core" class="auth-radar-core">🔐</div>
            </div>
            <div id="auth-vault-title" class="auth-vault-title">Authenticating…</div>
            <div id="auth-vault-step" class="auth-vault-step">Scanning Server 201 Credentials…</div>
            <div class="auth-vault-bar"><div id="auth-vault-fill" class="auth-vault-fill"></div></div>
          </div>

          <div id="auth-inline-error" class="auth-inline-error" role="alert" style="display:none;"></div>

          ${mode === "signin" ? `
          <div class="auth-panel-anim" key="signin">
            <div class="auth-panel-head">
              <h2 style="margin:0;font-size:1.3rem;">${esc(t("vip.signInTitle"))}</h2>
              <p style="margin:0.2rem 0 0;font-size:0.83rem;color:var(--text-dim);">Present your callsign and passkey to unlock the VIP Lounge or Admin Board.</p>
            </div>
            <form data-auth-mode="signin" onsubmit="vipSignIn(event)" oninput="syncAuthCardPreview(this)">
              <input type="hidden" name="alliance" value="${esc(selAl)}">
              <label class="field-label">${esc(t("vip.allianceLabel"))}</label>
              ${alliancePickerHtml}

              <label class="field-label">${esc(t("vip.usernameLabel"))}</label>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">👤</span>
                <input class="input auth-input" name="name" required autocomplete="username" placeholder="e.g. bloomin201 / your username">
              </div>

              <label class="field-label">${esc(t("vip.passwordLabel"))}</label>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">🔑</span>
                <input class="input auth-input" type="password" name="pass" required autocomplete="current-password" placeholder="${esc(t("vip.passwordPh"))}">
                <button type="button" class="auth-pass-toggle" aria-label="Show password" onclick="toggleAuthPass(this)">👁️</button>
              </div>

              <button type="submit" class="btn gold auth-submit-btn">
                <span>🔓 ${esc(t("vip.signInSubmit"))}</span>
                <span class="auth-btn-arrow" aria-hidden="true">→</span>
              </button>
            </form>
            <div class="auth-switch-hint">
              New to Cellblock 201?
              <button type="button" class="auth-text-link" onclick="switchVipAuthMode('signup')">Forge a Free Member Pass ✨</button>
            </div>
          </div>
          ` : `
          <div class="auth-panel-anim" key="signup">
            <div class="auth-panel-head">
              <h2 style="margin:0;font-size:1.3rem;">${esc(t("vip.registerTitle"))}</h2>
              <p style="margin:0.2rem 0 0;font-size:0.83rem;color:var(--text-dim);">Forge your Server 201 Member Pass in seconds — free forever.</p>
            </div>
            <form data-auth-mode="signup" onsubmit="memberRegister(event)" oninput="syncAuthCardPreview(this)">
              <input type="hidden" name="alliance" value="${esc(selAl)}">
              <label class="field-label">${esc(t("vip.allianceLabel"))}</label>
              ${alliancePickerHtml}

              <div class="auth-two-col">
                <div>
                  <label class="field-label">${esc(t("vip.inGameNameLabel"))}</label>
                  <div class="auth-input-shell">
                    <span class="auth-in-ic" aria-hidden="true">⚔️</span>
                    <input class="input auth-input" name="label" required placeholder="e.g. Alex">
                  </div>
                </div>
                <div>
                  <label class="field-label">${esc(t("vip.chooseUserLabel"))}</label>
                  <div class="auth-input-shell">
                    <span class="auth-in-ic" aria-hidden="true">@</span>
                    <input class="input auth-input" name="username" required minlength="3" maxlength="30" autocomplete="username" placeholder="e.g. alex201">
                  </div>
                  <div id="auth-user-status" class="auth-user-status" aria-live="polite"></div>
                </div>
              </div>

              <label class="field-label">${esc(t("vip.choosePassLabel"))}</label>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">🔑</span>
                <input class="input auth-input" type="password" name="pass" required minlength="8" autocomplete="new-password" placeholder="Min 8 chars">
                <button type="button" class="auth-pass-toggle" aria-label="Show password" onclick="toggleAuthPass(this)">👁️</button>
              </div>
              <div class="auth-strength-row">
                <div id="auth-strength-meter" class="auth-strength-meter" data-level="0">
                  <span></span><span></span><span></span><span></span>
                </div>
                <span id="auth-strength-lbl" class="auth-strength-lbl">Enter 8+ chars</span>
              </div>

              <div class="auth-confirm-label-row">
                <label class="field-label" style="margin:0;">${esc(t("vip.confirmPassLabel"))}</label>
                <span id="auth-match-badge" class="auth-match-badge"></span>
              </div>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">🛡️</span>
                <input class="input auth-input" type="password" name="pass2" required minlength="8" autocomplete="new-password" placeholder="${esc(t("vip.passwordPh"))}">
                <button type="button" class="auth-pass-toggle" aria-label="Show password" onclick="toggleAuthPass(this)">👁️</button>
              </div>

              <button type="submit" class="btn primary auth-submit-btn">
                <span>⚡ ${esc(t("vip.registerBtn"))}</span>
                <span class="auth-btn-arrow" aria-hidden="true">→</span>
              </button>
            </form>
            <div class="auth-switch-hint">
              Already have a Cellblock Pass?
              <button type="button" class="auth-text-link" onclick="switchVipAuthMode('signin')">Sign In at Gatehouse 🔐</button>
            </div>
          </div>
          `}
        </div>
      </div>
    </section>`;
  }

  const t11Filter = ui.rosterT11Filter || "All";
  const rows = (Array.isArray(state.roster) ? state.roster : []).filter(r => {
    if (ui.rosterAlliance !== "All" && r.alliance !== ui.rosterAlliance) return false;
    const t11Str = String(r.t11 || "").trim().toLowerCase();
    if (t11Filter === "All3" && t11Str !== "all 3 t11") return false;
    if (t11Filter === "AnyT11" && (t11Str === "no t11" || t11Str === "no" || !t11Str)) return false;
    if (t11Filter === "NoT11" && t11Str !== "no t11" && t11Str !== "no" && t11Str !== "") return false;
    if (ui.rosterQ) {
      const hay = [r.playerId, r.name, r.alliance, r.heroes, r.troops, r.t11, r.shield, r.bomber, r.shooter, r.power].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(ui.rosterQ.toLowerCase())) return false;
    }
    return true;
  });
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("vip.unlockedKicker"))} · ${esc(state.vipUser.name)} (${esc(state.vipUser.alliance)})</div>
      <h1>${esc(t("vip.rosterTitle"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${esc(t("vip.rosterDesc"))}</p>
    </div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      ${!isSamAdmin() ? `<button class="btn gold" onclick="openVipDossierModal()">✨ Submit My Profile</button>` : ""}
      ${isSamAdmin() ? `<button class="btn primary" onclick="navigate('admin')">🛡️ ${esc(t("mbn.admin"))}${getVisiblePendingCount() ? ` (${getVisiblePendingCount()})` : ""}</button>` : ""}${!isOwner() ? `<button class="btn" onclick="openChangePasswordModal()" title="Change Password">🔑 Password</button>` : ""}<button class="btn" onclick="vipSignOut()" title="Lock VIP" aria-label="Lock VIP">🔒</button>
    </div>
  </div>
  ${!isSamAdmin() ? `<div class="card glow" style="margin-bottom:1.15rem;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.65rem;">
      <div>
        <h3 style="margin:0;">${esc(t("vip.memberHubTitle"))}</h3>
        <p style="font-size:0.82rem;color:var(--text-dim);margin:0.18rem 0 0;">${esc(t("vip.memberHubDesc"))}</p>
      </div>
      <span class="chip">🔐 Member</span>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
      <button type="button" class="btn gold" style="font-size:0.78rem;" onclick="openSuggestNewsModal()">${esc(t("news.suggestStory"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSubmitRiddleModal()">${esc(t("whoami.addRiddle"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSuggestTriviaModal()">${esc(t("arcade.suggestTrivia"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSubmitCourtModal()">${esc(t("arcade.suggestCourt"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openAddPollModal()">${esc(t("hub.suggestPoll"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openEventModal()">${esc(t("alliances.suggestEvent"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openAddGiftCodeModal()">${esc(t("hub.giftCodes"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSuggestPosterModal()">${esc(t("gallery.suggestPoster"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openAddVideoModal()">${esc(t("omar.addVideo"))}</button>
    </div>
  </div>
  <div class="vip-submit-banner" style="margin-bottom:1.15rem;">
    <div style="min-width:0;flex:1;">
      <h3 style="margin:0 0 0.25rem;">${esc(t("vip.t11ReqTitle"))}</h3>
      <p style="font-size:0.84rem;color:var(--text-dim);margin:0;">Update or submit your In-Game ID, FC 8/9/10 &amp; T11 troop tiers, and 4★+ SSR heroes.</p>
      <div class="vip-submit-banner-pills">
        <span class="vip-submit-pill">🆔 ID No.</span>
        <span class="vip-submit-pill">🛡️ Shield · 💣 Bomber · 🎯 Shooter</span>
        <span class="vip-submit-pill">⭐ 4★+ SSR Heroes</span>
      </div>
    </div>
    <button type="button" class="btn gold" onclick="openVipDossierModal()">✨ Open Interactive Form</button>
  </div>` : ""}
  <div style="display:flex;gap:0.6rem;flex-wrap:wrap;margin-bottom:1rem;">
    <select class="select" style="width:auto;" onchange="cancelPendingSearchRender();ui.rosterAlliance=this.value;render()">
      <option value="All">${esc(t("vip.allAlliances"))}</option>
      ${getAlliances().map(a=>`<option value="${esc(a.code)}" ${ui.rosterAlliance===a.code?"selected":""}>${esc(a.code)}</option>`).join("")}
    </select>
    <select class="select" style="width:auto;" onchange="cancelPendingSearchRender();ui.rosterT11Filter=this.value;render()">
      <option value="All" ${t11Filter==="All"?"selected":""}>All Troop Tiers</option>
      <option value="All3" ${t11Filter==="All3"?"selected":""}>👑 All 3 T11</option>
      <option value="AnyT11" ${t11Filter==="AnyT11"?"selected":""}>⚡ Has T11</option>
      <option value="NoT11" ${t11Filter==="NoT11"?"selected":""}>🛡️ FC Only (No T11)</option>
    </select>
    <input id="roster-search-inp" class="input" style="max-width:320px;" placeholder="${esc(t("vip.searchPh"))}" value="${esc(ui.rosterQ)}" oninput="ui.rosterQ=this.value;renderKeepFocusDebounced(this,150)">
  </div>
  <div class="table-wrap">
    <table>
      <thead><tr><th>${esc(t("vip.colPlayer"))}</th><th>${esc(t("vip.colAlliance"))}</th><th>${esc(t("vip.colT11"))}</th><th>${esc(t("vip.colTroops"))}</th><th>${esc(t("vip.colHeroes"))}</th><th>${esc(t("vip.colPower"))}</th></tr></thead>
      <tbody>
        ${rows.map(r => {
          const rIdx = state.roster.indexOf(r);
          const hasPerTroop = Boolean(r.shield || r.bomber || r.shooter);
          const sP = hasPerTroop ? parseTroopCell(r.shield) : null;
          const bP = hasPerTroop ? parseTroopCell(r.bomber) : null;
          const shP = hasPerTroop ? parseTroopCell(r.shooter) : null;
          const isAll3 = r.t11 === "All 3 T11" || (sP && bP && shP && sP.t11 && bP.t11 && shP.t11);
          const hList = getRosterHeroList(r.heroes);
          const heroesPreview = hList.length > 4
            ? `${esc(hList.slice(0, 3).join(", "))} <span class="rf-badge gold" style="font-size:0.68rem;padding:0.1rem 0.4rem;">+${hList.length - 3} more</span>`
            : esc(r.heroes || "—");
          const troopsCell = hasPerTroop
            ? `<div class="roster-troop-tags">
                <span class="roster-troop-tag ${sP.t11 ? "is-t11" : ""}">🛡️ ${esc(r.shield || "Below FC 8")}</span>
                <span class="roster-troop-tag ${bP.t11 ? "is-t11" : ""}">💣 ${esc(r.bomber || "Below FC 8")}</span>
                <span class="roster-troop-tag ${shP.t11 ? "is-t11" : ""}">🎯 ${esc(r.shooter || "Below FC 8")}</span>
              </div>`
            : esc(r.troops || "—");
          return `<tr>
            <td><button type="button" class="roster-player-link" onclick="openRosterDossierModal(${rIdx})" title="View full combat dossier"><span class="rpl-name">${esc(r.name)}</span>${r.playerId ? `<span class="rpl-id">ID: ${esc(r.playerId)}</span>` : ""}</button></td>
            <td><span class="chip">${esc(r.alliance)}</span></td>
            <td><span class="rf-badge ${isAll3 ? "gold" : (String(r.t11 || "").toLowerCase() === "no t11" ? "" : "mint")}">${isAll3 ? "👑 All 3 T11" : esc(r.t11 || "—")}</span></td>
            <td>${troopsCell}</td>
            <td>${heroesPreview}</td>
            <td>${esc(r.power || "—")}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>
  ${(() => {
    const mine = (state.mySubmissions || []).filter(m => !state.vipUser || m.by === state.vipUser.name);
    if (!mine.length) return "";
    return `<div class="card" style="margin-top:1.25rem;">
      <h3>${esc(t("vip.mySubsTitle"))} (${mine.length})</h3>
      <div style="display:flex;flex-direction:column;gap:0.5rem;margin-top:0.65rem;">
        ${mine.slice(0, 12).map(m => {
          const stCol = m.status === "Approved" ? "#5be6b6" : (m.status === "Rejected" ? "var(--rose)" : "var(--gold)");
          const icon = m.status === "Approved" ? "✅" : (m.status === "Rejected" ? "✕" : "⏳");
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;padding:0.55rem 0.75rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);font-size:0.84rem;flex-wrap:wrap;">
            <span><span class="chip">${esc(m.kind.toUpperCase())}</span> ${esc(m.summary)}</span>
            <span style="font-weight:700;color:${stCol};">${icon} ${esc(m.status)}</span>
          </div>`;
        }).join("")}
      </div>
    </div>`;
  })()}`;
}

function renderBoard() {
  if (ui.activeChannel === "turkish-chat") ui.activeChannel = "global-chat";
  const channels = [
    { id: "announcements", label: t("chAnnouncements") },
    { id: "rules", label: t("chRules") },
    { id: "strategies", label: t("chStrategies") },
    { id: "global-chat", label: t("chGlobal") }
  ];
  const posts = (state.boardPosts || []).filter(p => p.channel === ui.activeChannel || (ui.activeChannel === "global-chat" && p.channel === "turkish-chat"));
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("boardKicker"))}</div>
      <h1>${esc(t("boardTitle"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${esc(t("boardDesc"))}</p>
    </div>
  </div>
  <div class="discord-shell">
    <div class="card">
      <div style="font-size:0.74rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.5rem;">${esc(t("channelsLabel"))}</div>
      <div class="channel-list">
        ${channels.map(c => {
          const isAct = ui.activeChannel === c.id;
          const cIc = ({ announcements: "megaphone", rules: "shield", strategies: "book", "global-chat": "globe" })[c.id] || "board";
          const cleanLbl = String(c.label || "").replace(/^#\s*/, "");
          const mobLbl = typeof mobStripEmoji === "function" ? mobStripEmoji(cleanLbl) : cleanLbl;
          return `<button type="button" class="channel-btn ${isAct?"active":""}" onclick="ui.activeChannel='${c.id}';render()"><span class="mob-only mob-tab-inner"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg(cIc, isAct, "mob-ic-svg") : ""}</span><span>${esc(mobLbl)}</span></span><span class="desk-only">${esc(c.label)}</span></button>`;
        }).join("")}
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:0.85rem;">
      ${posts.map(p => {
        const pIdx = state.boardPosts.indexOf(p);
        const trText = typeof getDynamicTranslated === "function" ? getDynamicTranslated("board:" + pIdx, p.text) : null;
        return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);margin-bottom:0.35rem;gap:0.5rem;flex-wrap:wrap;">
            <strong class="notranslate" style="color:var(--emerald);">${esc(p.author)}</strong>
            <span style="display:flex;align-items:center;gap:0.4rem;">${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("board", pIdx) : ""}<span class="notranslate">${esc(p.date)}</span></span>
          </div>
          <p ${typeof trAttr === "function" ? trAttr(p.text, "board:" + pIdx) : ""} style="margin:0;color:var(--text-dim);">${esc(trText || p.text)}</p>
        </div>`;
      }).join("")}
      <div class="card">
        ${!isLoggedIn()
          ? `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.6rem;">
               <span style="color:var(--text-dim);font-size:0.88rem;">${esc(t("signInToPost"))}</span>
               <button type="button" class="btn gold" onclick="navigate('vip')">${esc(t("signInBtn"))}</button>
             </div>`
          : `<form onsubmit="addBoardPost(event)">
          <label class="field-label" style="margin-top:0;">Post to #${esc(ui.activeChannel)} as <strong>${esc(state.vipUser.name)}</strong></label>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <input class="input" style="flex:1;" name="text" placeholder="${esc(t("postPlaceholder"))}" required>
            <button type="submit" class="btn primary">${esc(hasPerm("board") ? t("publishBtn") : t("sendApprovalBtn"))}</button>
          </div>
        </form>`}
      </div>
    </div>
  </div>`;
}

function copyGiftChip(btn, code, msg) {
  copyTextValue(code, msg || "📋 Code copied!");
  if (!btn) return;
  btn.classList.add("copied");
  const ic = btn.querySelector(".mob-gift-copy");
  if (ic) {
    if (typeof mobIconSvg === "function") ic.innerHTML = mobIconSvg("check", true, "mob-copy-svg");
    else ic.textContent = "✓";
  }
  clearTimeout(btn._cpT);
  btn._cpT = setTimeout(() => {
    btn.classList.remove("copied");
    if (ic) {
      if (typeof mobIconSvg === "function") ic.innerHTML = mobIconSvg("copy", false, "mob-copy-svg");
      else ic.textContent = "📋";
    }
  }, 1600);
}

function openSpotlightSheet(kind, key) {
  if (kind === "alliance") {
    const a = getAlliances().find(x => x.code === key) || getAlliances()[0];
    if (!a) return;
    const aCol = typeof safeHexColor === "function" ? safeHexColor(a.color, "#f5c451") : esc(a.color);
    const aImg = typeof safeImgSrc === "function" ? safeImgSrc(a.img, "./assets/hero-bg.jpg") : a.img;
    openModal(`
      ${uiModalHeader(`<span class="notranslate" style="color:${aCol};">${esc(a.code)}</span> · <span class="notranslate">${esc(a.name)}</span>`)}
      <div style="display:flex;align-items:center;gap:0.85rem;margin-bottom:0.85rem;">
        <img src="${esc(aImg)}" alt="${esc(a.name)}" style="width:72px;height:72px;border-radius:16px;object-fit:cover;border:2px solid ${aCol};flex-shrink:0;">
        <div style="min-width:0;">
          <span class="alliance-lead-pill" style="--ldr:${aCol};margin:0;">${esc(t("alliances.leadLabel"))}: <span class="notranslate">${esc(a.lead)}</span></span>
          <p style="margin:0.45rem 0 0;font-size:0.88rem;color:var(--text-dim);line-height:1.45;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", a.blurb)) || a.blurb)}</p>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.45rem;margin-bottom:0.95rem;">
        <div style="padding:0.55rem 0.7rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);"><div style="font-size:0.75rem;color:var(--text-muted);">${esc(t("alliances.colCage"))}</div><strong style="font-size:0.86rem;">${esc(a.cage)}</strong></div>
        <div style="padding:0.55rem 0.7rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);"><div style="font-size:0.75rem;color:var(--text-muted);">${esc(t("alliances.colTurmoil"))}</div><strong style="font-size:0.86rem;">${esc(a.turmoil)}</strong></div>
        <div style="padding:0.55rem 0.7rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);"><div style="font-size:0.75rem;color:var(--text-muted);">${esc(t("alliances.colCrystal"))}</div><strong style="font-size:0.86rem;">${esc(a.crystal)}</strong></div>
        <div style="padding:0.55rem 0.7rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);"><div style="font-size:0.75rem;color:var(--text-muted);">${esc(t("alliances.colSandsea"))}</div><strong style="font-size:0.86rem;">${esc(a.sandsea)}</strong></div>
      </div>
      <div class="modal-actions" style="display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="closeModal()">${esc(t("common.close"))}</button>
        <button type="button" class="btn primary" onclick="closeModal();ui.alliancesTab='alliances';navigate('alliances')">${esc(t("eventsBtn"))}</button>
      </div>
    `);
    return;
  }
  if (kind === "riddle") {
    const rList = state.riddles || [];
    const solved = state.solvedRiddles || [];
    const idx = rList.length ? (Number(key) || ui.hubRiddleIdx || 0) % rList.length : 0;
    const r = rList[idx] || DEFAULT_STATE.riddles[0];
    const solvedCnt = rList.filter(x => solved.includes(x.id)).length;
    openModal(`
      ${uiModalHeader(`🧩 ${esc(t("riddleDay"))} (${solvedCnt}/${rList.length})`)}
      <p style="font-size:1.05rem;font-weight:600;line-height:1.5;margin:0.4rem 0 1rem;color:#fff8ea;">“${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("riddle:" + idx, r.clue)) || r.clue)}”</p>
      <div class="modal-actions" style="display:flex;gap:0.45rem;flex-wrap:wrap;justify-content:flex-end;">
        <button type="button" class="btn" onclick="pickRandomHubRiddle();openSpotlightSheet('riddle',ui.hubRiddleIdx)" aria-label="Random riddle">🎲</button>
        <button type="button" class="btn" onclick="toast('Hint: ${escJs(r.hint)}')" aria-label="Show hint">💡</button>
        <button type="button" class="btn primary" onclick="closeModal();ui.riddleIdx=${idx};ui.showHint=false;ui.riddleFeedback='';navigate('whoami')">${esc(t("guessBtn"))}</button>
      </div>
    `);
    return;
  }
  if (kind === "omar") {
    const v = (state.omarVideos && state.omarVideos[0]) || null;
    const rawYt = v ? (v.youtubeId || (typeof extractYT === "function" ? extractYT(v.url || "") : "")) : "";
    const ytId = typeof safeYtId === "function" ? safeYtId(rawYt) : rawYt;
    const isLocalFile = location.protocol === "file:";
    openModal(`
      ${uiModalHeader(`📺 Omar TV`)}
      ${v ? `
        <div class="video-box" style="margin-bottom:0.75rem;">
          ${ytId && !isLocalFile
            ? `<iframe src="https://www.youtube-nocookie.com/embed/${esc(ytId)}?rel=0" referrerpolicy="strict-origin-when-cross-origin" title="${esc(v.title)}" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowfullscreen loading="lazy"></iframe>`
            : (ytId
              ? `<a class="btn primary" href="https://www.youtube.com/watch?v=${esc(ytId)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">▶️ Watch on YouTube ↗</a>`
              : `<div style="font-size:0.9rem;">📺 ${esc(v.title)}</div>`)}
        </div>
        <h4 style="margin:0 0 0.35rem;">${esc(v.title)}</h4>
        <p style="font-size:0.86rem;color:var(--text-dim);margin:0 0 0.85rem;">${esc(v.note || t("omarDesc"))}</p>
      ` : `<p style="color:var(--text-dim);">${esc(t("omarDesc"))}</p>`}
      <div class="modal-actions" style="display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="closeModal()">${esc(t("common.close"))}</button>
        <button type="button" class="btn primary" onclick="closeModal();navigate('omar')">${esc(t("watchBtn"))}</button>
      </div>
    `);
  }
}

function openWardenDetailSheet(id) {
  const w = getWardens().find(x => x.id === id);
  if (!w) return;
  const aColors = { HAV: "#36d6a0", SoA: "#f5c451", ROF: "#ff6b81", NBD: "#68b5ff" };
  getAlliances().forEach(a => { if (a.code && a.color) aColors[a.code] = a.color; });
  const col = typeof safeHexColor === "function" ? safeHexColor(aColors[w.alliance], "#e6b85c") : (aColors[w.alliance] || "#e6b85c");
  const wImg = typeof safeImgSrc === "function" ? safeImgSrc(w.img, "./assets/hero-bg.jpg") : w.img;
  openModal(`
    ${uiModalHeader(`<span class="notranslate">${esc(w.name)}</span>`)}
    <img src="${esc(wImg)}" alt="${esc(w.name)}" style="width:100%;max-height:280px;object-fit:cover;border-radius:14px;border:2px solid ${col};margin-bottom:0.75rem;display:block;">
    <div style="margin-bottom:0.55rem;"><span class="leader-badge" style="--ldr:${esc(col)};">✦ ${esc(w.alliance)} · ${esc(w.role)}</span></div>
    <p class="leader-duties" style="--ldr:${esc(col)};margin-bottom:0.65rem;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", w.duties)) || w.duties)}</p>
    <p class="leader-notes" style="--ldr:${esc(col)};">“${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", w.notes)) || w.notes)}”</p>
    <div class="modal-actions" style="display:flex;justify-content:flex-end;margin-top:0.85rem;">
      <button type="button" class="btn" onclick="closeModal()">${esc(t("common.close"))}</button>
    </div>
  `);
}

function openPosterDetailSheet(title, imgSrc) {
  openModal(`
    ${uiModalHeader(esc(title))}
    <img src="${esc(imgSrc)}" alt="${esc(title)}" style="width:100%;max-height:62dvh;object-fit:contain;border-radius:14px;border:1px solid var(--gold);background:#090b10;display:block;margin:0 auto 0.8rem;">
    <div class="modal-actions" style="display:flex;justify-content:flex-end;">
      <button type="button" class="btn" onclick="closeModal()">${esc(t("common.close"))}</button>
    </div>
  `);
}

function renderAlliances() {
  const activeTab = ui.alliancesTab || "upcoming";
  const alliancesList = getAlliances();
  const evList = state.events || [];
  const pastCnt = evList.filter(isPastDatedEvent).length;
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("alliances.kickerPrefix"))} · ${alliancesList.length} ${esc(t("alliances.alliancesWord"))}</div>
      <h1>${esc(t("alliances.title"))}</h1>
      <p class="desk-only" style="color:var(--text-dim);margin:0;">${esc(t("alliances.desc"))}</p>
    </div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      ${!isLoggedIn() ? `<button class="btn gold" onclick="navigate('vip')">${esc(t("alliances.signInSuggest"))}</button>` : (!isSamAdmin() ? `<button class="btn gold" onclick="openEventModal()">${esc(t("alliances.suggestEvent"))}</button>` : "")}
    </div>
  </div>
  <div class="mob-seg-tabs" role="tablist" aria-label="Alliances & Events Sections">
    <button type="button" role="tab" data-tab="upcoming" aria-selected="${activeTab === "upcoming"}" class="mob-seg-btn ${activeTab === "upcoming" ? "active" : ""}" onclick="ui.alliancesTab='upcoming';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("calendar", activeTab === "upcoming", "mob-ic-svg") : "📅"}</span><span>${esc(t("mbn.events"))} (${evList.length})</span></button>
    <button type="button" role="tab" data-tab="schedule" aria-selected="${activeTab === "schedule"}" class="mob-seg-btn ${activeTab === "schedule" ? "active" : ""}" onclick="ui.alliancesTab='schedule';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("clock", activeTab === "schedule", "mob-ic-svg") : "🕒"}</span><span>${esc(t("alliances.colServerTime").split(" ")[0] === "Server" ? "Schedule" : (t("alliances.colServerTime").split(" ")[0] || "Schedule"))}</span></button>
    <button type="button" role="tab" data-tab="alliances" aria-selected="${activeTab === "alliances"}" class="mob-seg-btn ${activeTab === "alliances" ? "active" : ""}" onclick="ui.alliancesTab='alliances';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("swords", activeTab === "alliances", "mob-ic-svg") : "⚔️"}</span><span>${esc(t("alliances.alliancesWord").charAt(0).toUpperCase() + t("alliances.alliancesWord").slice(1).toLowerCase())}</span></button>
  </div>
  <div class="mob-tab-wrap" data-active-tab="${esc(activeTab)}">
    <div class="mob-tab-panel" data-panel="alliances">
      <div class="grid-4">
        ${alliancesList.map(a => `
          <div class="card leader-card mob-alliance-card" style="--ldr:${esc(a.color)};">
            <img loading="lazy" decoding="async" data-edit-img="alliance-${esc(a.code)}" src="${esc(a.img)}" alt="${esc(a.name)}" class="mob-alliance-img" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:13px;border:2px solid ${esc(a.color)};box-shadow:0 8px 20px rgba(0,0,0,0.42);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem;margin-top:0.15rem;">
              <div class="notranslate" style="display:flex;align-items:baseline;gap:0.45rem;min-width:0;"><span class="alliance-code-serif">${esc(a.code)}</span><span class="alliance-title-clean" style="margin:0;color:var(--text-dim);">${esc(a.name)}</span></div>
            </div>
            <div><span class="alliance-lead-pill" style="margin-top:0;">${esc(t("alliances.leadLabel"))}: <span class="notranslate">${esc(a.lead)}</span></span></div>
            <p class="leader-notes desk-only">“<span ${typeof trAttr === "function" ? trAttr(a.blurb) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", a.blurb)) || a.blurb)}</span>”</p>
            <details class="mob-only mob-blurb-acc"><summary>${esc(t("common.details", "Details"))}</summary><p class="leader-notes" style="margin-top:0.45rem;">“<span ${typeof trAttr === "function" ? trAttr(a.blurb) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", a.blurb)) || a.blurb)}</span>”</p></details>
          </div>`).join("")}
      </div>
    </div>
    <div class="mob-tab-panel" data-panel="upcoming">
      <div class="section-head desk-only-flex">
        <h2>${esc(t("alliances.upcomingTitle"))} (${evList.length})</h2>
      </div>
      <div class="mob-only mob-ticket-list">
        ${evList.map((ev) => {
          const isPast = isPastDatedEvent(ev);
          const dateChip = ev.date === "daily" ? esc(t("alliances.dailyBadge")) : (Number(ev.repeatDays) > 1 ? `🔄 ${Number(ev.repeatDays)}d` : `📅 ${esc(ev.date)}`);
          return `
          <div class="mob-event-ticket${isPast ? " is-past" : ""}">
            <div class="mob-ticket-top">
              <div class="mob-ticket-title-wrap">
                <span class="chip notranslate">${esc(ev.alliance)}</span>
                <strong class="mob-ticket-name" ${typeof trAttr === "function" ? trAttr(ev.name) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.name)) || ev.name)}</strong>
                ${isPast ? `<span class="chip rose">${esc(t("alliances.pastBadge"))}</span>` : ""}
              </div>
            </div>
            <div class="mob-ticket-meta">
              <span class="mob-ticket-st notranslate">🕒 ${esc(ev.time)} ST</span>
              <span class="mob-ticket-local notranslate">📍 ${esc(stToLocal(ev.time))}</span>
              <span class="mob-ticket-date">${dateChip}</span>
            </div>
            ${ev.note ? `<div class="mob-ticket-note" ${typeof trAttr === "function" ? trAttr(ev.note) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.note)) || ev.note)}</div>` : ""}
          </div>`;
        }).join("")}
      </div>
      <div class="table-wrap desk-only-block" style="margin-bottom:1.5rem;">
        <table>
          <thead><tr><th>${esc(t("alliances.colEvent"))}</th><th>${esc(t("vip.colAlliance"))}</th><th>${esc(t("alliances.colDate"))}</th><th>${esc(t("alliances.colServerTime"))}</th><th>${esc(t("alliances.colLocalTime"))}</th><th>${esc(t("alliances.colNote"))}</th></tr></thead>
          <tbody>
            ${evList.map((ev) => {
              const isPast = isPastDatedEvent(ev);
              return `
              <tr${isPast ? ` style="opacity:0.6;"` : ""}>
                <td><strong ${typeof trAttr === "function" ? trAttr(ev.name) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.name)) || ev.name)}</strong>${isPast ? ` <span class="chip rose" style="font-size:0.62rem;margin-left:0.25rem;">${esc(t("alliances.pastBadge"))}</span>` : ""}</td>
                <td><span class="chip notranslate">${esc(ev.alliance)}</span></td>
                <td>${ev.date === "daily" ? `<span class="chip">${esc(t("alliances.dailyBadge"))}</span>` : (Number(ev.repeatDays) > 1 ? `<span class="chip gold">🔄 Every ${Number(ev.repeatDays)} days</span><div style="font-size:0.72rem;color:var(--text-muted);margin-top:0.15rem;">From ${esc(ev.date)}</div>` : `📅 <strong>${esc(ev.date)}</strong>`)}</td>
                <td class="notranslate" style="color:var(--gold);font-weight:700;">${esc(ev.time)} ST</td>
                <td class="notranslate" style="color:#5be6b6;font-weight:600;">${esc(stToLocal(ev.time))}</td>
                <td ${typeof trAttr === "function" ? trAttr(ev.note || "") : ""} style="color:var(--text-muted);">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.note || "")) || ev.note || "")}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
    <div class="mob-tab-panel" data-panel="schedule">
      <div class="section-head desk-only-flex"><h2>${esc(t("alliances.regularTitle"))}</h2></div>
      <div class="mob-only mob-acc-list">
        ${alliancesList.map((a, idx) => `
          <details class="mob-acc"${idx === 0 ? " open" : ""} style="--ldr:${esc(a.color)};">
            <summary class="mob-acc-sum">
              <div style="display:flex;align-items:center;gap:0.6rem;min-width:0;">
                <img loading="lazy" decoding="async" src="${esc(a.img)}" alt="${esc(a.code)}" style="width:34px;height:34px;border-radius:10px;object-fit:cover;border:1.5px solid ${esc(a.color)};flex-shrink:0;">
                <div class="notranslate" style="min-width:0;"><strong style="color:${esc(a.color)};font-size:1rem;">${esc(a.code)}</strong> <span style="color:var(--text-dim);font-size:0.86rem;">${esc(a.name)}</span></div>
              </div>
              <span class="mob-acc-chev">▾</span>
            </summary>
            <div class="mob-acc-body">
              <div class="mob-sched-row"><span>${esc(t("alliances.colCage"))}</span><strong>${esc(a.cage)}</strong></div>
              <div class="mob-sched-row"><span>${esc(t("alliances.colTurmoil"))}</span><strong>${esc(a.turmoil)}</strong></div>
              <div class="mob-sched-row"><span>${esc(t("alliances.colCrystal"))}</span><strong>${esc(a.crystal)}</strong></div>
              <div class="mob-sched-row"><span>${esc(t("alliances.colSandsea"))}</span><strong>${esc(a.sandsea)}</strong></div>
            </div>
          </details>`).join("")}
      </div>
      <div class="table-wrap desk-only-block">
        <table>
          <thead><tr><th>${esc(t("vip.colAlliance"))}</th><th>${esc(t("alliances.colCage"))}</th><th>${esc(t("alliances.colTurmoil"))}</th><th>${esc(t("alliances.colCrystal"))}</th><th>${esc(t("alliances.colSandsea"))}</th></tr></thead>
          <tbody>
            ${alliancesList.map(a => `
              <tr>
                <td><div style="display:flex;align-items:center;gap:0.5rem;"><img loading="lazy" decoding="async" src="${esc(a.img)}" style="width:30px;height:30px;border-radius:8px;object-fit:cover;border:1px solid ${esc(a.color)};"><strong style="color:${esc(a.color)};">${esc(a.code)}</strong></div></td>
                <td>${esc(a.cage)}</td>
                <td>${esc(a.turmoil)}</td>
                <td>${esc(a.crystal)}</td>
                <td>${esc(a.sandsea)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>
  </div>`;
}

function renderGallery() {
  const activeTab = ui.galleryTab || "wardens";
  const aColors = { HAV: "#36d6a0", SoA: "#f5c451", ROF: "#ff6b81", NBD: "#68b5ff" };
  getAlliances().forEach(a => { if (a.code && a.color) aColors[a.code] = a.color; });
  const wardens = getWardens();
  const basePosters = [
    { id: "poster-bloomin", title: "WANTED: New Inmates — Queen Bloomin", img: "./assets/bloomin-poster.jpg", fn: "openPosterModal()" },
    { id: "poster-omar", title: "👑 OMAR: The 'NO' King — SoA R5", img: "./assets/omar-poster.jpg", fn: "openOmarPosterModal()" },
    { id: "poster-sam", title: "🙄 SAM: Lazy & Cute — ROF R5", img: "./assets/sam-poster.jpg", fn: "openSamPosterModal()" },
    { id: "poster-squeak", title: "⚔️ SQUEAK: Never Bow Down — NBD R5", img: "./assets/squeak-poster.jpg", fn: "openSqueakPosterModal()" }
  ];
  const extraPosters = state.galleryExtra || [];
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("gallery.kicker"))}</div>
      <h1>${esc(t("gallery.title"))}</h1>
    </div>
  </div>
  <div class="mob-seg-tabs" role="tablist" aria-label="Gallery Sections">
    <button type="button" role="tab" data-tab="wardens" aria-selected="${activeTab === "wardens"}" class="mob-seg-btn ${activeTab === "wardens" ? "active" : ""}" onclick="ui.galleryTab='wardens';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("crown", activeTab === "wardens", "mob-ic-svg") : "👑"}</span><span>${esc(t("gallery.title").split(" ")[0] || "Wardens")} (${wardens.length})</span></button>
    <button type="button" role="tab" data-tab="posters" aria-selected="${activeTab === "posters"}" class="mob-seg-btn ${activeTab === "posters" ? "active" : ""}" onclick="ui.galleryTab='posters';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("image", activeTab === "posters", "mob-ic-svg") : "🖼️"}</span><span>${esc((t("gallery.postersTitle") || "Posters").split("&")[0].replace(/^Featured\s+/i, "").trim() || "Posters")} (${basePosters.length + extraPosters.length})</span></button>
  </div>
  <div class="mob-tab-wrap" data-active-tab="${esc(activeTab)}">
    <div class="mob-tab-panel" data-panel="wardens">
      <div class="mob-only mob-gallery-grid">
        ${wardens.map(w => {
          const col = aColors[w.alliance] || "#e6b85c";
          return `
          <button type="button" class="mob-gal-card" style="--ldr:${esc(col)};" onclick="openWardenDetailSheet('${escJs(w.id)}')">
            <img loading="lazy" decoding="async" src="${esc(w.img)}" alt="${esc(w.name)}">
            <div class="mob-gal-overlay">
              <span class="mob-gal-tag notranslate">${esc(w.alliance)}</span>
              <strong class="mob-gal-name notranslate">${esc(w.name)}</strong>
            </div>
          </button>`;
        }).join("")}
      </div>
      <div class="grid-4 desk-only-grid">
        ${wardens.map(w => {
          const col = aColors[w.alliance] || "#e6b85c";
          return `
          <div class="card leader-card" style="--ldr:${esc(col)};">
            <img loading="lazy" decoding="async" class="leader-portrait" data-edit-img="warden-${esc(w.id)}" src="${esc(w.img)}" alt="${esc(w.name)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem;margin-top:0.2rem;">
              <span class="leader-badge">✦ ${esc(w.alliance)} · ${esc(w.role)}</span>
            </div>
            <h3 class="leader-name notranslate">${esc(w.name)}</h3>
            <p class="leader-duties" ${typeof trAttr === "function" ? trAttr(w.duties) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", w.duties)) || w.duties)}</p>
            <p class="leader-notes">“<span ${typeof trAttr === "function" ? trAttr(w.notes) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", w.notes)) || w.notes)}</span>”</p>
          </div>`;
        }).join("")}
      </div>
    </div>
    <div class="mob-tab-panel" data-panel="posters">
      <div class="section-head">
        <h2 class="desk-only">${esc(t("gallery.postersTitle"))}</h2>
        ${!isLoggedIn() ? `<button class="btn gold" onclick="navigate('vip')">${esc(t("gallery.signInSuggest"))}</button>` : (!isSamAdmin() ? `<button class="btn gold" onclick="openSuggestPosterModal()">${esc(t("gallery.suggestPoster"))}</button>` : "")}
      </div>
      <div class="mob-only mob-gallery-grid">
        ${basePosters.map(p => `
          <button type="button" class="mob-gal-card mob-poster-card" onclick="openPosterDetailSheet('${escJs(p.title)}','${escJs(p.img)}')">
            <img loading="lazy" decoding="async" src="${esc(p.img)}" alt="${esc(p.title)}">
            <div class="mob-gal-overlay"><strong class="mob-gal-name">${esc(p.title)}</strong></div>
          </button>`).join("")}
        ${extraPosters.map(g => `
          <button type="button" class="mob-gal-card mob-poster-card" onclick="openPosterDetailSheet('${escJs(g.title)}','${escJs(g.img)}')">
            <img loading="lazy" decoding="async" src="${esc(g.img)}" alt="${esc(g.title)}">
            <div class="mob-gal-overlay"><strong class="mob-gal-name">${esc(g.title)}</strong></div>
          </button>`).join("")}
      </div>
      <div class="grid-4 desk-only-grid">
        ${basePosters.map(p => `
          <div class="card">
            <img loading="lazy" decoding="async" src="${esc(p.img)}" data-edit-img="${esc(p.id)}" alt="${esc(p.title)}" style="width:100%;height:300px;object-fit:cover;border-radius:12px;cursor:pointer;border:1px solid var(--gold);" onclick="${p.fn}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-top:0.65rem;"><h3 style="margin:0;font-size:1.05rem;">${esc(p.title)}</h3></div>
          </div>`).join("")}
        ${extraPosters.map((g) => `<div class="card"><img loading="lazy" decoding="async" src="${esc(g.img)}" alt="${esc(g.title)}" style="width:100%;height:300px;object-fit:cover;border-radius:12px;border:1px solid var(--gold);"><div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-top:0.65rem;"><h3 style="margin:0;font-size:1.05rem;">${esc(g.title)}</h3></div></div>`).join("")}
      </div>
    </div>
  </div>`;
}

