// Cellblock 201 — PBKDF2 Auth, Session Management, and RBAC Helpers
import {
  KEY_PERMS,
  ROLE_RANKS,
  ALL_PERMS
} from "../config/api-config.js";
import {
  safeJsonParse
} from "./db.js";

export const PBKDF2_ITERATIONS = 100000;

export function bytesToHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return bytesToHex(buf);
}

export function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(String(a || ""));
  const bb = enc.encode(String(b || ""));
  const len = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ba[i] || 0) ^ (bb[i] || 0);
  }
  return diff === 0;
}

export async function pbkdf2Hex(salt, password, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(password || "")),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: enc.encode(String(salt || "")),
      iterations
    },
    keyMaterial,
    256
  );
  return bytesToHex(bits);
}

export async function hashPassword(salt, password) {
  const hex = await pbkdf2Hex(salt, password, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${hex}`;
}

export async function verifyPassword(salt, password, storedHash) {
  const hashStr = String(storedHash || "");
  if (hashStr.startsWith("pbkdf2$")) {
    const parts = hashStr.split("$");
    const iters = Number(parts[1]);
    const expectedHex = parts[2] || "";
    if (!Number.isInteger(iters) || iters < 10000 || !expectedHex) {
      return { valid: false, needsUpgrade: false };
    }
    const derived = await pbkdf2Hex(salt, password, iters);
    return { valid: timingSafeEqualStr(derived, expectedHex), needsUpgrade: false };
  }
  const legacyCheck = await sha256Hex(salt + ":" + password);
  const valid = timingSafeEqualStr(legacyCheck, hashStr);
  return { valid, needsUpgrade: valid };
}

export function randomHex(bytes = 24) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export async function getAdminRowByUsername(env, username) {
  try {
    return await env.DB.prepare(
      "SELECT username, label, salt, pass_hash, is_owner, COALESCE(is_suspended, 0) AS is_suspended, role_tier, rank, perms_json FROM admins WHERE LOWER(username) = LOWER(?)"
    ).bind(username).first();
  } catch (e) {
    // Graceful fallback if is_suspended column not yet added on remote D1
    const r = await env.DB.prepare(
      "SELECT username, label, salt, pass_hash, is_owner, role_tier, rank, perms_json FROM admins WHERE LOWER(username) = LOWER(?)"
    ).bind(username).first();
    return r ? Object.assign({}, r, { is_suspended: 0 }) : null;
  }
}

export const SESSION_COOKIE_NAME = "cb201_sess";

export function isLocalDevRequest(request) {
  try {
    const u = new URL(request.url);
    return u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "::1";
  } catch (e) {
    return false;
  }
}

export function isHttpsRequest(request) {
  try {
    const proto = (request.headers.get("x-forwarded-proto") || "").split(",")[0].trim().toLowerCase();
    if (proto === "https") return true;
    return new URL(request.url).protocol === "https:";
  } catch (e) {
    return false;
  }
}

export function getConfiguredOwnerUsername(env, request) {
  const configured = String((env && env.OWNER_USERNAME) || "").trim();
  if (configured) return configured;
  return isLocalDevRequest(request) ? "sam9128" : "";
}

export function parseCookieHeader(request) {
  const raw = request.headers.get("cookie") || "";
  const out = {};
  if (!raw) return out;
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

export function extractSessionToken(request) {
  const cookies = parseCookieHeader(request);
  const cookieTok = String(cookies[SESSION_COOKIE_NAME] || "").trim();
  if (cookieTok) return { token: cookieTok, viaCookie: true };
  const auth = request.headers.get("authorization") || "";
  const bearerTok = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (bearerTok) return { token: bearerTok, viaCookie: false };
  return { token: "", viaCookie: false };
}

export function buildSessionCookie(token, request, maxAgeSec = 7 * 24 * 60 * 60) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`
  ];
  if (isHttpsRequest(request)) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(request) {
  return buildSessionCookie("", request, 0);
}

export function verifySameOriginCsrf(request) {
  const method = String(request.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;
  const cookies = parseCookieHeader(request);
  if (!cookies[SESSION_COOKIE_NAME]) return null;
  let expectedOrigin = "";
  try { expectedOrigin = new URL(request.url).origin; } catch (e) { return null; }
  const secFetchSite = (request.headers.get("sec-fetch-site") || "").trim().toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return { error: "Cross-origin request blocked", status: 403 };
  }
  const origin = (request.headers.get("origin") || "").trim();
  if (origin) {
    if (origin !== expectedOrigin) {
      return { error: "Cross-origin request blocked", status: 403 };
    }
    return null;
  }
  const referer = (request.headers.get("referer") || "").trim();
  if (referer) {
    try {
      if (new URL(referer).origin !== expectedOrigin) {
        return { error: "Cross-origin request blocked", status: 403 };
      }
    } catch (e) {
      return { error: "Cross-origin request blocked", status: 403 };
    }
  }
  return null;
}

export function normalizeRoleTier(rawTier, isOwner, rank) {
  if (isOwner || rawTier === "owner") return "owner";
  const t = String(rawTier || "").toLowerCase();
  if (t === "admin" || t === "coadmin" || t === "moderator" || Number(rank || 0) >= 40) return "admin";
  return "member";
}

export function isStaff(sess) {
  return Boolean(sess && (sess.isOwner || sess.roleTier === "admin" || Number(sess.rank || 0) >= 40));
}

export async function getSession(request, env) {
  const { token, viaCookie } = extractSessionToken(request);
  if (!token || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT token, username, label, is_owner, role_tier, rank, perms_json, expires_at FROM sessions WHERE token = ?"
  ).bind(token).first();
  if (!row || row.expires_at < Date.now()) return null;
  const isOwner = Boolean(row.is_owner);
  if (!isOwner) {
    try {
      const adm = await env.DB.prepare("SELECT COALESCE(is_suspended, 0) AS is_suspended FROM admins WHERE LOWER(username) = LOWER(?)").bind(row.username).first();
      if (!adm || Boolean(adm.is_suspended)) return null;
    } catch (e) {}
  }
  const roleTier = normalizeRoleTier(row.role_tier, isOwner, row.rank);
  const rank = isOwner ? ROLE_RANKS.owner : (roleTier === "admin" ? ROLE_RANKS.admin : ROLE_RANKS.member);
  return {
    token: row.token,
    username: row.username,
    label: row.label,
    isOwner,
    roleTier,
    rank,
    viaCookie,
    perms: isOwner ? ALL_PERMS : {}
  };
}

const OWNER_ONLY_PERMS = new Set(["__owner_only__", "manageAdmins", "canDelete", "siteEditor"]);

export function can(sess, perm) {
  if (!sess) return false;
  if (sess.isOwner) return true;
  if (!isStaff(sess)) return false;
  if (OWNER_ONLY_PERMS.has(perm)) return false;
  return true;
}

export function canEditKvKey(sess, key) {
  if (!Object.prototype.hasOwnProperty.call(KEY_PERMS, key)) return false;
  const reqPerm = KEY_PERMS[key];
  if (!reqPerm) return false;
  if (reqPerm === "__owner_only__") return Boolean(sess && sess.isOwner);
  if (reqPerm === "__admin__" || reqPerm === "__any_admin__") return isStaff(sess);
  return Array.isArray(reqPerm) ? reqPerm.some(p => can(sess, p)) : can(sess, reqPerm);
}

export function canApproveItem(sess, item) {
  return Boolean(item && isStaff(sess));
}

export function sanitizeDelegatedPerms() {
  return {};
}

