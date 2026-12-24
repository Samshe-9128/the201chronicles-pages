// Cellblock 201 — KV Schema Validation & Member Submission Sanitizers
import {
  LOCKED_OMAR_CHANNEL_URL,
  MAX_KV_PAYLOAD_BYTES
} from "../config/api-config.js";
import {
  ARRAY_CONTENT_KEYS,
  OBJECT_CONTENT_KEYS,
  NUMBER_CONTENT_KEYS,
  sanitizeImageSrc,
  safeHexColor
} from "./db.js";

function sanitizeOptionalImg(raw, fieldLabel) {
  const s = String(raw || "").trim();
  if (!s) return { ok: true, value: "" };
  const clean = sanitizeImageSrc(s);
  if (!clean) return { ok: false, error: `Invalid or unsafe image URL in ${fieldLabel}. Only PNG, JPG, WebP, GIF, or /api/media/ URLs are allowed.` };
  return { ok: true, value: clean };
}

export function extractItemKey(item) {
  if (!item || typeof item !== "object") return null;
  if (typeof item.id === "string" && item.id) return "id:" + item.id;
  if (typeof item.code === "string" && item.code) return "code:" + item.code;
  if (typeof item.username === "string" && item.username) return "user:" + item.username.toLowerCase();
  return null;
}

export function hasArrayDeletions(existingArr, incomingArr) {
  if (!Array.isArray(existingArr) || existingArr.length === 0) return false;
  if (!Array.isArray(incomingArr) || incomingArr.length < existingArr.length) return true;
  const incomingKeys = new Set();
  for (const it of incomingArr) {
    const k = extractItemKey(it);
    if (k) incomingKeys.add(k);
  }
  if (incomingKeys.size === 0) return false;
  for (const prev of existingArr) {
    const k = extractItemKey(prev);
    if (k && !incomingKeys.has(k)) return true;
  }
  return false;
}

export function validateAndNormalizeKvValue(key, rawVal) {
  let val = rawVal;
  if (ARRAY_CONTENT_KEYS.has(key) && !Array.isArray(val)) {
    return { error: `Invalid value for ${key}: expected array`, status: 400 };
  }
  if (OBJECT_CONTENT_KEYS.has(key) && (!val || typeof val !== "object" || Array.isArray(val))) {
    return { error: `Invalid value for ${key}: expected object`, status: 400 };
  }
  if (NUMBER_CONTENT_KEYS.has(key)) {
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) {
      return { error: `Invalid value for ${key}: expected non-negative number`, status: 400 };
    }
    val = Math.floor(num);
  }
  if (key === "siteConfig") {
    val = Object.assign({}, val, { omarChannel: LOCKED_OMAR_CHANNEL_URL });
  }
  if (key === "giftCodes") {
    const cleaned = [];
    for (const item of val) {
      if (!item || typeof item !== "object") return { error: "Invalid gift code entry", status: 400 };
      const code = typeof item.code === "string" ? item.code.trim() : "";
      if (!/^[A-Za-z0-9_-]{3,24}$/.test(code)) {
        return { error: "Invalid gift code: letters, numbers, - and _ only (3-24 chars).", status: 400 };
      }
      const rawReward = typeof item.reward === "string" ? item.reward.trim() : "";
      if (/https?:\/\/|www\.|<[^>]*>|javascript:/i.test(rawReward)) {
        return { error: "Gift code reward cannot contain HTML, scripts, or URLs.", status: 400 };
      }
      cleaned.push({ code, reward: rawReward.replace(/[<>&"'`;{}]/g, "").slice(0, 60), active: item.active !== false, addedAt: String(item.addedAt || item.createdAt || "").slice(0, 32) || undefined });
    }
    val = cleaned;
  }
  if (key === "galleryExtra" || key === "newsArticles" || key === "r4Gallery" || key === "memberGallery") {
    const cleaned = [];
    for (const item of val) {
      if (!item || typeof item !== "object") return { error: `Invalid entry in ${key}`, status: 400 };
      const imgCheck = sanitizeOptionalImg(item.img, key);
      if (!imgCheck.ok) return { error: imgCheck.error, status: 400 };
      if (key === "r4Gallery") {
        const alliance = String(item.alliance || "SoA").trim().toUpperCase() === "HAV" ? "HAV" : "SoA";
        const groupName = String(item.groupName || "").trim().slice(0, 80);
        const caption = String(item.caption || "").trim().slice(0, 320);
        if (!groupName || !imgCheck.value) return { error: "R4 group name and picture are required.", status: 400 };
        cleaned.push({
          id: String(item.id || ("r4-" + Date.now())).slice(0, 60),
          alliance,
          groupName,
          caption,
          img: imgCheck.value,
          updatedAt: String(item.updatedAt || new Date().toISOString().slice(0, 10)).slice(0, 32)
        });
      } else if (key === "memberGallery") {
        const rawAl = String(item.alliance || "HAV").trim().slice(0, 12);
        const alliance = rawAl.toUpperCase() === "SOA" ? "SoA" : (rawAl || "HAV");
        const name = String(item.name || "").trim().slice(0, 60);
        const description = String(item.description || "").trim().slice(0, 320);
        if (!name || !imgCheck.value) return { error: "Member name and picture are required.", status: 400 };
        const rawLikes = Array.isArray(item.likes) ? item.likes : [];
        const likes = [...new Set(rawLikes.map(u => String(u || "").trim().toLowerCase().slice(0, 48)).filter(Boolean))].slice(0, 500);
        const rawComments = Array.isArray(item.comments) ? item.comments : [];
        const comments = rawComments
          .filter(c => c && typeof c === "object" && String(c.text || "").trim())
          .slice(-50)
          .map(c => ({
            id: String(c.id || ("c-" + Date.now())).slice(0, 48),
            username: String(c.username || "").trim().toLowerCase().slice(0, 48),
            author: String(c.author || c.username || "Member").replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "").trim().slice(0, 60),
            alliance: String(c.alliance || "").trim().slice(0, 12),
            text: String(c.text || "").trim().slice(0, 240),
            createdAt: String(c.createdAt || new Date().toISOString().slice(0, 10)).slice(0, 32),
            at: String(c.at || "").slice(0, 32) || undefined
          }));
        const rawLikeMeta = (item.likeMeta && typeof item.likeMeta === "object" && !Array.isArray(item.likeMeta)) ? item.likeMeta : {};
        const likeMeta = {};
        for (const u of likes) {
          const meta = rawLikeMeta[u];
          if (meta && typeof meta === "object") {
            likeMeta[u] = {
              at: String(meta.at || "").slice(0, 32),
              name: String(meta.name || "").replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "").trim().slice(0, 60),
              alliance: String(meta.alliance || "").trim().slice(0, 12)
            };
          }
        }
        cleaned.push({
          id: String(item.id || ("mg-" + Date.now())).slice(0, 60),
          ownerUsername: String(item.ownerUsername || "").trim().toLowerCase().slice(0, 48),
          name,
          alliance,
          description,
          img: imgCheck.value,
          isCover: Boolean(item.isCover),
          likes,
          likeMeta,
          comments,
          createdAt: String(item.createdAt || new Date().toISOString().slice(0, 10)).slice(0, 32),
          updatedAt: String(item.updatedAt || new Date().toISOString().slice(0, 10)).slice(0, 32)
        });
      } else {
        cleaned.push(Object.assign({}, item, { img: imgCheck.value }));
      }
    }
    val = cleaned;
  }
  if (key === "customWardens" || key === "customAlliances") {
    const cleaned = [];
    for (const item of val) {
      if (!item || typeof item !== "object") return { error: `Invalid entry in ${key}`, status: 400 };
      const imgCheck = sanitizeOptionalImg(item.img, key);
      if (!imgCheck.ok) return { error: imgCheck.error, status: 400 };
      const next = Object.assign({}, item, { img: imgCheck.value });
      if (Object.prototype.hasOwnProperty.call(item, "color")) {
        next.color = safeHexColor(item.color, "#f5c451");
      }
      cleaned.push(next);
    }
    val = cleaned;
  }
  if (key === "liveImages") {
    const cleaned = {};
    for (const [k, v] of Object.entries(val)) {
      if (typeof v !== "string") continue;
      const imgCheck = sanitizeOptionalImg(v, `liveImages.${k}`);
      if (!imgCheck.ok) return { error: imgCheck.error, status: 400 };
      if (imgCheck.value) cleaned[k] = imgCheck.value;
    }
    val = cleaned;
  }
  if (key === "allianceEdits" || key === "wardenEdits") {
    const cleaned = {};
    for (const [k, entry] of Object.entries(val)) {
      if (!entry || typeof entry !== "object") continue;
      const next = Object.assign({}, entry);
      if (Object.prototype.hasOwnProperty.call(next, "img")) {
        const imgCheck = sanitizeOptionalImg(next.img, `${key}.${k}`);
        if (!imgCheck.ok) return { error: imgCheck.error, status: 400 };
        next.img = imgCheck.value;
      }
      if (Object.prototype.hasOwnProperty.call(next, "color")) {
        next.color = safeHexColor(next.color, "#f5c451");
      }
      cleaned[k] = next;
    }
    val = cleaned;
  }
  if (key === "gameEmojis") {
    const next = Object.assign({}, val);
    const checkToken = (tok, field) => {
      const s = String(tok || "").trim();
      if (!s) return { ok: true, value: "" };
      if (/^(https?:|data:|javascript:|vbscript:|\/|\.\/)/i.test(s) || s.includes("://")) {
        return sanitizeOptionalImg(s, field);
      }
      return { ok: true, value: s.slice(0, 16) };
    };
    if (Object.prototype.hasOwnProperty.call(next, "whack")) {
      const w = checkToken(next.whack, "gameEmojis.whack");
      if (!w.ok) return { error: w.error, status: 400 };
      next.whack = w.value;
    }
    if (Array.isArray(next.memory)) {
      const mem = [];
      for (const item of next.memory.slice(0, 12)) {
        const m = checkToken(item, "gameEmojis.memory");
        if (!m.ok) return { error: m.error, status: 400 };
        mem.push(m.value);
      }
      next.memory = mem;
    }
    val = next;
  }
  if (key === "accountRanks") {
    const cleanRanks = {};
    for (const [k, v] of Object.entries(val || {})) {
      const uname = String(k || "").trim().toLowerCase().slice(0, 48);
      const rk = String(v || "").trim().toUpperCase();
      if (uname && (rk === "R4" || rk === "R5")) cleanRanks[uname] = rk;
    }
    val = cleanRanks;
  }
  if (key === "accountWardens") {
    const cleanWardens = {};
    const usedWardens = new Set();
    for (const [k, v] of Object.entries(val || {})) {
      const uname = String(k || "").trim().toLowerCase().slice(0, 48);
      const wid = String(v || "").trim().slice(0, 60);
      if (uname && wid && /^[A-Za-z0-9_-]+$/.test(wid) && !usedWardens.has(wid.toLowerCase())) {
        cleanWardens[uname] = wid;
        usedWardens.add(wid.toLowerCase());
      }
    }
    val = cleanWardens;
  }
  if (key === "omarVideos") {
    const cleaned = [];
    for (const item of val) {
      if (!item || typeof item !== "object") return { error: "Invalid entry in omarVideos", status: 400 };
      const yt = String(item.youtubeId || "").trim();
      if (yt && !/^[A-Za-z0-9_-]{6,20}$/.test(yt)) {
        return { error: "Invalid YouTube video ID in omarVideos.", status: 400 };
      }
      cleaned.push(Object.assign({}, item, { youtubeId: yt }));
    }
    val = cleaned;
  }
  const serialized = JSON.stringify(val);
  if (new TextEncoder().encode(serialized).length > MAX_KV_PAYLOAD_BYTES) {
    return { error: `Payload for ${key} exceeds ${Math.round(MAX_KV_PAYLOAD_BYTES / 1024)} KB limit`, status: 413 };
  }
  return { val, serialized };
}

export function sanitizeMemberPayload(kind, raw, sessLabel) {
  const p = raw && typeof raw === "object" ? raw : {};
  const todayIso = new Date().toISOString().slice(0, 10);
  const todayGb = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  if (kind === "giftcode") {
    if (typeof p.code !== "string" || !/^[A-Za-z0-9_-]{3,24}$/.test(p.code.trim())) {
      return { error: "Invalid gift code: letters, numbers, - and _ only (3-24 chars)." };
    }
    const rew = typeof p.reward === "string" ? p.reward.replace(/[<>"'`;{}]/g, "").trim().slice(0, 60) : "";
    return { payload: { code: p.code.trim(), reward: rew, active: true } };
  }
  if (kind === "news") {
    const title = String(p.title || "").trim().slice(0, 140);
    const excerpt = String(p.excerpt || "").trim().slice(0, 320);
    const body = String(p.body || excerpt).trim().slice(0, 5000);
    if (!title || !excerpt) return { error: "Headline and excerpt are required." };
    return {
      payload: {
        id: "news-" + Date.now(),
        tag: String(p.tag || "Server News").trim().slice(0, 32),
        title, excerpt, body,
        author: String(p.author || `By ${sessLabel} · Server 201`).trim().slice(0, 80),
        date: todayGb,
        img: sanitizeImageSrc(p.img),
        featured: false
      }
    };
  }
  if (kind === "poll") {
    const q = String(p.q || "").trim().slice(0, 160);
    const opts = Array.isArray(p.opts) ? p.opts.map(s => String(s || "").trim().slice(0, 80)).filter(Boolean).slice(0, 5) : [];
    if (!q || opts.length < 2) return { error: "Poll needs a question and at least 2 options." };
    const allowedHrs = new Set([0, 8, 12, 24, 36, 48, 168]);
    const rawHrs = Number(p.durationHours || 0);
    const durationHours = allowedHrs.has(rawHrs) ? rawHrs : 0;
    const expiresAt = durationHours > 0 ? (Date.now() + durationHours * 3600000) : null;
    return { payload: { id: "poll-" + Date.now(), q, opts, votes: opts.map(() => 0), durationHours, expiresAt } };
  }
  if (kind === "riddle") {
    const clue = String(p.clue || "").trim().slice(0, 260);
    const answer = String(p.answer || "").trim().slice(0, 80);
    if (!clue || !answer) return { error: "Clue and answer are required." };
    const aliases = Array.isArray(p.aliases)
      ? p.aliases.map(a => String(a || "").trim().toLowerCase().slice(0, 80)).filter(Boolean).slice(0, 6)
      : [answer.toLowerCase()];
    return {
      payload: {
        id: "rid-" + Date.now(),
        clue,
        answer,
        aliases: aliases.length ? aliases : [answer.toLowerCase()],
        hint: String(p.hint || "Server 201 player").trim().slice(0, 120),
        author: String(p.author || sessLabel).trim().slice(0, 60)
      }
    };
  }
  if (kind === "court") {
    const title = String(p.title || "").trim().slice(0, 180);
    if (!title) return { error: "Courtroom charge is required." };
    return {
      payload: {
        id: "c-" + Date.now(),
        title,
        guilty: 1,
        innocent: 0,
        author: String(p.author || sessLabel).trim().slice(0, 60)
      }
    };
  }
  if (kind === "trivia") {
    const q = String(p.q || "").trim().slice(0, 220);
    const opts = Array.isArray(p.opts) ? p.opts.map(s => String(s || "").trim().slice(0, 100)).filter(Boolean).slice(0, 4) : [];
    const ans = Number(p.ans);
    if (!q || opts.length < 2 || !Number.isInteger(ans) || ans < 0 || ans >= opts.length) {
      return { error: "Trivia needs a question, 2–4 options, and a valid answer index." };
    }
    return { payload: { id: "tr-" + Date.now(), q, opts, ans } };
  }
  if (kind === "board") {
    const text = String(p.text || "").trim().slice(0, 1200);
    if (!text) return { error: "Post text is required." };
    return {
      payload: {
        id: "p-" + Date.now(),
        channel: String(p.channel || p.ch || "global-chat").trim().slice(0, 32),
        author: String(p.author || sessLabel).trim().slice(0, 60),
        role: String(p.role || "Member").trim().slice(0, 32),
        date: String(p.date || todayGb).trim().slice(0, 32),
        text
      }
    };
  }
  if (kind === "video") {
    const title = String(p.title || "").trim().slice(0, 140);
    const youtubeId = String(p.youtubeId || "").trim().slice(0, 20);
    if (!title || !/^[A-Za-z0-9_-]{6,20}$/.test(youtubeId)) {
      return { error: "Valid video title and YouTube video ID are required." };
    }
    return {
      payload: {
        id: "vid-" + Date.now(),
        title,
        youtubeId,
        note: String(p.note || "").trim().slice(0, 180)
      }
    };
  }
  if (kind === "roster") {
    const name = String(p.name || "").trim().slice(0, 60);
    if (!name) return { error: "Player name is required." };
    return {
      payload: {
        playerId: String(p.playerId || "").trim().slice(0, 24),
        name,
        alliance: String(p.alliance || "HAV").trim().slice(0, 12),
        t11: String(p.t11 || "Yes").trim().slice(0, 40),
        shield: String(p.shield || "").trim().slice(0, 24),
        bomber: String(p.bomber || "").trim().slice(0, 24),
        shooter: String(p.shooter || "").trim().slice(0, 24),
        troops: String(p.troops || "").trim().slice(0, 120),
        heroes: String(p.heroes || "").trim().slice(0, 600),
        power: String(p.power || "").trim().slice(0, 40),
        updatedAt: String(p.updatedAt || todayIso).trim().slice(0, 24),
        lastChanges: String(p.lastChanges || "").trim().slice(0, 300)
      }
    };
  }
  if (kind === "gallery") {
    const title = String(p.title || "").trim().slice(0, 100);
    const img = sanitizeImageSrc(p.img);
    if (!title || !img) return { error: "Poster title and image (URL or <= 220 KB upload) are required." };
    return {
      payload: {
        id: "gal-" + Date.now(),
        title,
        sub: String(p.sub || "").trim().slice(0, 120),
        img,
        by: String(p.by || sessLabel).trim().slice(0, 60)
      }
    };
  }
  if (kind === "event") {
    const name = String(p.name || p.title || "").trim().slice(0, 120);
    if (!name) return { error: "Event name is required." };
    const rep = Number(p.repeatDays || 0);
    const repeatDays = Number.isInteger(rep) && rep >= 2 && rep <= 365 ? rep : 0;
    return {
      payload: {
        id: "ev-" + Date.now(),
        name,
        alliance: String(p.alliance || "ALL").trim().slice(0, 24),
        date: String(p.date || todayIso).trim().slice(0, 40),
        time: String(p.time || "18:00").trim().slice(0, 40),
        repeatDays,
        note: String(p.note || p.desc || "").trim().slice(0, 400)
      }
    };
  }
  return { error: "Invalid submission kind" };
}
