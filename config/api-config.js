// Cellblock 201 · Shared Cloudflare Pages Function API Configuration
// Kept outside functions/ so Wrangler does not expose this module as a public HTTP route.

export const APP_BUILD_ID = "2026.12.25.27";
export const LOCKED_OMAR_CHANNEL_ID = "UCg3AuCJmlA726dg39AGkgeQ"; // Permanently locked to https://youtube.com/@omartaw1
export const LOCKED_OMAR_CHANNEL_URL = "https://youtube.com/@omartaw1?si=uJbj2Sh0Fo8KgAUE";
export const AUDIT_LOG_LIMIT = 5000;
export const SNAPSHOT_LIMIT = 8;
export const PENDING_QUEUE_LIMIT = 120;
export const MEMBER_SUB_HISTORY_LIMIT = 200;
export const MAX_KV_PAYLOAD_BYTES = 512 * 1024; // 512 KB
export const MAX_SNAPSHOT_BYTES = 2 * 1024 * 1024; // 2 MB

// Server-authoritative seed defaults for fresh D1 databases (never accept client-supplied seed payloads).
export const DEFAULT_POLLS = [
  { id: "poll-1", q: "Which SvS Prep day should Server 201 push hardest?", opts: ["Hero Development", "Chief Gear & Charms", "Troop Training", "All Days Equally"], votes: [14, 19, 11, 22] },
  { id: "poll-2", q: "Favorite Server 201 weekly event?", opts: ["Cage Rally", "Turmoil Surge", "Crystal Clash", "SandSea War"], votes: [18, 12, 16, 9] }
];
export const DEFAULT_COURT_CASES = [
  { id: "c-1", title: "Joining a rally 1 second before march with T1 troops", guilty: 14, innocent: 2 },
  { id: "c-2", title: "Forgetting to shield before SvS and blaming Wi-Fi", guilty: 19, innocent: 5 },
  { id: "c-3", title: "Putting pineapple on pizza in Server 201 World Chat", guilty: 8, innocent: 11 },
  { id: "c-4", title: "Claiming 'I'm F2P' while flexing a maxed seasonal skin", guilty: 17, innocent: 4 },
  { id: "c-5", title: "Sending gatherers to a Level 6 tile 30 seconds before Kill Event", guilty: 22, innocent: 1 },
  { id: "c-6", title: "Falling asleep 5 minutes before HAV/SoA Cage 1 rally call", guilty: 15, innocent: 6 }
];
export const DEFAULT_LEADERBOARD = [
  { name: "Sam", alliance: "ROF", game: "Hero Memory Match", score: "12 moves", date: "18 Dec 2026" },
  { name: "Bloomin", alliance: "HAV", game: "Duck Hunt", score: "24 pts", date: "18 Dec 2026" }
];
export const DEFAULT_DUCK_EATEN = 0;
export const DEFAULT_BOD_WHIPS = 0;

// Clean 2-tier KV write permissions:
//   "__admin__"      → Owner & Admin (Add / Edit only; deletions enforced Owner-only in routes/admin.js)
//   "__owner_only__" → Owner ONLY (403 Forbidden for Admin)
// Note: auditLog & snapshots are intentionally excluded so they cannot be overwritten via KV PUT.
export const KEY_PERMS = {
  // Day-to-day content (Owner + Admin Add/Edit; Delete is Owner-only)
  newsArticles: "__admin__",
  newsMeta: "__admin__",
  events: "__admin__",
  giftCodes: "__admin__",
  polls: "__admin__",
  riddles: "__admin__",
  omarVideos: "__admin__",
  boardPosts: "__admin__",
  galleryExtra: "__admin__",
  memberGallery: "__admin__",
  triviaQuestions: "__admin__",
  courtCases: "__admin__",
  roster: "__admin__",
  // Owner-only site branding, alliances, wardens, visuals, maintenance & resets
  r4Gallery: "__owner_only__",
  accountRanks: "__owner_only__",
  accountWardens: "__owner_only__",
  accountProfiles: "__owner_only__",
  siteConfig: "__owner_only__",
  announcement: "__owner_only__",
  allianceEdits: "__owner_only__",
  customAlliances: "__owner_only__",
  wardenEdits: "__owner_only__",
  customWardens: "__owner_only__",
  hiddenWardens: "__owner_only__",
  liveText: "__owner_only__",
  liveImages: "__owner_only__",
  gameEmojis: "__owner_only__",
  leaderboard: "__owner_only__",
  duckEaten: "__owner_only__",
  bodWhips: "__owner_only__",
  trashBin: "__owner_only__",
  maintenance: "__owner_only__"
};

// Simplified 2-tier staff ranks (legacy coadmin/moderator D1 rows map to admin rank 50)
export const ROLE_RANKS = {
  owner: 100,
  admin: 50,
  coadmin: 50,
  moderator: 50,
  member: 10,
  guest: 0
};

export const ALL_PERMS = {
  siteEditor: true,
  manageAdmins: true,
  vipRoster: true,
  migrations: true,
  riddles: true,
  games: true,
  omar: true,
  board: true,
  gallery: true,
  canDelete: true
};

export const SUBMISSION_KIND_TO_PERM = {
  riddle: "__admin__",
  court: "__admin__",
  trivia: "__admin__",
  board: "__admin__",
  video: "__admin__",
  roster: "__admin__",
  gallery: "__admin__",
  giftcode: "__admin__",
  event: "__admin__",
  news: "__admin__",
  poll: "__admin__"
};

export const SUBMISSION_KIND_TO_KV_KEY = {
  riddle: "riddles",
  court: "courtCases",
  trivia: "triviaQuestions",
  board: "boardPosts",
  video: "omarVideos",
  roster: "roster",
  gallery: "galleryExtra",
  giftcode: "giftCodes",
  event: "events",
  news: "newsArticles",
  poll: "polls"
};
