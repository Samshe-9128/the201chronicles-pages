// ---------------------------------------------------------------------------
// CELLBLOCK 201 · CENTRALIZED FRONTEND CONFIGURATION & CONSTANTS
// Loaded first (before utils.js and data.js) — pure static constants only.
// ---------------------------------------------------------------------------
/** Immutable runtime configuration shared across all frontend modules. */
const APP_CONFIG = Object.freeze({
  BUILD_ID: "2026.12.25.27",
  LAUNCH_LOCK: Object.freeze({
    ENABLED: true,
    UNLOCK_UTC_ISO: "2026-12-25T02:00:00Z", // 25 Dec 2026 · 00:00:00 ST (UTC-02:00)
    LABEL_ST: "25 Dec · 00:00 ST"
  }),
  STORAGE_KEYS: Object.freeze({
    STORE: "cellblock201_hub_v2",
    AUTH_TOKEN: "cb201_token",
    ONBOARD: "cellblock201_onboard_v1",
    LANG: "cb201_lang"
  }),
  OMAR: Object.freeze({
    CHANNEL_URL: "https://youtube.com/@omartaw1?si=uJbj2Sh0Fo8KgAUE",
    CHANNEL_ID: "UCg3AuCJmlA726dg39AGkgeQ"
  }),
  SERVER_TZ_OFFSET_HOURS: 2, // Server Time = UTC-02:00
  SERVER_TZ_OFFSET_MS: 2 * 3600 * 1000,
  AUTO_REFRESH_MS: 30000
});

// Backwards-compatible global aliases used across feature modules
const APP_BUILD_ID = APP_CONFIG.BUILD_ID;
const STORE_KEY = APP_CONFIG.STORAGE_KEYS.STORE;
const AUTH_TOKEN_KEY = APP_CONFIG.STORAGE_KEYS.AUTH_TOKEN;
const ONBOARD_KEY = APP_CONFIG.STORAGE_KEYS.ONBOARD;
const LOCKED_OMAR_CHANNEL_URL = APP_CONFIG.OMAR.CHANNEL_URL;
const LOCKED_OMAR_CHANNEL_ID = APP_CONFIG.OMAR.CHANNEL_ID;

// Trusted Cloudflare server-time clock anchored to monotonic performance.now()
// Prevents local device clock/date tampering from bypassing Launch Lock or Christmas Day.
let _cb201ServerBaseMs = 0;
let _cb201PerfBaseMs = 0;
let _cb201ServerTimeSynced = false;

function cb201SyncServerTime(serverNowMs) {
  const ms = Number(serverNowMs);
  if (!Number.isFinite(ms) || ms < 1700000000000) return false;
  _cb201ServerBaseMs = ms;
  _cb201PerfBaseMs = (typeof performance !== "undefined" && typeof performance.now === "function") ? performance.now() : 0;
  _cb201ServerTimeSynced = true;
  if (typeof window !== "undefined") {
    window.__CB201_SERVER_TIME_SYNCED = true;
    if (typeof window.cb201OnServerTimeSynced === "function") {
      try { window.cb201OnServerTimeSynced(ms); } catch (e) {}
    }
  }
  return true;
}

function cb201Now() {
  if (_cb201ServerTimeSynced) {
    const elapsed = (typeof performance !== "undefined" && typeof performance.now === "function")
      ? Math.max(0, performance.now() - _cb201PerfBaseMs)
      : 0;
    return Math.floor(_cb201ServerBaseMs + elapsed);
  }
  return Date.now();
}

function cb201IsServerTimeSynced() {
  return _cb201ServerTimeSynced;
}

if (typeof window !== "undefined") {
  try {
    Object.defineProperty(window, "cb201Now", { value: cb201Now, writable: false, configurable: false });
    Object.defineProperty(window, "cb201IsServerTimeSynced", { value: cb201IsServerTimeSynced, writable: false, configurable: false });
    Object.defineProperty(window, "cb201SyncServerTime", { value: cb201SyncServerTime, writable: false, configurable: false });
  } catch (e) {
    window.cb201SyncServerTime = cb201SyncServerTime;
    window.cb201Now = cb201Now;
    window.cb201IsServerTimeSynced = cb201IsServerTimeSynced;
  }
}

const NEWS_CATS = ["All", "Server News", "Battle Report", "Gossip", "Recruitment", "Prison Life", "Art & Entertainment"];
const NEWS_EMOJIS = ["❤️", "😂", "🔥", "👏", "😈", "💀", "🫡"];

const ROLE_META = {
  owner:     { rank: 100, label: "👑 Owner",      desc: "Full Add / Edit / Delete control over the entire hub, site branding, accounts & backups." },
  admin:     { rank: 50,  label: "🛡️ Admin",      desc: "Day-to-day Inbox approvals and Add / Edit content management." },
  coadmin:   { rank: 50,  label: "🛡️ Admin",      desc: "Day-to-day Inbox approvals and Add / Edit content management." },
  moderator: { rank: 50,  label: "🛡️ Admin",      desc: "Day-to-day Inbox approvals and Add / Edit content management." },
  member:    { rank: 10,  label: "🔐 Member",     desc: "Views VIP Roster and submits content for approval." },
  guest:     { rank: 0,   label: "👤 Guest",      desc: "Public read-only browsing & games." }
};

const BACKUP_SITE_KEYS = [
  "siteConfig", "announcement", "giftCodes", "events", "polls", "newsArticles", "newsMeta",
  "allianceEdits", "customAlliances", "wardenEdits", "customWardens", "hiddenWardens", "galleryExtra", "r4Gallery", "memberGallery", "accountRanks", "accountWardens", "accountProfiles",
  "liveText", "liveImages", "riddles", "triviaQuestions", "courtCases", "omarVideos", "roster", "boardPosts", "gameEmojis"
];

/** Troop FC tier options for Tension's VIP Roster & Player Dossier Form. */
const ROSTER_FC_LEVELS = ["Below FC 8", "FC 8", "FC 9", "FC 10"];

/** Official Lands of Jail SSR Heroes (4★+ selectable in Tension's VIP Roster Form), grouped by class. */
const ROSTER_SSR_HEROES = [
  {
    group: "Shieldbearer",
    icon: "🛡️",
    color: "#8ab4f8",
    heroes: [
      { name: "Phoenix", season: "S1" },
      { name: "Tyronn", season: "S1" },
      { name: "Caesar", season: "S2" },
      { name: "Xuanming", season: "S3" },
      { name: "Zoltan", season: "S4" },
      { name: "Marcus", season: "S5" },
      { name: "Otto", season: "S6" },
      { name: "Fran & Pike", season: "S7" },
      { name: "Kane", season: "S8" }
    ]
  },
  {
    group: "Bomber",
    icon: "💣",
    color: "#f59e0b",
    heroes: [
      { name: "Tormund", season: "S1" },
      { name: "Vivian", season: "S1" },
      { name: "Alph", season: "S2" },
      { name: "Lanchester", season: "S2" },
      { name: "Whisper", season: "S3" },
      { name: "Koschevoi", season: "S4" },
      { name: "Ryuichi Ito", season: "S4" },
      { name: "Lee", season: "S5" },
      { name: "Worrell", season: "S6" },
      { name: "Wukong", season: "S6" },
      { name: "Boogie", season: "S7" },
      { name: "Albert", season: "S8" },
      { name: "Tanya", season: "S8" }
    ]
  },
  {
    group: "Shooter",
    icon: "🎯",
    color: "#34d399",
    heroes: [
      { name: "Devilian", season: "S1" },
      { name: "Inata", season: "S1" },
      { name: "Mia", season: "S1" },
      { name: "Mireya", season: "S2" },
      { name: "Sawyer", season: "S3" },
      { name: "Veronica", season: "S3" },
      { name: "Drake", season: "S4" },
      { name: "Ada", season: "S5" },
      { name: "Edwin", season: "S5" },
      { name: "Kate", season: "S6" },
      { name: "Rin", season: "S7" },
      { name: "Rex", season: "S7" },
      { name: "Nolan", season: "S8" }
    ]
  },
  {
    group: "KOF XV Collab",
    icon: "🥊",
    color: "#e87a8c",
    heroes: [
      { name: "Omega Rugal", season: "KOF" },
      { name: "Mai Shiranui", season: "KOF" },
      { name: "Terry Bogard", season: "KOF" }
    ]
  }
];
