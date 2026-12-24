// Cellblock 201 — Home Hub, Recent Posts, Gift Bar & Spotlight Sheet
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
  const activeLangMeta = typeof getActiveLangMeta === "function" ? getActiveLangMeta() : { code: "en", native: "English", dir: "ltr" };
  const hp = typeof getHomePrefs === "function" ? getHomePrefs() : { storyRing: true, news: true, recentPosts: true, alliances: true, quickCards: true, giftsEvents: true, polls: true, recruit: true };
  return `
  <div class="mob-only mob-hub-top">
    ${hp.storyRing ? `<div class="mob-story-ring" aria-label="Server 201 Spotlights">
      ${alliancesList.map(a => `
        <button type="button" class="mob-story-bubble" style="--ring:${esc(a.color)};" onclick="openSpotlightSheet('alliance','${escJs(a.code)}')">
          <span class="mob-story-av"><img src="${esc(a.img)}" alt="${esc(a.code)}" loading="lazy" decoding="async"></span>
          <span class="mob-story-lbl notranslate">${esc(a.code)}</span>
        </button>`).join("")}
      <button type="button" class="mob-story-bubble" data-story-route="recent" style="--ring:#fb7185;" onclick="navigate('recent')">
        <span class="mob-story-av mob-story-ic mob-story-recent" aria-hidden="true">
          <svg class="mob-story-badge-svg" viewBox="0 0 64 64" fill="none">
            <defs>
              <radialGradient id="cbRecentBg" cx="50%" cy="32%" r="68%">
                <stop offset="0%" stop-color="#4c1630"/>
                <stop offset="56%" stop-color="#1b1429"/>
                <stop offset="100%" stop-color="#080b12"/>
              </radialGradient>
              <linearGradient id="cbRecentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fde047"/>
                <stop offset="50%" stop-color="#fb7185"/>
                <stop offset="100%" stop-color="#c084fc"/>
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="30" fill="url(#cbRecentBg)"/>
            <rect x="14" y="17" width="36" height="30" rx="7" fill="rgba(10,12,24,0.82)" stroke="url(#cbRecentGrad)" stroke-width="2.4"/>
            <circle cx="24.5" cy="26.5" r="3.2" fill="#fde047"/>
            <path d="M16.5 42.5 26 33l6.5 6 5.5-5.5 9.5 9" stroke="url(#cbRecentGrad)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M48.5 11.5l1.3 3.4 3.4 1.3-3.4 1.2-1.3 3.4-1.2-3.4-3.4-1.2 3.4-1.3 1.2-3.4Z" fill="#fde047"/>
          </svg>
        </span>
        <span class="mob-story-lbl notranslate">Recent</span>
      </button>
      <button type="button" class="mob-story-bubble" style="--ring:#f5c451;" onclick="openSpotlightSheet('riddle','${hubIdx}')">
        <span class="mob-story-av mob-story-ic mob-story-riddle" aria-hidden="true">
          <svg class="mob-story-badge-svg" viewBox="0 0 64 64" fill="none">
            <defs>
              <radialGradient id="cbRiddleBg" cx="50%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#452b0c"/>
                <stop offset="58%" stop-color="#1b1424"/>
                <stop offset="100%" stop-color="#090c14"/>
              </radialGradient>
              <linearGradient id="cbRiddleGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fff8d6"/>
                <stop offset="48%" stop-color="#f5c451"/>
                <stop offset="100%" stop-color="#d97706"/>
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="30" fill="url(#cbRiddleBg)"/>
            <path d="M32 10 50 22v20L32 54 14 42V22L32 10Z" fill="rgba(245,196,81,0.12)" stroke="url(#cbRiddleGold)" stroke-width="2" stroke-linejoin="round"/>
            <path d="M25.5 26.2c0-3.6 2.9-6.2 6.7-6.2 3.7 0 6.5 2.4 6.5 5.8 0 2.5-1.4 4.1-3.8 5.4-1.8 1-2.4 1.8-2.4 3.5v1" stroke="url(#cbRiddleGold)" stroke-width="3.6" stroke-linecap="round"/>
            <circle cx="32.4" cy="42.4" r="2.5" fill="#fff7d6"/>
            <path d="M47 13l1.2 3.1L51.3 17l-3.1 1.1L47 21.2l-1.1-3.1-3.1-1.1 3.1-1L47 13Z" fill="#fde047"/>
            <circle cx="17.5" cy="18" r="1.5" fill="#34d399"/>
          </svg>
        </span>
        <span class="mob-story-lbl">${esc(t("riddleDay").split(" ")[0] || "Riddle")}</span>
      </button>
      <button type="button" class="mob-story-bubble" style="--ring:#36d6a0;" onclick="openSpotlightSheet('omar','latest')">
        <span class="mob-story-av mob-story-ic mob-story-tv" aria-hidden="true">
          <svg class="mob-story-badge-svg" viewBox="0 0 64 64" fill="none">
            <defs>
              <radialGradient id="cbTvBg" cx="50%" cy="32%" r="68%">
                <stop offset="0%" stop-color="#0f3a36"/>
                <stop offset="58%" stop-color="#0e1829"/>
                <stop offset="100%" stop-color="#080b12"/>
              </radialGradient>
              <linearGradient id="cbTvFrame" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6ee7b7"/>
                <stop offset="52%" stop-color="#34d399"/>
                <stop offset="100%" stop-color="#0ea5e9"/>
              </linearGradient>
              <linearGradient id="cbTvPlay" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fff8d6"/>
                <stop offset="55%" stop-color="#f5c451"/>
                <stop offset="100%" stop-color="#fb923c"/>
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="30" fill="url(#cbTvBg)"/>
            <path d="M23 14.5 31 21M41 14.5 33 21" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="22.5" cy="14" r="2" fill="#fde047"/>
            <circle cx="41.5" cy="14" r="2" fill="#34d399"/>
            <rect x="13" y="21" width="38" height="27" rx="7" fill="rgba(6,12,24,0.86)" stroke="url(#cbTvFrame)" stroke-width="2.4"/>
            <path d="M27.5 28.5 40 34.5 27.5 40.5V28.5Z" fill="url(#cbTvPlay)"/>
            <circle cx="44.5" cy="26.2" r="2" fill="#fb7185"/>
            <path d="M24 52h16" stroke="url(#cbTvFrame)" stroke-width="2.4" stroke-linecap="round"/>
          </svg>
        </span>
        <span class="mob-story-lbl notranslate">Omar TV</span>
      </button>
    </div>` : ""}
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
        <button type="button" class="btn mob-cta-btn" onclick="navigate('arcade')"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("arcade", false, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(t("nav.arcade")) : t("nav.arcade"))}</span></button>
        <button type="button" class="btn gold-outline mob-cta-btn" onclick="navigate('vip')"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("vip", false, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(t("openVip")) : t("openVip"))}</span></button>
        <button type="button" class="btn mob-cta-btn" onclick="navigate('board')"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("board", false, "mob-ic-svg") : ""}</span><span>${esc(typeof mobStripEmoji === "function" ? mobStripEmoji(t("openBoard")) : t("openBoard"))}</span></button>
      </div>
      <button type="button" id="hub-lang-btn-mob" class="btn hub-lang-btn mob-hub-lang-btn" onclick="openLanguageSelectorModal()" aria-label="${esc(t("common.langLabel", "Language"))}">
        <span class="hub-lang-left"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("globe", false, "mob-ic-svg") : "🌐"}</span><span>${esc(t("common.langLabel", "Language"))}</span></span>
        <span class="hub-lang-current notranslate">${esc(activeLangMeta.native)} · ${esc(activeLangMeta.code.toUpperCase())} ▾</span>
      </button>
    </section>
    ${hp.giftsEvents && giftList.length ? `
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
        <button class="btn" onclick="navigate('arcade')">${esc(t("nav.arcade"))}</button>
        <button class="btn" style="border-color:rgba(230,184,92,0.45);color:#f5d387;" onclick="navigate('vip')">🔐 ${esc(t("openVip"))}</button>
        <button class="btn" onclick="navigate('board')">📋 ${esc(t("openBoard"))}</button>
        <button type="button" id="hub-lang-btn-desk" class="btn hub-lang-btn" onclick="openLanguageSelectorModal()" aria-label="${esc(t("common.langLabel", "Language"))}">🌐 ${esc(t("common.langLabel", "Language"))}: <strong class="notranslate">${esc(activeLangMeta.native)}</strong></button>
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

  ${hp.news ? renderHomeNewsSection() : ""}

  ${hp.recentPosts ? renderRecentPostsSection() : ""}

  ${hp.alliances ? `<div class="section-head desk-only-flex">
    <h2>${esc(t("alliancesTitle"))}</h2>
    <button class="btn" onclick="navigate('alliances')">${esc(t("eventsBtn"))}</button>
  </div>
  <div class="grid-4 alliance-grid desk-only-grid">
    ${alliancesList.map(a => `
      <div class="card alliance-card leader-card" style="--ldr:${esc(a.color)};text-align:center;cursor:pointer;align-items:center;" onclick="navigate('alliances')">
        <img loading="lazy" decoding="async" data-edit-img="alliance-${esc(a.code)}" src="${esc(a.img)}" alt="${esc(a.name)}" style="width:96px;height:96px;border-radius:18px;object-fit:cover;object-position:top center;border:2px solid ${esc(a.color)};box-shadow:0 6px 18px rgba(0,0,0,0.45);margin:0 auto 0.45rem;display:block;">
        <div class="alliance-code-serif notranslate">${esc(a.code)}</div>
        <div class="alliance-title-clean notranslate">${esc(a.name)}</div>
        <div class="alliance-lead-pill notranslate">👑 ${esc(a.lead)}</div>
      </div>`).join("")}
  </div>` : ""}

  ${hp.quickCards ? `<div class="grid-3 desk-only-grid" style="margin-top:1.5rem;">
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
  </div>` : ""}

  ${hp.giftsEvents ? `<div class="grid-2 desk-only-grid" style="margin-top:1.5rem;">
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
          : `<button class="btn" style="padding:0.25rem 0.6rem;font-size:0.74rem;" onclick="openAddGiftCodeModal()">${esc(t("hub.suggest"))}</button>`}
      </div>
      <div style="display:flex;flex-direction:column;gap:0.5rem;margin-top:0.65rem;">
        ${giftList.length ? giftList.map(g => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;padding:0.55rem 0.75rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);">
            <div><code class="notranslate" style="color:var(--gold-soft);font-size:0.95rem;font-weight:800;">${esc(g.code)}</code> <span ${typeof trAttr === "function" ? trAttr(g.reward || "") : ""} style="font-size:0.78rem;color:var(--text-muted);margin-left:0.35rem;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", g.reward || "")) || g.reward || "")}</span></div>
            <button class="btn primary" style="padding:0.26rem 0.55rem;font-size:0.82rem;" title="${esc(t("hub.copyCode"))}" aria-label="${esc(t("hub.copyCode"))}" onclick="copyTextValue('${escJs(g.code)}','${escJs(t("hub.codeCopied"))}')">📋</button>
          </div>`).join("") : `<div style="font-size:0.84rem;color:var(--text-muted);">${esc(t("hub.noGiftCodes"))}</div>`}
      </div>
    </div>
  </div>` : ""}

  ${hp.polls ? `<div class="section-head">
    <h2>${esc(t("hub.pollsTitle"))}</h2>
    ${!isLoggedIn() ? `<button class="btn" style="font-size:0.76rem;" onclick="navigate('vip')">🔒 ${esc(t("signInBtn"))}</button>` : `<button class="btn gold" style="font-size:0.78rem;" onclick="openAddPollModal()">${esc(t("hub.suggestPoll"))}</button>`}
  </div>
  <div class="grid-2">
    ${(state.polls || []).length ? (state.polls || []).map((pl, pi) => {
      const totalV = (pl.votes || []).reduce((a, b) => a + Number(b || 0), 0);
      const myVote = (state.votedPolls || {})[pl.id];
      const pt = typeof getPollTimeStatus === "function" ? getPollTimeStatus(pl) : { hasLimit: false, expired: false, label: "" };
      return `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;margin-bottom:0.65rem;">
          <h3 ${typeof trAttr === "function" ? trAttr(pl.q, "poll:" + pi) : ""} style="margin:0;font-size:1.02rem;">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("poll:" + pi, pl.q)) || pl.q)}</h3>
          <div style="display:flex;align-items:center;gap:0.35rem;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end;">
            ${pt.hasLimit ? `<span class="chip ${pt.expired ? "rose" : "gold"}" style="font-size:0.7rem;padding:0.16rem 0.55rem;">${esc(pt.label)}</span>` : ""}
            ${typeof renderDynamicTranslateBtn === "function" ? renderDynamicTranslateBtn("poll", pi) : ""}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.45rem;">
          ${(pl.opts || []).map((opt, oi) => {
            const v = Number((pl.votes || [])[oi] || 0);
            const pct = totalV ? Math.round((v / totalV) * 100) : 0;
            const picked = myVote === oi;
            return `<button type="button" ${pt.expired ? "disabled" : `onclick="votePoll(${pi},${oi})"`} style="position:relative;overflow:hidden;text-align:left;padding:0.55rem 0.75rem;border-radius:10px;border:1px solid ${picked ? 'var(--gold)' : 'var(--border)'};background:var(--bg-2);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;${pt.expired ? 'opacity:0.78;cursor:not-allowed;' : ''}">
              <span style="position:absolute;inset:0 auto 0 0;width:${pct}%;background:${picked ? 'rgba(230,184,92,0.24)' : 'rgba(230,184,92,0.11)'};pointer-events:none;"></span>
              <span style="position:relative;z-index:1;font-weight:${picked ? '700' : '500'};">${picked ? '✅ ' : ''}<span ${typeof trAttr === "function" ? trAttr(opt, "poll:" + pi) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("poll:" + pi, opt)) || opt)}</span></span>
              <span style="position:relative;z-index:1;font-size:0.78rem;color:var(--gold-soft);font-weight:700;">${pct}% (${v})</span>
            </button>`;
          }).join("")}
        </div>
        <div style="font-size:0.74rem;color:var(--text-muted);margin-top:0.55rem;">${totalV} ${esc(t("hub.votes"))} · ${pt.expired ? "Poll ended" : esc(myVote !== undefined ? t("hub.youVoted") : t("hub.clickToVote"))}</div>
      </div>`;
    }).join("") : `<div class="card" style="color:var(--text-muted);">${esc(t("hub.noPolls"))}</div>`}
  </div>` : ""}

  ${hp.recruit ? `<div class="card gold" style="margin-top:1.5rem;display:flex;flex-wrap:wrap;gap:1.25rem;align-items:center;justify-content:space-between;">
    <div style="display:flex;gap:1.1rem;align-items:center;flex-wrap:wrap;">
      <img loading="lazy" decoding="async" src="./assets/bloomin-poster.jpg" alt="Server 201 Wanted Poster" style="width:110px;border-radius:12px;border:2px solid var(--gold);cursor:pointer;" onclick="openPosterModal()">
      <div>
        <div class="kicker" style="color:var(--gold);">${esc(t("hub.recruitingKicker"))}</div>
        <h3 style="font-size:1.35rem;">${esc(t("hub.recruitingTitle"))}</h3>
        <p style="font-size:0.88rem;color:var(--text-dim);margin:0;">${esc(t("hub.recruitingDesc"))}</p>
      </div>
    </div>
    <button class="btn gold" onclick="navigate('migrate')">${esc(t("hub.applyBtn"))}</button>
  </div>` : ""}`;
}

const HOME_PREFS_KEY = "cb201_home_prefs_v1";
const DEFAULT_HOME_PREFS = {
  storyRing: true,
  news: true,
  recentPosts: true,
  alliances: true,
  quickCards: true,
  giftsEvents: true,
  polls: true,
  recruit: true
};

function getMemberPhotoLimit() {
  const raw = Number(state.siteConfig && state.siteConfig.memberPhotoLimit);
  if (Number.isFinite(raw) && raw >= 10 && raw <= 500) return Math.round(raw);
  return 30;
}

function getHomePrefs() {
  const out = Object.assign({}, DEFAULT_HOME_PREFS);
  if (state.siteConfig && state.siteConfig.recentPostsEnabled === false) out.recentPosts = false;
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  if (signedIn) {
    const uKey = String(state.vipUser.username || "").trim().toLowerCase();
    const cloud = state.accountProfiles && state.accountProfiles[uKey] && state.accountProfiles[uKey].homePrefs;
    if (cloud && typeof cloud === "object") {
      for (const k of Object.keys(DEFAULT_HOME_PREFS)) {
        if (typeof cloud[k] === "boolean") out[k] = cloud[k];
      }
      return out;
    }
  }
  try {
    const raw = localStorage.getItem(HOME_PREFS_KEY);
    if (!raw) return out;
    const parsed = JSON.parse(raw);
    for (const k of Object.keys(DEFAULT_HOME_PREFS)) {
      if (typeof parsed[k] === "boolean") out[k] = parsed[k];
    }
    return out;
  } catch (e) {
    return out;
  }
}

function saveHomePrefs(prefs) {
  const out = Object.assign({}, DEFAULT_HOME_PREFS);
  for (const k of Object.keys(DEFAULT_HOME_PREFS)) {
    out[k] = Boolean(prefs && prefs[k]);
  }
  try { localStorage.setItem(HOME_PREFS_KEY, JSON.stringify(out)); } catch (e) {}
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  if (signedIn) {
    const uKey = String(state.vipUser.username || "").trim().toLowerCase();
    if (!state.accountProfiles || typeof state.accountProfiles !== "object") state.accountProfiles = {};
    state.accountProfiles[uKey] = Object.assign({}, state.accountProfiles[uKey] || {}, { homePrefs: out });
    if (typeof apiSaveMemberHomePrefs === "function") {
      apiSaveMemberHomePrefs(out).catch(() => {});
    }
  }
  return out;
}

function resetHomePrefs() {
  try { localStorage.removeItem(HOME_PREFS_KEY); } catch (e) {}
  const defaults = Object.assign({}, DEFAULT_HOME_PREFS);
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  if (signedIn) {
    const uKey = String(state.vipUser.username || "").trim().toLowerCase();
    if (!state.accountProfiles || typeof state.accountProfiles !== "object") state.accountProfiles = {};
    state.accountProfiles[uKey] = Object.assign({}, state.accountProfiles[uKey] || {}, { homePrefs: defaults });
    if (typeof apiSaveMemberHomePrefs === "function") {
      apiSaveMemberHomePrefs(defaults).catch(() => {});
    }
  }
  closeModal();
  toast(signedIn ? "↺ Home layout reset & synced online!" : "↺ Home layout reset to default!");
  render();
}

function openManageHomeModal() {
  const hp = getHomePrefs();
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  const items = [
    { key: "recentPosts", icon: "✨", title: "Recent Posts", desc: "Latest member profile photos, gallery posters & board posts" },
    { key: "news",        icon: "📰", title: "Latest Edition (News)", desc: "Featured story and around Server 201 newsroom cards" },
    { key: "giftsEvents", icon: "🎁", title: "Gift Codes & Next Event", desc: "Active reward codes strip and live next-event countdown" },
    { key: "polls",       icon: "📊", title: "Community Polls", desc: "Vote on live Server 201 polls right on Home" },
    { key: "storyRing",   icon: "⭕", title: "Top Story Ring (Phone)", desc: "4 Leaders, Recent Posts, Riddle & Omar TV bubbles on mobile" },
    { key: "alliances",   icon: "⚔️", title: "Alliances & Leaders (PC)", desc: "Top 4 alliance cards grid on desktop Home" },
    { key: "quickCards",  icon: "🚀", title: "Quick Cards (PC)", desc: "Omar TV, VIP Lounge & Board feature cards on desktop" },
    { key: "recruit",     icon: "📢", title: "Recruitment Banner", desc: "Server 201 migration & wanted poster banner at the bottom" }
  ];
  openModal(`
    <h3>⚙️ Manage My Home</h3>
    <p style="font-size:0.84rem;color:var(--text-dim);margin:0 0 0.85rem;">${signedIn ? "☁️ Synced online to your account across iPhone, Android &amp; PC. Your choices only change your own Home." : "Choose what you want to see on your Home page. Sign in to sync your layout online across iPhone, Android &amp; PC."}</p>
    <form onsubmit="applyManageHomeForm(event)" style="display:flex;flex-direction:column;gap:0.5rem;">
      ${items.map(it => `
        <label style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;padding:0.65rem 0.8rem;border-radius:12px;background:var(--bg-2);border:1px solid var(--border);cursor:pointer;">
          <div style="min-width:0;">
            <div style="font-weight:700;font-size:0.88rem;color:var(--text);">${it.icon} ${esc(it.title)}</div>
            <div style="font-size:0.76rem;color:var(--text-muted);margin-top:0.1rem;">${esc(it.desc)}</div>
          </div>
          <input type="checkbox" name="${it.key}" ${hp[it.key] ? "checked" : ""} style="width:20px;height:20px;accent-color:var(--gold);flex-shrink:0;cursor:pointer;">
        </label>`).join("")}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-top:0.75rem;">
        <button type="button" class="btn" onclick="resetHomePrefs()">↺ Reset Default</button>
        <div style="display:flex;gap:0.45rem;">
          <button type="button" class="btn" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn primary">💾 Save Home</button>
        </div>
      </div>
    </form>
  `);
}

function applyManageHomeForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const next = {};
  for (const k of Object.keys(DEFAULT_HOME_PREFS)) {
    next[k] = fd.get(k) !== null;
  }
  saveHomePrefs(next);
  closeModal();
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username;
  toast(signedIn ? "☁️ Home layout saved & synced online!" : "✅ Home layout updated on this device!");
  render();
}

function renderRecentPostsSection() {
  const filter = ui.recentPostsFilter || "all";
  const curUser = (typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username)
    ? String(state.vipUser.username).trim().toLowerCase()
    : "";
  const memberPhotos = (Array.isArray(state.memberGallery) ? state.memberGallery : [])
    .filter(m => m && m.img)
    .map((m, idx) => ({
      type: "photo",
      id: m.id,
      name: m.name || m.ownerUsername || "Member",
      ownerUsername: String(m.ownerUsername || "").trim().toLowerCase(),
      alliance: m.alliance || "",
      img: m.img,
      text: m.description || "",
      date: m.updatedAt || m.createdAt || "",
      likes: Array.isArray(m.likes) ? m.likes.length : 0,
      liked: Boolean(curUser && Array.isArray(m.likes) && m.likes.includes(curUser)),
      comments: Array.isArray(m.comments) ? m.comments.length : 0,
      sortKey: `${m.updatedAt || m.createdAt || "0000-00-00"}-${String(idx).padStart(5, "0")}`
    }))
    .sort((a, b) => b.sortKey.localeCompare(a.sortKey));

  const posters = (Array.isArray(state.galleryExtra) ? state.galleryExtra : [])
    .filter(g => g && g.img)
    .map((g, idx) => ({
      type: "poster",
      title: g.title || "Community Poster",
      name: g.by || "Server 201",
      img: g.img,
      date: g.date || "",
      sortKey: `${g.date || "0000-00-00"}-${String(idx).padStart(5, "0")}`
    }))
    .reverse();

  const boardItems = (Array.isArray(state.boardPosts) ? state.boardPosts : [])
    .filter(p => p && p.text)
    .map(p => ({
      type: "board",
      channel: p.channel === "turkish-chat" ? "global-chat" : (p.channel || "announcements"),
      name: typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(p.author || "Member") : (p.author || "Member"),
      date: p.date || "",
      text: p.text
    }))
    .reverse();

  const homeLimit = Math.min(16, Math.max(2, Number((state.siteConfig && state.siteConfig.recentPostsHomeLimit) || 6)));
  let feed = [];
  if (filter === "photos") {
    feed = [...memberPhotos.slice(0, homeLimit), ...posters.slice(0, 4)].slice(0, Math.max(homeLimit, 8));
  } else if (filter === "board") {
    feed = boardItems.slice(0, homeLimit);
  } else {
    const photoCap = Math.max(2, Math.ceil(homeLimit * 0.65));
    const photoBatch = [...memberPhotos.slice(0, photoCap), ...posters.slice(0, 2)].slice(0, photoCap);
    const boardBatch = boardItems.slice(0, Math.max(2, homeLimit - photoBatch.length));
    feed = [...photoBatch, ...boardBatch].slice(0, homeLimit);
  }

  const photoCount = memberPhotos.length + posters.length;
  const boardCount = boardItems.length;

  const renderCard = (item) => {
    if (item.type === "photo") {
      const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(item.img, "./assets/hero-bg.jpg") : item.img;
      const styledName = typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(item.name, item.ownerUsername) : esc(item.name);
      const authorBtn = item.ownerUsername
        ? `<button type="button" class="rp-author-btn" onclick="event.stopPropagation();openProfileByIdentity('${escJs(item.ownerUsername)}','${escJs(item.name)}','')">${styledName}</button>`
        : `<strong class="rp-author-name">${styledName}</strong>`;
      return `<article class="card rp-card" onclick="openMemberGalleryDetail('${escJs(item.id)}')">
        <div class="rp-media">
          <img loading="lazy" decoding="async" src="${esc(imgSrc)}" alt="${esc(item.name)}">
          <span class="rp-type-badge">📸 Profile Photo</span>
          ${item.alliance ? `<span class="rp-ally-badge">${esc(item.alliance)}</span>` : ""}
        </div>
        <div class="rp-body">
          <div class="rp-head">
            ${authorBtn}
            ${item.date ? `<span class="rp-date notranslate">${esc(item.date)}</span>` : ""}
          </div>
          ${item.text ? `<p class="rp-caption">${esc(item.text)}</p>` : `<p class="rp-caption rp-muted">Shared a new photo on their profile.</p>`}
          <div class="rp-foot">
            <div class="rp-actions">
              <button type="button" class="rp-act-btn ${item.liked ? "liked" : ""}" onclick="event.stopPropagation();toggleMemberPhotoLike('${escJs(item.id)}',true)" aria-label="Like photo">${item.liked ? "❤️" : "🤍"} ${item.likes}</button>
              <button type="button" class="rp-act-btn" onclick="event.stopPropagation();openMemberGalleryDetail('${escJs(item.id)}')" aria-label="Comment on photo">💬 ${item.comments}</button>
            </div>
            <span class="rp-open-link">View →</span>
          </div>
        </div>
      </article>`;
    }
    if (item.type === "poster") {
      const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(item.img, "./assets/hero-bg.jpg") : item.img;
      return `<article class="card rp-card" onclick="openPosterDetailSheet('${escJs(item.title)}','${escJs(imgSrc)}')">
        <div class="rp-media">
          <img loading="lazy" decoding="async" src="${esc(imgSrc)}" alt="${esc(item.title)}">
          <span class="rp-type-badge">🖼️ Gallery Poster</span>
        </div>
        <div class="rp-body">
          <div class="rp-head">
            <strong class="rp-author-name">${esc(item.title)}</strong>
            ${item.date ? `<span class="rp-date notranslate">${esc(item.date)}</span>` : ""}
          </div>
          <p class="rp-caption rp-muted">By ${esc(item.name)}</p>
          <div class="rp-foot">
            <span>Gallery</span>
            <span class="rp-open-link">Open →</span>
          </div>
        </div>
      </article>`;
    }
    return `<article class="card rp-card rp-board-card" onclick="ui.activeChannel='${escJs(item.channel)}';navigate('board')">
      <div class="rp-body">
        <div class="rp-head">
          <span class="chip">#${esc(item.channel)}</span>
          ${item.date ? `<span class="rp-date notranslate">${esc(item.date)}</span>` : ""}
        </div>
        <strong class="rp-author-name" style="color:var(--emerald);">${typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(item.name) : esc(item.name)}</strong>
        <p class="rp-caption rp-board-text">${esc(item.text)}</p>
        <div class="rp-foot">
          <span>💬 Community Board</span>
          <span class="rp-open-link">Open Board →</span>
        </div>
      </div>
    </article>`;
  };

  return `
  <section class="recent-posts-sec" aria-label="Recent Posts">
    <div class="section-head" style="margin-top:1.75rem;">
      <div>
        <div class="kicker">LIVE COMMUNITY FEED</div>
        <h2 style="margin:0.15rem 0 0;">✨ Recent Posts</h2>
      </div>
      <div class="rp-head-actions">
        <div class="rp-pills" role="tablist" aria-label="Filter recent posts">
          <button type="button" class="rp-pill ${filter === "all" ? "active" : ""}" onclick="ui.recentPostsFilter='all';render()">All</button>
          <button type="button" class="rp-pill ${filter === "photos" ? "active" : ""}" onclick="ui.recentPostsFilter='photos';render()">📸 Photos${photoCount ? ` (${photoCount})` : ""}</button>
          <button type="button" class="rp-pill ${filter === "board" ? "active" : ""}" onclick="ui.recentPostsFilter='board';render()">💬 Board${boardCount ? ` (${boardCount})` : ""}</button>
        </div>
        <button type="button" class="btn" style="padding:0.32rem 0.72rem;font-size:0.78rem;" onclick="navigate('recent')">See All →</button>
      </div>
    </div>
    ${feed.length
      ? `<div class="recent-posts-grid">${feed.map(renderCard).join("")}</div>`
      : `<div class="card" style="text-align:center;color:var(--text-muted);padding:1.4rem 1rem;">${filter === "photos" ? "No member photos uploaded yet — sign in and add a photo to your profile!" : "No recent community posts yet."}</div>`}
  </section>`;
}

function renderRecentPostsPage() {
  const filter = ui.recentPostsFilter || "all";
  const curUser = (typeof isLoggedIn === "function" && isLoggedIn() && state.vipUser && state.vipUser.username)
    ? String(state.vipUser.username).trim().toLowerCase()
    : "";
  const memberPhotos = (Array.isArray(state.memberGallery) ? state.memberGallery : [])
    .filter(m => m && m.img)
    .map((m, idx) => ({
      type: "photo",
      id: m.id,
      name: m.name || m.ownerUsername || "Member",
      ownerUsername: String(m.ownerUsername || "").trim().toLowerCase(),
      alliance: m.alliance || "",
      img: m.img,
      text: m.description || "",
      date: m.updatedAt || m.createdAt || "",
      likes: Array.isArray(m.likes) ? m.likes.length : 0,
      liked: Boolean(curUser && Array.isArray(m.likes) && m.likes.includes(curUser)),
      comments: Array.isArray(m.comments) ? m.comments.length : 0,
      sortKey: `${m.updatedAt || m.createdAt || "0000-00-00"}-${String(idx).padStart(5, "0")}`
    }))
    .sort((a, b) => b.sortKey.localeCompare(a.sortKey));

  const posters = (Array.isArray(state.galleryExtra) ? state.galleryExtra : [])
    .filter(g => g && g.img)
    .map(g => ({
      type: "poster",
      title: g.title || "Community Poster",
      name: g.by || "Server 201",
      img: g.img,
      date: g.date || ""
    }))
    .reverse();

  const boardItems = (Array.isArray(state.boardPosts) ? state.boardPosts : [])
    .filter(p => p && p.text)
    .map(p => ({
      type: "board",
      channel: p.channel === "turkish-chat" ? "global-chat" : (p.channel || "announcements"),
      name: typeof cleanPublicDisplayName === "function" ? cleanPublicDisplayName(p.author || "Member") : (p.author || "Member"),
      date: p.date || "",
      text: p.text
    }))
    .reverse();

  let feed = [];
  if (filter === "photos") {
    feed = [...memberPhotos, ...posters].slice(0, 36);
  } else if (filter === "board") {
    feed = boardItems.slice(0, 36);
  } else {
    feed = [...memberPhotos, ...posters, ...boardItems].slice(0, 36);
  }

  const photoCount = memberPhotos.length + posters.length;
  const boardCount = boardItems.length;
  const signedIn = typeof isLoggedIn === "function" && isLoggedIn();

  const renderCard = (item) => {
    if (item.type === "photo") {
      const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(item.img, "./assets/hero-bg.jpg") : item.img;
      const styledName = typeof renderStyledAuthorHtml === "function" ? renderStyledAuthorHtml(item.name, item.ownerUsername) : esc(item.name);
      const authorBtn = item.ownerUsername
        ? `<button type="button" class="rp-author-btn" onclick="event.stopPropagation();openProfileByIdentity('${escJs(item.ownerUsername)}','${escJs(item.name)}','')">${styledName}</button>`
        : `<strong class="rp-author-name">${styledName}</strong>`;
      return `<article class="card rp-card" onclick="openMemberGalleryDetail('${escJs(item.id)}')">
        <div class="rp-media">
          <img loading="lazy" decoding="async" src="${esc(imgSrc)}" alt="${esc(item.name)}">
          <span class="rp-type-badge">📸 Profile Photo</span>
          ${item.alliance ? `<span class="rp-ally-badge">${esc(item.alliance)}</span>` : ""}
        </div>
        <div class="rp-body">
          <div class="rp-head">
            ${authorBtn}
            ${item.date ? `<span class="rp-date notranslate">${esc(item.date)}</span>` : ""}
          </div>
          ${item.text ? `<p class="rp-caption">${esc(item.text)}</p>` : `<p class="rp-caption rp-muted">Shared a new photo on their profile.</p>`}
          <div class="rp-foot">
            <div class="rp-actions">
              <button type="button" class="rp-act-btn ${item.liked ? "liked" : ""}" onclick="event.stopPropagation();toggleMemberPhotoLike('${escJs(item.id)}',true)" aria-label="Like photo">${item.liked ? "❤️" : "🤍"} ${item.likes}</button>
              <button type="button" class="rp-act-btn" onclick="event.stopPropagation();openMemberGalleryDetail('${escJs(item.id)}')" aria-label="Comment on photo">💬 ${item.comments}</button>
            </div>
            <span class="rp-open-link">View →</span>
          </div>
        </div>
      </article>`;
    }
    if (item.type === "poster") {
      const imgSrc = typeof safeImgSrc === "function" ? safeImgSrc(item.img, "./assets/hero-bg.jpg") : item.img;
      return `<article class="card rp-card" onclick="openPosterDetailSheet('${escJs(item.title)}','${escJs(imgSrc)}')">
        <div class="rp-media">
          <img loading="lazy" decoding="async" src="${esc(imgSrc)}" alt="${esc(item.title)}">
          <span class="rp-type-badge">🖼️ Gallery Poster</span>
        </div>
        <div class="rp-body">
          <div class="rp-head">
            <strong class="rp-author-name">${esc(item.title)}</strong>
            ${item.date ? `<span class="rp-date notranslate">${esc(item.date)}</span>` : ""}
          </div>
          <p class="rp-caption rp-muted">By ${esc(item.name)}</p>
          <div class="rp-foot">
            <span>Gallery</span>
            <span class="rp-open-link">Open →</span>
          </div>
        </div>
      </article>`;
    }
    return `<article class="card rp-card rp-board-card" onclick="ui.activeChannel='${escJs(item.channel)}';navigate('board')">
      <div class="rp-body">
        <div class="rp-head">
          <span class="chip">#${esc(item.channel)}</span>
          ${item.date ? `<span class="rp-date notranslate">${esc(item.date)}</span>` : ""}
        </div>
        <strong class="rp-author-name" style="color:var(--emerald);">${esc(item.name)}</strong>
        <p class="rp-caption rp-board-text">${esc(item.text)}</p>
        <div class="rp-foot">
          <span>💬 Community Board</span>
          <span class="rp-open-link">Open Board →</span>
        </div>
      </div>
    </article>`;
  };

  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">LIVE COMMUNITY FEED · SERVER 201</div>
      <h1>✨ Recent Posts</h1>
      <p style="color:var(--text-dim);margin:0;">Latest member profile photos, gallery posters, and community board posts — all in one stream.</p>
    </div>
    <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
      ${signedIn ? `<button type="button" class="btn primary" onclick="openMemberGalleryModal()">➕ Upload Photo</button>` : `<button type="button" class="btn gold" onclick="navigate('vip')">🔒 Sign In to Post</button>`}
      <button type="button" class="btn" onclick="navigate('gallery')">📸 Gallery</button>
      <button type="button" class="btn" onclick="navigate('board')">💬 Board</button>
    </div>
  </div>
  <div class="rp-pills" role="tablist" aria-label="Filter recent posts" style="margin-bottom:1rem;">
    <button type="button" class="rp-pill ${filter === "all" ? "active" : ""}" onclick="ui.recentPostsFilter='all';render()">All (${photoCount + boardCount})</button>
    <button type="button" class="rp-pill ${filter === "photos" ? "active" : ""}" onclick="ui.recentPostsFilter='photos';render()">📸 Photos (${photoCount})</button>
    <button type="button" class="rp-pill ${filter === "board" ? "active" : ""}" onclick="ui.recentPostsFilter='board';render()">💬 Board (${boardCount})</button>
  </div>
  ${feed.length
    ? `<div class="recent-posts-grid">${feed.map(renderCard).join("")}</div>`
    : `<div class="card" style="text-align:center;color:var(--text-muted);padding:2rem 1rem;">${filter === "photos" ? "No member photos uploaded yet — sign in and share the first photo on your profile!" : "No recent community posts yet."}</div>`}`;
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
        <img src="${esc(aImg)}" alt="${esc(a.name)}" style="width:72px;height:72px;border-radius:16px;object-fit:cover;object-position:top center;border:2px solid ${aCol};flex-shrink:0;">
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
        <div class="video-box omar-spotlight-video" style="margin-bottom:0.75rem;">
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
    if (typeof pauseBgAnthemFor === "function") pauseBgAnthemFor("omar-modal");
  }
}

