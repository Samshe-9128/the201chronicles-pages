// ---------------------------------------------------------------------------
// CELLBLOCK 201 · SCALABLE LAZY-LOADED MULTI-LANGUAGE ENGINE (30 LANGUAGES)
// Pure data & function declarations ONLY — zero top-level execution depending on later scripts.
// English (en) is bundled inline for instant 0ms fallback; all other 29 locales
// are lazy-loaded from ./locales/<code>.json?v=<BUILD_ID> and cached in memory + SW.
// Includes lightweight on-demand dynamic translation for Newsroom articles,
// Board posts, and Announcements (in-memory only — never mutates D1/localStorage).
// ---------------------------------------------------------------------------

/** Supported languages (30 major world languages; ar, ur & fa use RTL). */
const SUPPORTED_LANGS = Object.freeze([
  { code: "en", native: "English", dir: "ltr" },
  { code: "es", native: "Español", dir: "ltr" },
  { code: "zh", native: "中文", dir: "ltr" },
  { code: "hi", native: "हिन्दी", dir: "ltr" },
  { code: "ar", native: "العربية", dir: "rtl" },
  { code: "fr", native: "Français", dir: "ltr" },
  { code: "pt", native: "Português", dir: "ltr" },
  { code: "ru", native: "Русский", dir: "ltr" },
  { code: "id", native: "Bahasa Indonesia", dir: "ltr" },
  { code: "de", native: "Deutsch", dir: "ltr" },
  { code: "ja", native: "日本語", dir: "ltr" },
  { code: "ko", native: "한국어", dir: "ltr" },
  { code: "it", native: "Italiano", dir: "ltr" },
  { code: "vi", native: "Tiếng Việt", dir: "ltr" },
  { code: "th", native: "ไทย", dir: "ltr" },
  { code: "ur", native: "اردو", dir: "rtl" },
  { code: "bn", native: "বাংলা", dir: "ltr" },
  { code: "pl", native: "Polski", dir: "ltr" },
  { code: "tr", native: "Türkçe", dir: "ltr" },
  { code: "fa", native: "فارسی", dir: "rtl" },
  { code: "tl", native: "Tagalog", dir: "ltr" },
  { code: "ms", native: "Bahasa Melayu", dir: "ltr" },
  { code: "nl", native: "Nederlands", dir: "ltr" },
  { code: "uk", native: "Українська", dir: "ltr" },
  { code: "sw", native: "Kiswahili", dir: "ltr" },
  { code: "mr", native: "मराठी", dir: "ltr" },
  { code: "te", native: "తెలుగు", dir: "ltr" },
  { code: "ta", native: "தமிழ்", dir: "ltr" },
  { code: "pa", native: "ਪੰਜਾਬੀ", dir: "ltr" },
  { code: "ro", native: "Română", dir: "ltr" }
]);

const LANG_ALIASES = Object.freeze({ fil: "tl", in: "id" });

const SUPPORTED_LANG_MAP = Object.freeze(
  SUPPORTED_LANGS.reduce((acc, item) => { acc[item.code] = item; return acc; }, {})
);

/** Built-in English (en) fallback dictionary (complete UI coverage). */
const I18N_EN = {
  nav: {
    hub: "🏠 Home", news: "📰 News", whoami: "🎭 Who Am I?", omar: "📺 Omar TV",
    vip: "🔐 VIP", board: "📋 Rules", alliances: "⚔️ Events", gallery: "👑 Gallery",
    arcade: "🎮 Arcade", migrate: "🚀 Migrate", admin: "🛡️ Admin Hub"
  },
  mbn: { hub: "Home", news: "News", events: "Events", arcade: "Arcade", admin: "Admin", more: "Menu" },
  heroKicker: "LANDS OF JAIL · SERVER 201 ORIGINAL HUB",
  heroTitle: "Welcome to Cellblock 201",
  heroDesc: "An original community hub built for Haven, Son of Anarchy, Rise of Farkers & Never Bow Down — rules, strategies, live events, Chronicles newsroom, Omar TV & VIP roster for all Server 201 players.",
  riddleDay: "Riddle of the Day",
  openBoard: "Rules",
  openVip: "VIP",
  quizBtn: "🏛️ Quiz",
  whoAmIBtn: "🎭 Who Am I?",
  guessBtn: "🎯 Guess",
  alliancesTitle: "Server 201 Alliances",
  eventsBtn: "📅 Events",
  omarChip: "📺 Omar TV",
  omarTitle: "Omar's YouTube Hub",
  omarDesc: "Watch Omar's Lands of Jail highlights, strategy clips, and Server 201 banter right inside the hub.",
  watchBtn: "▶️ Watch",
  vipChip: "📊 VIP Roster",
  vipTitle: "Tension's T11 & Hero List",
  vipDesc: "Approved VIP members can search who has T11s, main heroes, and import Tension's Excel/CSV roster directly.",
  boardChip: "🌐 Discord-Free Hub",
  boardCardTitle: "Rules & Strategies",
  boardCardDesc: "Built like Discord channels so every Server 201 player can read announcements, NAP rules, and guides anywhere.",
  openBtn: "💬 Open",
  clockKicker: "LIVE SERVER CLOCK (UTC-02:00)",
  nextEventTitle: "⏰ Next Event",
  calcSt: "Calculating Server Time (ST)…",
  boardKicker: "DISCORD-FREE SERVER BOARD · MULTILINGUAL 🌐",
  boardTitle: "Rules, Strategies & Announcements",
  boardDesc: "Structured like Discord channels so every Server 201 player never misses a single update.",
  channelsLabel: "Channels",
  chAnnouncements: "# announcements",
  chRules: "# server-rules",
  chStrategies: "# strategies-and-guides",
  chGlobal: "# global-chat 🌐",
  signInToPost: "🔒 Sign in to post news, rules, or strategy tips (reviewed by Admin before publishing).",
  signInBtn: "Sign In",
  publishBtn: "Publish",
  sendApprovalBtn: "📩 Send for Approval",
  postPlaceholder: "Write announcement, news, rule, or strategy tip...",
  hub: {
    freeRewards: "FREE REWARDS",
    giftCodes: "🎁 Gift Codes",
    addCode: "➕ Code",
    suggest: "📩 Suggest",
    noGiftCodes: "No active gift codes right now.",
    pollsTitle: "🗳️ Community Polls",
    addPoll: "➕ Poll",
    suggestPoll: "📩 Suggest Poll",
    votes: "total votes",
    youVoted: "You voted",
    clickToVote: "Click an option to vote",
    noPolls: "No active community polls right now.",
    recruitingKicker: "SERVER 201 IS RECRUITING",
    recruitingTitle: "Get Your Mugshot Ready & Join Server 201",
    recruitingDesc: "Active, slightly unhinged, and ready to fight? Apply directly to HAV, SoA, ROF, or NBD.",
    applyBtn: "🚀 Apply",
    copyCode: "Copy gift code",
    codeCopied: "Gift code copied!"
  },
  whoami: {
    kicker: "SERVER 201 RIDDLE GAME",
    title: "🎭 Who Am I?",
    desc: "Solve the riddle below — a fresh random riddle loads automatically when you answer!",
    addRiddle: "➕ Riddle",
    riddleBadge: "🎲 Riddle",
    solved: "✅ Solved",
    by: "By",
    hintLabel: "💡 Hint",
    guessPh: "Type your answer...",
    goBtn: "🎯 Go",
    revealBtn: "👀 Reveal",
    nextBtn: "🎲 Next",
    answerPrefix: "Answer",
    modalAddTitle: "Add / Paste Riddles",
    modalSuggestTitle: "Suggest a Riddle for Approval",
    publishRiddles: "+ Publish Riddle(s)"
  },
  omar: {
    kicker: "YOUTUBE SHOWCASE",
    title: "📺 Omar TV — YouTube Videos",
    desc: "Click any video to play directly inside the built-in player, or open Theater Mode.",
    syncBtn: "🔄 Sync",
    addVideo: "➕ Video",
    posterKicker: "SOA ALLIANCE · R5 LEADER",
    posterTitle: "👑 Omar — The 'NO' King",
    posterDesc: "\"NO!\" is his favorite word — mandatory pre-SvS belly dancing, 100% survival instinct, and R4 troublemakers teleporting him to the middle of nowhere.",
    posterBtn: "🖼️ Poster",
    theaterBtn: "🖥️ Theater"
  },
  vip: {
    kicker: "MEMBER & VIP ACCESS",
    title: "🔐 Server 201 Member & VIP Lounge",
    desc: "Sign in with your account or register free as a Server 201 Member to unlock Tension's T11 Roster, submit content, and get promoted by admins.",
    signInTitle: "🔑 Sign In (Member / Admin)",
    usernameLabel: "Username / In-Game Name *",
    allianceLabel: "Alliance *",
    passwordLabel: "Password *",
    passwordPh: "Enter your password",
    signInSubmit: "🔓 Sign In",
    registerTitle: "👤 Create Member Account (Sign Up)",
    inGameNameLabel: "In-Game Name *",
    chooseUserLabel: "Choose Username *",
    choosePassLabel: "Choose Password *",
    confirmPassLabel: "Confirm Password *",
    registerBtn: "✨ Register as Member",
    t11ReqTitle: "📋 Request Listing on Tension's T11 Roster",
    t11NotesLabel: "T11 / Notes",
    t11ReqBtn: "📩 Send T11 Request",
    unlockedKicker: "VIP ACCESS UNLOCKED",
    rosterTitle: "📊 Tension's T11 & Hero Roster",
    rosterDesc: "Overview of who has which T11s and heroes across Server 201. Upload Tension's CSV/Excel export to populate instantly.",
    addPlayer: "➕ Player",
    memberHubTitle: "✨ Member Suggestion Hub",
    memberHubDesc: "Submit ideas for any section — once an Admin approves, it goes live on Cellblock 201!",
    allAlliances: "All Alliances",
    searchPh: "Search player, T11, or hero...",
    colPlayer: "Player",
    colAlliance: "Alliance",
    colT11: "T11 Status",
    colTroops: "Troop Focus",
    colHeroes: "Main Heroes",
    colPower: "Power",
    colActions: "Actions",
    mySubsTitle: "📩 My Submissions Status"
  },
  alliances: {
    kickerPrefix: "SERVER 201",
    alliancesWord: "ALLIANCES",
    title: "Alliances & Event Schedules",
    desc: "All times shown in Server Time (ST · UTC-02:00). Dated events appear only on their scheduled date.",
    addEvent: "+ Add Event",
    addAlliance: "+ Add Alliance",
    signInSuggest: "🔒 Sign In to Suggest Event",
    suggestEvent: "📩 Suggest Event",
    leadLabel: "👑 Lead",
    upcomingTitle: "📅 Upcoming & Dated Events",
    colEvent: "Event",
    colDate: "Date / Repeat",
    colServerTime: "Server Time (ST)",
    colLocalTime: "Your Local Time",
    colNote: "Note",
    pastBadge: "⌛ Past",
    dailyBadge: "🔁 Daily",
    regularTitle: "Alliance Regular Schedule Table (Server Time)",
    colCage: "Cage",
    colTurmoil: "Turmoil Surge",
    colCrystal: "Crystal Clash",
    colSandsea: "Sandsea"
  },
  gallery: {
    kicker: "LEADERS & ARTWORK",
    title: "Wardens & Server Gallery",
    addWarden: "+ Add Warden",
    postersTitle: "Featured Posters & Memes",
    addPoster: "+ Add Poster / Meme",
    signInSuggest: "🔒 Sign In to Suggest Poster",
    suggestPoster: "📩 Suggest Poster / Meme"
  },
  arcade: {
    kicker: "PLAY & HANG OUT",
    title: "🎮 Cellblock 201 Arcade",
    duckyEaten: "Ducky eaten",
    bodWhips: "BOD whips",
    rallyBest: "Rally Sync Best",
    manageGames: "🛠️ Manage Games",
    addTrivia: "+ Add Trivia",
    addCourt: "+ Add Court Case",
    suggestCourt: "⚖️ Suggest Court Case",
    suggestTrivia: "📩 Suggest Trivia",
    signInTrivia: "🔒 Sign In for Trivia",
    tagCommunity: "Community Game",
    gWhoTitle: "🎭 Who Am I? Riddles",
    gWhoDesc: "Guess Server 201 players from riddles — and paste new riddles anytime!",
    gWhoBtn: "Play & Paste Riddles →",
    tagReflex: "Live Reflex",
    gRallyTitle: "⚡ Rally Sync Challenge",
    gRallyDesc: "Hit LAUNCH right on the 0.00s gold mark to nail a perfect alliance rally sync!",
    gRallyBtn: "Launch Game →",
    tagCourt: "Courtroom",
    gCourtTitle: "⚖️ Guilty or Not Guilty?",
    gCourtDesc: "Judge funny Server 201 crimes and submit your own courtroom cases.",
    gCourtBtn: "Enter Court →",
    tagPuzzle: "Puzzle",
    gMemTitle: "🃏 Hero Memory Match",
    gMemDesc: "Match all 6 Server 201 pairs in the fewest moves possible.",
    playBtn: "Play →",
    tagQuiz: "Quiz",
    gTriviaTitle: "🧩 Server 201 Trivia",
    gTriviaDesc: "Test your knowledge on HAV, SoA, ROF, NBD, Cage times & Gator Dare.",
    startQuizBtn: "Start Quiz →",
    tagSpeed: "Speed",
    gWhackTitle: "🦆 Duck Hunt",
    gWhackDesc: "20-second pop-up hole challenge — bonk Ducky with the hammer before he ducks back down!",
    leaderboardTitle: "🏆 Server 201 Arcade Leaderboard",
    colGame: "Game",
    colScore: "Score",
    colDate: "Date",
    courtGuilty: "😈 Guilty",
    courtNotGuilty: "😇 Not Guilty",
    courtSkip: "🎲 Skip →",
    launchRally: "🚀 LAUNCH RALLY"
  },
  migrate: {
    kicker: "JOIN SERVER 201",
    title: "Migration & Contact",
    submitTitle: "Submit Application / Note",
    typeLabel: "Type",
    typeStandard: "Standard Migration",
    typeElite: "Elite Migration",
    typeCouncil: "Private Note to Council",
    nameLabel: "In-Game Name *",
    namePh: "Your in-game name",
    gameIdLabel: "In-Game ID No. *",
    serverPowerLabel: "Current Server & Power *",
    serverPowerPh: "e.g. Server 214 · 450M",
    msgLabel: "Preferred Alliance & Message",
    submitBtn: "Submit",
    receiptTitle: "Check Receipt Status",
    checkBtn: "Check"
  },
  quiz: {
    gateKicker: "WELCOME TO CELLBLOCK 201",
    gateTitle: "🏛️ Are you from Server 201?",
    gateDesc: "Before you enter the yard, tell us if you're one of us — then find out which Lands of Jail alliance truly matches your vibe!",
    gateYes: "✅ Yes, I'm from Server 201!",
    gateNo: "🌍 No, I'm from another server",
    skipNow: "Skip for now",
    outKicker: "VISITOR PASS · SERVER 201",
    outTitle: "👋 Welcome, Traveler!",
    outDesc: "You're visiting Cellblock 201 — the home of HAV, SoA, ROF & NBD. Thinking about migrating to 201, or just want to take our alliance personality quiz for fun?",
    takeQuiz: "🏛️ Take the \"Which Alliance Are You?\" Quiz",
    checkMigrate: "✈️ Check Server 201 Migration",
    exploreBtn: "Explore Cellblock 201 →",
    quizKicker: "🏛️ WHICH LANDS OF JAIL ALLIANCE ARE YOU?",
    backBtn: "← Back",
    skipQuiz: "Skip quiz",
    matchKicker: "YOUR SERVER 201 MATCH",
    copyResult: "📋 Copy Result for Chat",
    retakeBtn: "🔁 Retake",
    enterHub: "Enter Cellblock 201 →"
  },
  news: {
    latest: "THE LATEST EDITION", around: "Around the Cellblock", all: "📰 All", read: "📖 Read", note: "Note",
    storyBtn: "➕ Story", kicker: "THE NEWSROOM · SERVER 201",
    sub: "Server news, SvS battle reports, yard gossip, recruitment dispatches, and alliance highlights from HAV, SoA, ROF & NBD.",
    searchPh: "Search stories...", noMatch: "No stories match this filter yet.", backNews: "← News",
    shareBtn: "🔗 Share", reactTitle: "React to this story", dropNote: "✉️ Drop a Note",
    dropSub: "Share your take from the yard — visible to all Server 201 readers.", namePh: "Your in-game name",
    notePh: "Write your note or reply...", postNote: "Post Note ✉️",
    noNotes: "No notes yet — be the first to drop a note!", more201: "MORE FROM 201",
    linkCopied: "🔗 Story link copied!",
    signInSuggestStory: "🔒 Sign In to Suggest Story",
    suggestStory: "📩 Suggest Story"
  },
  common: {
    close: "Close", cancel: "Cancel", save: "Save",
    searchPlaceholder: "Search rules, events, gift codes, Omar videos, alliances, wardens...",
    noMatches: "No matches found.", loading: "Loading...", nothingHere: "Nothing here yet.",
    errorTitle: "Something went wrong", errorDesc: "An unexpected error occurred while rendering this section. Your saved data is safe.",
    tryAgain: "🔄 Try Again", returnHub: "🏠 Return to Hub", reload: "↻ Reload",
    musicOn: "🔊 Music", musicOff: "🔇 Off", show: "Show", hide: "Hide",
    editMode: "✏️ Edit Mode", editModeOn: "✏️ Edit Mode: ON",
    live: "🟢 Live", local: "🟡 Local", langLabel: "Language",
    offlineLangFallback: "⚠️ Offline — showing English until connection returns.",
    translate: "🌐 Translate",
    translating: "⏳ Translating...",
    showOriginal: "🌐 Show Original",
    translateFail: "⚠️ Auto-translate unavailable offline.",
    quickSearchTitle: "🔍 Quick Search Cellblock 201",
    maintTitle: "Cellblock 201 Under Maintenance",
    adminSignIn: "🔐 Admin Sign In",
    updateReady: "✨ New Cellblock 201 update ready!",
    updateNow: "🔄 Update Now"
  },
  footer: {
    news: "News", rulesGuides: "Rules & Guides", events: "Events", omar: "Omar TV", arcade: "Arcade", migrate: "Migrate"
  }
};

const _localeCache = { en: I18N_EN };
const _localeInflight = {};
const _dynTransMap = new Map();
const _dynShowOriginal = {};
let _dynCacheHydrated = false;
let _autoTrTimer = null;
let _langSwitchSeq = 0;

/** Match a single BCP-47 locale tag against supported locales (exact regional match first, then base language), or null. */
function matchSupportedLang(tag) {
  const clean = String(tag || "").trim().toLowerCase().replace(/_/g, "-");
  if (!clean) return null;
  if (Object.prototype.hasOwnProperty.call(SUPPORTED_LANG_MAP, clean)) return clean;
  if (Object.prototype.hasOwnProperty.call(LANG_ALIASES, clean)) {
    const aliased = LANG_ALIASES[clean];
    if (Object.prototype.hasOwnProperty.call(SUPPORTED_LANG_MAP, aliased)) return aliased;
  }
  const primary = clean.split("-")[0];
  const base = Object.prototype.hasOwnProperty.call(LANG_ALIASES, primary) ? LANG_ALIASES[primary] : primary;
  if (Object.prototype.hasOwnProperty.call(SUPPORTED_LANG_MAP, base)) return base;
  return null;
}

/** Normalize a locale tag (e.g. "ar-SA", "zh-CN", "hi-IN", "fil-PH", "fa-IR") to a supported language code or "en". */
function normalizeLang(code) {
  return matchSupportedLang(code) || "en";
}

/** Return true when the given language code uses Right-to-Left (RTL) layout. */
function isRtlLang(code) {
  const meta = SUPPORTED_LANG_MAP[normalizeLang(code)];
  return Boolean(meta && meta.dir === "rtl");
}

/** Auto-detect the best supported language from navigator.languages / navigator.language (exact regional preferred, then base, else "en"). */
function detectBrowserLang() {
  try {
    const list = [];
    if (Array.isArray(navigator.languages) && navigator.languages.length) {
      for (const l of navigator.languages) if (l) list.push(l);
    }
    if (navigator.language && !list.includes(navigator.language)) list.push(navigator.language);
    for (const raw of list) {
      const matched = matchSupportedLang(raw);
      if (matched) return matched;
    }
  } catch (e) {}
  return "en";
}

/** Read the user's saved manual language preference (returns null if the user has never manually selected a language). */
function getSavedManualLang() {
  try {
    const key = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.STORAGE_KEYS && APP_CONFIG.STORAGE_KEYS.LANG) ? APP_CONFIG.STORAGE_KEYS.LANG : "cb201_lang";
    const raw = (typeof safeStorageGet === "function") ? safeStorageGet(key, null) : localStorage.getItem(key);
    if (!raw) return null;
    return matchSupportedLang(raw);
  } catch (e) {
    return null;
  }
}

/** Resolve initial language with strict priority: (1) saved manual preference > (2) auto-detected device language > (3) English fallback. */
function resolveInitialLang() {
  const manual = getSavedManualLang();
  if (manual) return manual;
  return detectBrowserLang() || "en";
}

/** Return metadata ({ code, native, dir }) for the currently active language. */
function getActiveLangMeta() {
  const code = getActiveLang();
  return SUPPORTED_LANG_MAP[code] || SUPPORTED_LANGS[0];
}

/** Return the active normalized language code. */
function getActiveLang() {
  if (typeof state !== "undefined" && state && state.lang) return normalizeLang(state.lang);
  return "en";
}

function _resolveDictKey(dict, key) {
  if (!dict || !key) return undefined;
  if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  if (key.indexOf(".") === -1) return undefined;
  const parts = key.split(".");
  let cur = dict;
  for (let i = 0; i < parts.length; i++) {
    if (cur && typeof cur === "object" && Object.prototype.hasOwnProperty.call(cur, parts[i])) {
      cur = cur[parts[i]];
    } else {
      return undefined;
    }
  }
  return cur;
}

/**
 * Translate a flat or dot-notated key (e.g. "heroTitle", "nav.hub", "news.latest").
 * Automatically falls back to English (I18N_EN), then fallback argument, then key.
 */
function t(key, fallback) {
  const lang = getActiveLang();
  const activeDict = _localeCache[lang] || I18N_EN;
  const val = _resolveDictKey(activeDict, key);
  if (val !== undefined) return val;
  const enVal = _resolveDictKey(I18N_EN, key);
  if (enVal !== undefined) return enVal;
  return fallback !== undefined ? fallback : key;
}

/** Apply document lang and dir ("rtl" for ar/ur/fa, "ltr" otherwise). */
function applyDocumentLang(code) {
  const lang = normalizeLang(code);
  const dir = isRtlLang(lang) ? "rtl" : "ltr";
  try {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.documentElement.classList.toggle("is-rtl", dir === "rtl");
  } catch (e) {}
}

/** Lazy-load and cache a locale JSON file from ./locales/<code>.json with timeout & English fallback. */
async function loadLocale(code) {
  const lang = normalizeLang(code);
  if (_localeCache[lang]) return { ok: true, lang, dict: _localeCache[lang] };
  if (_localeInflight[lang]) return _localeInflight[lang];

  const v = typeof APP_BUILD_ID !== "undefined" ? APP_BUILD_ID : "1";
  const url = "./locales/" + encodeURIComponent(lang) + ".json?v=" + encodeURIComponent(v);

  _localeInflight[lang] = (async () => {
    let controller = null, timer = null;
    try {
      const fetchOpts = {};
      if (typeof AbortController !== "undefined") {
        controller = new AbortController();
        fetchOpts.signal = controller.signal;
        timer = setTimeout(() => { try { controller.abort(); } catch (e) {} }, 8000);
      }
      const res = await fetch(url, fetchOpts);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!data || typeof data !== "object") throw new Error("Invalid locale JSON");
      _localeCache[lang] = data;
      return { ok: true, lang, dict: data };
    } catch (err) {
      return { ok: false, lang, dict: I18N_EN, error: err };
    } finally {
      if (timer) clearTimeout(timer);
      delete _localeInflight[lang];
    }
  })();

  return _localeInflight[lang];
}

/**
 * Switch the active language asynchronously with monotonic race protection,
 * manual preference persistence, RTL handling, and graceful offline fallback.
 */
async function setLanguage(code, opts) {
  const lang = normalizeLang(code);
  const seq = ++_langSwitchSeq;
  const silent = Boolean(opts && opts.silent);
  const isManual = !(opts && opts.manual === false);
  const skipRender = Boolean(opts && opts.skipRender);

  if (isManual && typeof safeStorageSet === "function" && typeof APP_CONFIG !== "undefined" && APP_CONFIG.STORAGE_KEYS && APP_CONFIG.STORAGE_KEYS.LANG) {
    safeStorageSet(APP_CONFIG.STORAGE_KEYS.LANG, lang);
  }
  if (typeof state !== "undefined" && state) {
    if (isManual && typeof mutateSilent === "function") mutateSilent(() => { state.lang = lang; });
    else state.lang = lang;
  }
  if (typeof ui !== "undefined" && ui && opts && opts.closeDrawer) ui.menuOpen = false;

  const result = await loadLocale(lang);
  if (seq !== _langSwitchSeq) return false;

  // Reset per-post Show Original overrides when switching languages so everything auto-translates freshly
  Object.keys(_dynShowOriginal).forEach(k => { delete _dynShowOriginal[k]; });
  applyDocumentLang(result.ok ? lang : "en");
  if (!result.ok && lang !== "en" && !silent && typeof toast === "function") {
    toast(t("common.offlineLangFallback"));
  }
  if (!skipRender && typeof render === "function") render();
  return result.ok;
}

/** Initialize active locale on startup (preloads non-English locale before first paint to avoid language flash). */
async function initI18n() {
  const lang = resolveInitialLang();
  if (typeof state !== "undefined" && state) state.lang = lang;
  applyDocumentLang(lang);
  if (lang !== "en" && !_localeCache[lang]) {
    const result = await loadLocale(lang);
    applyDocumentLang(result.ok ? lang : "en");
    return result.ok;
  }
  if (lang !== "en") scheduleAutoTranslateDom();
  return true;
}

/** Open the full 30-language selector modal (used by Hub Language option on desktop & mobile). */
function openLanguageSelectorModal() {
  if (typeof openModal !== "function") return;
  const active = getActiveLang();
  const title = t("common.langLabel", "Language");
  const activeMeta = getActiveLangMeta();
  openModal(`
    <div class="lang-modal-head">
      <h3 style="margin:0;display:flex;align-items:center;gap:0.45rem;">🌐 ${esc(title)}</h3>
      <span class="chip gold notranslate" style="font-size:0.72rem;">${esc(activeMeta.native)} · ${esc(active.toUpperCase())}</span>
    </div>
    <input type="search" id="lang-modal-filter" class="input" style="margin:0.75rem 0;" placeholder="Search language / native name (e.g. हिन्दी, العربية, Español)..." aria-label="${esc(title)}" oninput="filterLanguageModal(this.value)">
    <div class="lang-modal-grid" id="lang-modal-grid">
      ${SUPPORTED_LANGS.map(l => `
        <button type="button" class="lang-modal-item${l.code === active ? " is-active" : ""}" data-lang-code="${esc(l.code)}" data-lang-search="${esc((l.native + " " + l.code).toLowerCase())}" onclick="selectLanguageFromModal('${escJs(l.code)}')">
          <span class="lang-modal-native notranslate">${esc(l.native)}</span>
          <span class="lang-modal-meta">
            ${l.dir === "rtl" ? `<span class="lang-rtl-tag notranslate">RTL</span>` : ""}
            <span class="lang-code-tag notranslate">${esc(l.code.toUpperCase())}</span>
            ${l.code === active ? `<span class="lang-check" aria-hidden="true">✓</span>` : ""}
          </span>
        </button>`).join("")}
    </div>
  `);
}

function filterLanguageModal(query) {
  const q = String(query || "").trim().toLowerCase();
  const items = document.querySelectorAll("#lang-modal-grid .lang-modal-item");
  items.forEach(btn => {
    const hay = btn.getAttribute("data-lang-search") || "";
    btn.style.display = (!q || hay.includes(q)) ? "" : "none";
  });
}

async function selectLanguageFromModal(code) {
  if (typeof closeModal === "function") closeModal();
  await setLanguage(code, { manual: true });
}

/** Render a compact, accessible Language Selector Dropdown for desktop topbar or mobile drawer. */
function renderLangSelector(isMobile) {
  const active = getActiveLang();
  const cls = isMobile ? "select lang-select lang-select-mob" : "select lang-select desk-only";
  const onChange = isMobile
    ? "setLanguage(this.value,{closeDrawer:true,manual:true})"
    : "setLanguage(this.value,{manual:true})";
  const selectHtml = `<select class="${cls}" aria-label="${esc(t("common.langLabel", "Language"))}" title="${esc(t("common.langLabel", "Language"))}" onchange="${onChange}">${SUPPORTED_LANGS.map(l => `<option value="${l.code}"${l.code === active ? " selected" : ""}>${esc(l.native)} (${l.code.toUpperCase()})</option>`).join("")}</select>`;
  if (isMobile) {
    const ic = typeof mobIconSvg === "function" ? mobIconSvg("globe", false, "mob-ic-svg") : "";
    return `<div class="mob-lang-wrap"><span class="mob-lang-ic" aria-hidden="true">${ic}</span>${selectHtml}</div>`;
  }
  return selectHtml;
}

// ---------------------------------------------------------------------------
// AUTOMATIC DYNAMIC CONTENT TRANSLATION (DISPLAY-ONLY · SESSION CACHED)
// Auto-translates Newsroom articles, Board posts, announcements, riddles, polls,
// events & gallery text when lang !== "en" without ever mutating D1/localStorage.
// ---------------------------------------------------------------------------
const _TR_STORAGE_KEY = "cb201_tr_cache_v1";
const _TR_CACHE_LIMIT = 400;
const _TR_BATCH_SEP = "\n§§§\n";
const _TR_PROTECT_RE = /(https?:\/\/\S+|@[A-Za-z0-9_.-]+|#[a-z0-9-]+|\b(?:Cellblock 201|Lands of Jail|Server 201|Omar TV|Chronicles|Gator Dare|Turmoil Surge|Crystal Clash|Sandsea|Ducky|Tension|HAV|SoA|ROF|NBD|BOD|SvS|NAP|T11|R5|R4|VIP|ST|UTC-02:00|CSV|Excel|YouTube|Discord)\b|\b(?=[A-Z0-9-]{5,}\b)(?=.*\d)[A-Z0-9-]+\b)/g;

function _toTranslateTarget(code) {
  const lang = normalizeLang(code);
  return lang === "zh" ? "zh-CN" : lang;
}

/** Fast 32-bit FNV-1a hash for compact sessionStorage cache keys. */
function _hashTrText(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function _makeTrKey(lang, text) {
  return lang + ":" + text.length + ":" + _hashTrText(text);
}

function _hydrateTrCache() {
  if (_dynCacheHydrated) return;
  _dynCacheHydrated = true;
  try {
    if (typeof sessionStorage === "undefined") return;
    const raw = sessionStorage.getItem(_TR_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      Object.keys(parsed).forEach(k => {
        if (typeof parsed[k] === "string") _dynTransMap.set(k, parsed[k]);
      });
    }
  } catch (e) {}
}

function _persistTrCache() {
  try {
    if (typeof sessionStorage === "undefined") return;
    while (_dynTransMap.size > _TR_CACHE_LIMIT) {
      const firstKey = _dynTransMap.keys().next().value;
      _dynTransMap.delete(firstKey);
    }
    const obj = {};
    _dynTransMap.forEach((v, k) => { obj[k] = v; });
    sessionStorage.setItem(_TR_STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {}
}

function _getCachedTr(lang, text) {
  _hydrateTrCache();
  return _dynTransMap.get(_makeTrKey(lang, text)) || null;
}

function _setCachedTr(lang, text, translated) {
  _hydrateTrCache();
  const key = _makeTrKey(lang, text);
  _dynTransMap.set(key, translated);
  _persistTrCache();
}

/** Protect brand names, alliance tags, gift codes, handles & URLs from mangling. */
function _maskProtectedTerms(text) {
  const tokens = [];
  const masked = String(text || "").replace(_TR_PROTECT_RE, match => {
    const idx = tokens.length;
    tokens.push(match);
    return "[[" + idx + "]]";
  });
  return { masked, tokens };
}

function _unmaskProtectedTerms(text, tokens) {
  if (!tokens || !tokens.length) return text;
  return String(text || "").replace(/\[\[\s*(\d+)\s*\]\]/g, (m, i) => {
    const idx = Number(i);
    return idx >= 0 && idx < tokens.length ? tokens[idx] : m;
  });
}

async function _fetchTranslateChunk(text, targetLang) {
  const tl = _toTranslateTarget(targetLang);
  const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" + encodeURIComponent(tl) + "&dt=t&q=" + encodeURIComponent(text);
  let controller = null, timer = null;
  try {
    const opts = {};
    if (typeof AbortController !== "undefined") {
      controller = new AbortController();
      opts.signal = controller.signal;
      timer = setTimeout(() => { try { controller.abort(); } catch (e) {} }, 8000);
    }
    const res = await fetch(url, opts);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) throw new Error("Unexpected response");
    return data[0].map(seg => (Array.isArray(seg) && seg[0]) ? seg[0] : "").join("");
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Translate arbitrary dynamic text into targetLang with session cache, brand protection & chunking. */
async function translateDynamicText(text, targetLang) {
  const raw = String(text || "");
  const lang = normalizeLang(targetLang || getActiveLang());
  if (!raw.trim() || lang === "en") return raw;
  const cached = _getCachedTr(lang, raw);
  if (cached) return cached;

  const paras = raw.split(/\n\s*\n/);
  const chunks = [];
  let cur = "";
  for (const p of paras) {
    if (cur && (cur.length + p.length + 2) > 1100) {
      chunks.push(cur);
      cur = p;
    } else {
      cur = cur ? (cur + "\n\n" + p) : p;
    }
  }
  if (cur) chunks.push(cur);

  const out = [];
  for (const ch of chunks) {
    const { masked, tokens } = _maskProtectedTerms(ch);
    const tr = await _fetchTranslateChunk(masked, lang);
    out.push(_unmaskProtectedTerms(tr, tokens));
  }
  const joined = out.join("\n\n");
  _setCachedTr(lang, raw, joined);
  return joined;
}

/** Translate a batch of short strings in 1 request, falling back per-item if delimiter count mismatches. */
async function _translateBatch(items, lang) {
  if (!items.length) return {};
  const results = {};
  if (items.length === 1) {
    results[items[0]] = await translateDynamicText(items[0], lang);
    return results;
  }
  const maskedList = items.map(str => _maskProtectedTerms(str));
  const joined = maskedList.map(m => m.masked).join(_TR_BATCH_SEP);
  const translatedJoined = await _fetchTranslateChunk(joined, lang);
  const parts = translatedJoined.split(/\s*§{2,4}\s*/);
  if (parts.length === items.length) {
    for (let i = 0; i < items.length; i++) {
      const unmasked = _unmaskProtectedTerms(parts[i].trim(), maskedList[i].tokens);
      _setCachedTr(lang, items[i], unmasked);
      results[items[i]] = unmasked;
    }
    return results;
  }
  // Safe fallback if API altered separator count
  for (const item of items) {
    results[item] = await translateDynamicText(item, lang);
  }
  return results;
}

/** Return cached dynamic translation when lang !== "en" and Show Original is not active, else null. */
function getDynamicTranslated(key, rawText) {
  const lang = getActiveLang();
  const raw = String(rawText || "");
  if (lang === "en" || !raw.trim()) return null;
  if (key && _dynShowOriginal[key]) return null;
  return _getCachedTr(lang, raw);
}

/** Generate data attributes for automatic in-place translation of dynamic text nodes. */
function trAttr(rawText, groupKey, preserveBr) {
  const raw = String(rawText || "");
  if (!raw.trim() || getActiveLang() === "en") return "";
  return `data-auto-tr="1" data-tr-src="${esc(raw)}"${groupKey ? ` data-tr-group="${esc(groupKey)}"` : ""}${preserveBr ? ` data-tr-br="1"` : ""}`;
}

function _applyTranslatedToEl(el, text) {
  if (!el) return;
  if (el.getAttribute("data-tr-br") === "1") {
    el.innerHTML = esc(text).replace(/\n/g, "<br>");
  } else {
    el.textContent = text;
  }
}

/**
 * Automatically translate all visible [data-auto-tr="1"] elements into the active language.
 * Batched, throttled, race-safe (_langSwitchSeq), and completely silent on offline/errors.
 */
function scheduleAutoTranslateDom() {
  clearTimeout(_autoTrTimer);
  const lang = getActiveLang();
  if (lang === "en") return;
  const seq = _langSwitchSeq;
  _autoTrTimer = setTimeout(() => { _runAutoTranslateDom(lang, seq); }, 40);
}

async function _runAutoTranslateDom(lang, seq) {
  if (typeof document === "undefined") return;
  if (seq !== _langSwitchSeq || getActiveLang() !== lang || lang === "en") return;

  const nodes = Array.from(document.querySelectorAll('[data-auto-tr="1"]'));
  if (!nodes.length) return;

  const bySrc = new Map();
  for (const el of nodes) {
    if (el.closest('.notranslate, [translate="no"], code, pre, input, textarea, select')) continue;
    const group = el.getAttribute("data-tr-group") || "";
    if (group && _dynShowOriginal[group]) continue;
    const src = el.getAttribute("data-tr-src") || "";
    if (!src.trim()) continue;
    const cached = _getCachedTr(lang, src);
    if (cached) {
      if (el.getAttribute("data-tr-applied") !== lang) {
        _applyTranslatedToEl(el, cached);
        el.setAttribute("data-tr-applied", lang);
      }
      continue;
    }
    if (!bySrc.has(src)) bySrc.set(src, []);
    bySrc.get(src).push(el);
  }

  const pending = Array.from(bySrc.keys());
  if (!pending.length) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;

  // Pack unique uncached strings into lightweight batches (<= 1000 chars, <= 10 items)
  const batches = [];
  let curBatch = [], curLen = 0;
  for (const txt of pending) {
    if (txt.length > 900) {
      if (curBatch.length) { batches.push(curBatch); curBatch = []; curLen = 0; }
      batches.push([txt]);
      continue;
    }
    if (curBatch.length >= 10 || (curLen + txt.length + 8) > 1000) {
      batches.push(curBatch);
      curBatch = [txt];
      curLen = txt.length;
    } else {
      curBatch.push(txt);
      curLen += txt.length + 8;
    }
  }
  if (curBatch.length) batches.push(curBatch);

  for (let b = 0; b < batches.length; b++) {
    if (seq !== _langSwitchSeq || getActiveLang() !== lang) return;
    try {
      const map = await _translateBatch(batches[b], lang);
      if (seq !== _langSwitchSeq || getActiveLang() !== lang) return;
      Object.keys(map).forEach(src => {
        const translated = map[src];
        if (!translated) return;
        const els = bySrc.get(src) || [];
        els.forEach(el => {
          if (!el.isConnected) return;
          const group = el.getAttribute("data-tr-group") || "";
          if (group && _dynShowOriginal[group]) return;
          _applyTranslatedToEl(el, translated);
          el.setAttribute("data-tr-applied", lang);
        });
      });
    } catch (e) {
      // Silent offline/network fallback — keep original text cleanly without error popups
      return;
    }
    if (b + 1 < batches.length) {
      await new Promise(r => setTimeout(r, 120));
    }
  }
}

/** Toggle between automatic translation and original text for a specific post/article/banner. */
function toggleDynamicItem(kind, id) {
  const lang = getActiveLang();
  if (lang === "en") return;
  const key = kind + ":" + id;
  if (_dynShowOriginal[key]) {
    delete _dynShowOriginal[key];
  } else {
    _dynShowOriginal[key] = true;
  }
  if (typeof render === "function") render();
}

/** Render a subtle "🌐 Show Original" / "🌐 Translate" toggle when active language is not English. */
function renderDynamicTranslateBtn(kind, id, extraStyle) {
  if (getActiveLang() === "en") return "";
  const key = kind + ":" + id;
  const showingOrig = Boolean(_dynShowOriginal[key]);
  const label = showingOrig ? t("common.translate", "🌐 Translate") : t("common.showOriginal", "🌐 Show Original");
  const st = extraStyle || "padding:0.12rem 0.45rem;font-size:0.68rem;opacity:0.82;";
  return `<button type="button" class="btn notranslate" style="${st}" onclick="toggleDynamicItem('${escJs(kind)}','${escJs(String(id))}')">${esc(label)}</button>`;
}
