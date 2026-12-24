// Cellblock 201 — D1 KV, Rate-Limit, Audit, and HTTP Response Helpers
import {
  AUDIT_LOG_LIMIT,
  KEY_PERMS
} from "../config/api-config.js";

export function upsertKvStmt(env, key, serialized) {
  return env.DB.prepare(
    "INSERT INTO site_kv (key, value_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = CURRENT_TIMESTAMP"
  ).bind(key, serialized);
}

export const ARRAY_CONTENT_KEYS = new Set([
  "riddles", "courtCases", "triviaQuestions", "omarVideos", "roster",
  "boardPosts", "galleryExtra", "r4Gallery", "memberGallery", "giftCodes", "events", "customAlliances",
  "customWardens", "hiddenWardens", "leaderboard", "polls", "newsArticles",
  "trashBin"
]);
export const OBJECT_CONTENT_KEYS = new Set([
  "siteConfig", "allianceEdits", "wardenEdits", "liveText", "liveImages",
  "gameEmojis", "announcement", "newsMeta", "maintenance", "accountRanks", "accountWardens", "accountProfiles"
]);
export const NUMBER_CONTENT_KEYS = new Set(["duckEaten", "bodWhips"]);
export const RESTORABLE_KV_KEYS = new Set(
  Object.keys(KEY_PERMS).filter(k => k !== "trashBin" && k !== "maintenance")
);

// Lightweight per-isolate sliding-window rate limiter
const _rateBuckets = new Map();


export function getClientIp(request) {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "unknown";
}

export function checkRateLimit(request, bucket, maxReq, windowMs, customKey) {
  const now = Date.now();
  if (_rateBuckets.size > 2000) {
    for (const [k, entry] of _rateBuckets) {
      if (!entry || entry.resetAt <= now) _rateBuckets.delete(k);
    }
  }
  const scope = customKey ? String(customKey).toLowerCase() : getClientIp(request);
  const key = `${bucket}:${scope}`;
  let entry = _rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 1, resetAt: now + windowMs };
    _rateBuckets.set(key, entry);
    return null;
  }
  entry.count += 1;
  if (entry.count > maxReq) {
    const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return json({ ok: false, error: `Too many requests. Please wait ${retrySec}s and try again.` }, 429);
  }
  return null;
}

const AUTH_THROTTLE_MAX_KEYS = 200;

async function loadAuthThrottleMap(env) {
  if (!env || !env.DB) return {};
  try {
    const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'authThrottle'").first();
    const raw = row ? safeJsonParse(row.value_json, {}) : {};
    const now = Date.now();
    const clean = {};
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const [k, v] of Object.entries(raw)) {
        if (v && Number(v.resetAt) > now && Number(v.count) > 0) { clean[k] = { count: Number(v.count), resetAt: Number(v.resetAt) }; }
      }
    }
    return clean;
  } catch (e) {
    return {};
  }
}

async function saveAuthThrottleMap(env, map) {
  if (!env || !env.DB) return;
  try {
    const entries = Object.entries(map).sort((a, b) => (b[1].resetAt || 0) - (a[1].resetAt || 0)).slice(0, AUTH_THROTTLE_MAX_KEYS);
    const trimmed = Object.fromEntries(entries);
    await upsertKvStmt(env, "authThrottle", JSON.stringify(trimmed)).run();
  } catch (e) {}
}

export async function checkD1AuthLockout(env, key, maxFailures) {
  const map = await loadAuthThrottleMap(env);
  const entry = map[String(key || "").toLowerCase()];
  const now = Date.now();
  if (entry && entry.resetAt > now && entry.count >= maxFailures) {
    const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return json({ ok: false, error: `Too many failed sign-in attempts. Please wait ${retrySec}s and try again.` }, 429);
  }
  return null;
}

export async function recordD1AuthFailure(env, key, windowMs) {
  const k = String(key || "").toLowerCase();
  if (!k) return;
  const map = await loadAuthThrottleMap(env);
  const now = Date.now();
  const cur = map[k];
  if (!cur || cur.resetAt <= now) {
    map[k] = { count: 1, resetAt: now + windowMs };
  } else {
    cur.count += 1;
  }
  await saveAuthThrottleMap(env, map);
}

export async function clearD1AuthFailure(env, key) {
  const k = String(key || "").toLowerCase();
  if (!k) return;
  const map = await loadAuthThrottleMap(env);
  if (Object.prototype.hasOwnProperty.call(map, k)) {
    delete map[k];
    await saveAuthThrottleMap(env, map);
  }
}

export function normalizeAuditCategory(cat) {
  const c = String(cat || "").toLowerCase();
  if (["auth", "content", "admins", "delete", "snapshot", "config", "undo"].includes(c)) return c;
  if (c === "add" || c === "edit") return "content";
  return "content";
}

export function formatAuditUtc(ms) {
  return new Date(Number(ms) || Date.now()).toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export function mapAuditRow(r) {
  return {
    id: r.id,
    actorUsername: r.actor_username || "",
    by: r.actor_label || r.actor_username || "System",
    role: r.actor_role || "system",
    category: r.category || "content",
    type: r.category || "content",
    action: r.action || "",
    targetSection: r.target_section || "",
    targetItem: r.target_item || "",
    detail: r.summary || "",
    summary: r.summary || "",
    source: r.source || "server",
    ts: Number(r.created_at || 0),
    at: formatAuditUtc(r.created_at)
  };
}

export async function appendServerAudit(env, opts) {
  try {
    const actorUsername = String((opts && opts.actorUsername) || "system").slice(0, 48);
    const actorLabel = String((opts && opts.actorLabel) || actorUsername || "System").slice(0, 60);
    const actorRole = String((opts && opts.actorRole) || "system").slice(0, 20);
    const category = normalizeAuditCategory(opts && opts.category);
    const action = String((opts && opts.action) || "").slice(0, 220);
    const targetSection = String((opts && opts.targetSection) || "").slice(0, 60);
    const targetItem = String((opts && opts.targetItem) || "").slice(0, 120);
    const summary = String((opts && opts.summary) || "").slice(0, 280);
    const source = (opts && opts.source) === "client" ? "client" : "server";
    const createdAt = Date.now();

    try {
      await env.DB.prepare(
        "INSERT INTO audit_logs (actor_username, actor_label, actor_role, category, action, target_section, target_item, summary, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(actorUsername, actorLabel, actorRole, category, action, targetSection, targetItem, summary, source, createdAt).run();
      // Automatic retention cap: keep latest AUDIT_LOG_LIMIT (5,000) rows
      await env.DB.prepare(
        `DELETE FROM audit_logs WHERE id <= (SELECT id FROM audit_logs ORDER BY id DESC LIMIT 1 OFFSET ${AUDIT_LOG_LIMIT - 1})`
      ).run().catch(() => {});
      return;
    } catch (tableErr) {
      // Fallback for unmigrated D1 databases (until audit_logs table is created)
      const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'auditLog'").first();
      const logs = row ? safeJsonParse(row.value_json, []) : [];
      logs.unshift({
        actorUsername,
        by: actorLabel,
        role: actorRole,
        category,
        type: category,
        action,
        targetSection,
        targetItem,
        detail: summary,
        summary,
        source,
        ts: createdAt,
        at: formatAuditUtc(createdAt)
      });
      await upsertKvStmt(env, "auditLog", JSON.stringify(logs.slice(0, 200))).run();
    }
  } catch (e) {}
}

export function json(data, status = 200, extraHeaders = null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store, no-cache, must-revalidate, max-age=0",
    "pragma": "no-cache",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "x-robots-tag": "noindex, nofollow",
    "referrer-policy": "strict-origin-when-cross-origin"
  });
  if (extraHeaders && typeof extraHeaders === "object") {
    for (const [k, v] of Object.entries(extraHeaders)) {
      if (v !== undefined && v !== null) headers.append(k, String(v));
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export async function readJson(request) {
  try { return await request.json(); } catch (e) { return null; }
}

export function safeJsonParse(str, fallback) {
  try { return str ? JSON.parse(str) : fallback; } catch (e) { return fallback; }
}

export function safeDecodeParam(raw) {
  try { return { ok: true, value: decodeURIComponent(String(raw || "")) }; } catch (e) { return { ok: false, value: "" }; }
}

export function safeHexColor(raw, fallback = "#f5c451") {
  const s = String(raw || "").trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
}

export function sendDiscordStaffWebhook(env, opts, waitUntil) {
  try {
    const url = String((env && env.DISCORD_WEBHOOK_URL) || "").trim();
    if (!/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+$/.test(url)) return;
    const o = opts || {};
    const fields = Array.isArray(o.fields)
      ? o.fields
          .filter(f => f && f.name && f.value)
          .slice(0, 8)
          .map(f => ({ name: String(f.name).slice(0, 80), value: String(f.value).slice(0, 900), inline: Boolean(f.inline) }))
      : [];
    const payload = {
      username: "Cellblock 201 Inbox",
      allowed_mentions: { parse: [] },
      embeds: [{
        title: String(o.title || "Cellblock 201 Alert").slice(0, 200),
        color: Number.isInteger(o.color) ? o.color : 0xf5c451,
        fields,
        footer: { text: String(o.footer || "Cellblock 201 · Staff Inbox").slice(0, 120) },
        timestamp: new Date().toISOString()
      }]
    };
    const p = fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(() => {});
    if (typeof waitUntil === "function") waitUntil(p);
  } catch (e) {}
}

export function sanitizeImageSrc(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/[\u0000-\u001f<>"']/.test(s)) return "";
  if (/^data:image\/svg\+xml/i.test(s) || /^javascript:/i.test(s) || /^vbscript:/i.test(s)) return "";
  if (/^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(s)) {
    return s.length <= 220000 ? s : "";
  }
  if (/^https?:\/\//i.test(s) || /^\.?\/(?!\/)/.test(s)) {
    const pathOnly = s.split(/[?#]/)[0].toLowerCase();
    if (pathOnly.endsWith(".svg") && !pathOnly.startsWith("./assets/") && !pathOnly.startsWith("/assets/")) return "";
    return s.slice(0, 500);
  }
  return "";
}

export function filterAccountProfilesForViewer(rawMap, sess) {
  if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return {};
  if (sess && sess.isOwner) return rawMap;
  const selfUser = (sess && sess.username) ? String(sess.username).trim().toLowerCase() : "";
  const out = {};
  for (const [k, v] of Object.entries(rawMap)) {
    if (!v || typeof v !== "object") continue;
    const uKey = String(k || "").trim().toLowerCase();
    if (selfUser && uKey === selfUser) {
      out[k] = v;
    } else {
      const pub = {};
      if (v.displayName) pub.displayName = v.displayName;
      if (v.alliance) pub.alliance = v.alliance;
      if (v.bio) pub.bio = v.bio;
      if (v.avatar) pub.avatar = v.avatar;
      if (v.server) pub.server = v.server;
      if (v.serverNo) pub.serverNo = v.serverNo;
      if (v.joinedAt) pub.joinedAt = v.joinedAt;
      if (v.updatedAt) pub.updatedAt = v.updatedAt;
      out[k] = pub;
    }
  }
  return out;
}


