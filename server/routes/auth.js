// Cellblock 201 — Authentication, Registration, Session & Password Routes
import {
  ROLE_RANKS,
  ALL_PERMS
} from "../../config/api-config.js";
import {
  checkRateLimit,
  checkD1AuthLockout,
  recordD1AuthFailure,
  clearD1AuthFailure,
  appendServerAudit,
  upsertKvStmt,
  sendDiscordStaffWebhook,
  json,
  readJson,
  safeJsonParse
} from "../db.js";
import {
  timingSafeEqualStr,
  hashPassword,
  verifyPassword,
  randomHex,
  getAdminRowByUsername,
  getConfiguredOwnerUsername,
  extractSessionToken,
  buildSessionCookie,
  clearSessionCookie
} from "../auth.js";

const RESERVED_USERNAMES = new Set([
  "admin", "owner", "root", "system", "mod", "moderator", "staff", "support", "cellblock"
]);

export async function handlePublicAuthRoutes({ request, env, path, method, waitUntil }) {
  if (path === "auth/logout" && method === "POST") {
    const { token } = extractSessionToken(request);
    if (token && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
    return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(request) });
  }

  if (path === "auth/check-username" && method === "GET") {
    const limited = checkRateLimit(request, "auth_check_user", 30, 60 * 1000);
    if (limited) return limited;
    const url = new URL(request.url);
    const username = String(url.searchParams.get("u") || "").trim();
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) {
      return json({ ok: true, available: false, reason: "invalid" });
    }
    const lower = username.toLowerCase();
    if (RESERVED_USERNAMES.has(lower)) {
      return json({ ok: true, available: false, reason: "reserved" });
    }
    const ownerUser = getConfiguredOwnerUsername(env, request).toLowerCase();
    if (ownerUser && lower === ownerUser) {
      return json({ ok: true, available: false, reason: "taken" });
    }
    const dup = env.DB
      ? await env.DB.prepare("SELECT 1 AS hit FROM admins WHERE LOWER(username) = LOWER(?) LIMIT 1").bind(username).first()
      : null;
    if (dup) {
      return json({ ok: true, available: false, reason: "taken" });
    }
    return json({ ok: true, available: true, reason: "available" });
  }

  if (path === "auth/register" && method === "POST") {
    const limited = checkRateLimit(request, "auth_register", 5, 10 * 60 * 1000);
    if (limited) return limited;
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Invalid JSON" }, 400);
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    const alliance = String(body.alliance || "HAV").trim().slice(0, 12) || "HAV";
    const rawLabel = String(body.label || username).trim().slice(0, 48) || username;
    const serverNo = String(body.serverNo || "201").trim().replace(/[^A-Za-z0-9#_-]/g, "").slice(0, 16) || "201";
    const gameId = String(body.gameId || "").trim().replace(/[^A-Za-z0-9#_-]/g, "").slice(0, 32);
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) return json({ ok: false, error: "Username must be 3–30 chars (letters, numbers, . _ -)." }, 400);
    if (RESERVED_USERNAMES.has(username.toLowerCase())) return json({ ok: false, error: "This username is reserved. Please choose another." }, 400);
    if (password.length < 8 || password.length > 80) return json({ ok: false, error: "Password must be 8–80 characters." }, 400);
    const ownerUser = getConfiguredOwnerUsername(env, request).toLowerCase();
    if (ownerUser && username.toLowerCase() === ownerUser) return json({ ok: false, error: "Username already taken." }, 409);
    const dup = await env.DB.prepare("SELECT username FROM admins WHERE LOWER(username) = LOWER(?)").bind(username).first();
    if (dup) return json({ ok: false, error: "Username already taken. Please sign in instead." }, 409);
    const label = rawLabel.includes("(") ? rawLabel : `${rawLabel} (${alliance})`;
    const salt = randomHex(16);
    const hash = await hashPassword(salt, password);
    let insRes;
    try {
      insRes = await env.DB.prepare(
        "INSERT INTO admins (username, label, salt, pass_hash, pass_recovery, is_owner, is_suspended, role_tier, rank, perms_json) SELECT ?, ?, ?, ?, '', 0, 0, 'member', ?, '{}' WHERE NOT EXISTS (SELECT 1 FROM admins WHERE LOWER(username) = LOWER(?))"
      ).bind(username, label, salt, hash, ROLE_RANKS.member, username).run();
    } catch (e) {
      const msg = String((e && e.message) || "");
      if (/UNIQUE constraint failed/i.test(msg)) {
        return json({ ok: false, error: "Username already taken. Please sign in instead." }, 409);
      }
      try {
        insRes = await env.DB.prepare(
          "INSERT INTO admins (username, label, salt, pass_hash, pass_recovery, is_owner, role_tier, rank, perms_json) SELECT ?, ?, ?, ?, '', 0, 'member', ?, '{}' WHERE NOT EXISTS (SELECT 1 FROM admins WHERE LOWER(username) = LOWER(?))"
        ).bind(username, label, salt, hash, ROLE_RANKS.member, username).run();
      } catch (e2) {
        if (/UNIQUE constraint failed/i.test(String((e2 && e2.message) || ""))) {
          return json({ ok: false, error: "Username already taken. Please sign in instead." }, 409);
        }
        throw e2;
      }
    }
    if (!insRes || !insRes.meta || Number(insRes.meta.changes || 0) === 0) {
      return json({ ok: false, error: "Username already taken. Please sign in instead." }, 409);
    }
    try {
      const pRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'accountProfiles'").first();
      const pMap = pRow ? safeJsonParse(pRow.value_json, {}) : {};
      const nextMap = (pMap && typeof pMap === "object" && !Array.isArray(pMap)) ? Object.assign({}, pMap) : {};
      nextMap[username.toLowerCase()] = {
        gameName: rawLabel,
        alliance,
        serverNo,
        gameId,
        joinedAt: new Date().toISOString().slice(0, 10)
      };
      await upsertKvStmt(env, "accountProfiles", JSON.stringify(nextMap)).run();
    } catch (e) {}
    const token = randomHex(24);
    const nowMs = Date.now();
    const expires = nowMs + 7 * 24 * 60 * 60 * 1000;
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(nowMs).run().catch(() => {});
    await env.DB.prepare(
      "INSERT INTO sessions (token, username, label, is_owner, role_tier, rank, perms_json, expires_at) VALUES (?, ?, ?, 0, 'member', ?, '{}', ?)"
    ).bind(token, username, label, ROLE_RANKS.member, expires).run();
    await appendServerAudit(env, {
      actorUsername: username,
      actorLabel: label,
      actorRole: "member",
      category: "auth",
      action: `👤 New member registered`,
      targetSection: "admins",
      targetItem: username,
      summary: `Alliance: ${alliance} · Server: #${serverNo}${gameId ? ` · Game ID: ${gameId}` : ""}`
    });
    sendDiscordStaffWebhook(env, {
      title: "👤 New Member Account Created",
      description: `**${rawLabel}** just registered on Cellblock 201!`,
      color: 0x34d399,
      fields: [
        { name: "In-Game Name", value: rawLabel, inline: true },
        { name: "Username", value: `@${username}`, inline: true },
        { name: "Alliance", value: alliance, inline: true },
        { name: "Server #", value: `#${serverNo}`, inline: true },
        { name: "Game ID #", value: gameId || "Not provided", inline: true }
      ]
    }, waitUntil);
    return json(
      { ok: true, sessionActive: true, user: { name: label, alliance, serverNo, gameId, isAdmin: false, isOwner: false, roleTier: "member", rank: ROLE_RANKS.member, adminUsername: null, username, perms: {} } },
      201,
      { "set-cookie": buildSessionCookie(token, request, 7 * 24 * 60 * 60) }
    );
  }

  if (path === "auth/login" && method === "POST") {
    const ipLimited = checkRateLimit(request, "auth_login_ip", 15, 5 * 60 * 1000);
    if (ipLimited) return ipLimited;
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Invalid JSON" }, 400);
    const username = String(body.username || "").trim();
    if (!username) return json({ ok: false, error: "Username is required" }, 400);
    const uKey = username.toLowerCase();
    const userLimited = checkRateLimit(request, "auth_login_user", 8, 5 * 60 * 1000, uKey);
    if (userLimited) return userLimited;
    const d1Locked = await checkD1AuthLockout(env, uKey, 8);
    if (d1Locked) return d1Locked;

    const password = String(body.password || "");
    const alliance = String(body.alliance || "HAV");

    const ownerUserRaw = getConfiguredOwnerUsername(env, request);
    const ownerUser = ownerUserRaw.toLowerCase();
    const ownerPass = env.OWNER_PASSWORD || "";
    const UNIFORM_LOGIN_ERR = "Invalid username or password";

    let isAdmin = false, isOwner = false, canonicalUsername = username, label = username, perms = {}, roleTier = "member", rank = ROLE_RANKS.member;

    if (ownerUser && uKey === ownerUser) {
      if (!ownerPass || !timingSafeEqualStr(password, ownerPass)) {
        await recordD1AuthFailure(env, uKey, 10 * 60 * 1000);
        await appendServerAudit(env, {
          actorUsername: username,
          actorLabel: username,
          actorRole: "security",
          category: "auth",
          action: "⚠️ Failed owner login attempt",
          targetSection: "auth",
          targetItem: username,
          summary: "Wrong password"
        });
        return json({ ok: false, error: UNIFORM_LOGIN_ERR }, 401);
      }
      isAdmin = true; isOwner = true; canonicalUsername = ownerUserRaw; label = "Sam (Owner)"; perms = ALL_PERMS; roleTier = "owner"; rank = ROLE_RANKS.owner;
    } else {
      const row = await getAdminRowByUsername(env, username);
      if (!row) {
        await recordD1AuthFailure(env, uKey, 10 * 60 * 1000);
        await appendServerAudit(env, {
          actorUsername: username,
          actorLabel: username,
          actorRole: "security",
          category: "auth",
          action: "⚠️ Unregistered login blocked",
          targetSection: "auth",
          targetItem: username,
          summary: "Account not found"
        });
        return json({ ok: false, error: UNIFORM_LOGIN_ERR }, 401);
      }
      const { valid, needsUpgrade } = await verifyPassword(row.salt, password, row.pass_hash);
      if (!valid) {
        await recordD1AuthFailure(env, uKey, 10 * 60 * 1000);
        await appendServerAudit(env, {
          actorUsername: row.username,
          actorLabel: row.label || username,
          actorRole: "security",
          category: "auth",
          action: "⚠️ Failed login attempt",
          targetSection: "auth",
          targetItem: row.username,
          summary: "Wrong password"
        });
        return json({ ok: false, error: UNIFORM_LOGIN_ERR }, 401);
      }
      if (Boolean(row.is_suspended)) {
        await appendServerAudit(env, {
          actorUsername: row.username,
          actorLabel: row.label || username,
          actorRole: "security",
          category: "auth",
          action: "⛔ Suspended account login blocked",
          targetSection: "auth",
          targetItem: row.username,
          summary: "Account is currently suspended"
        });
        return json({ ok: false, error: "This account is currently suspended. Contact the Server 201 Owner." }, 403);
      }
      if (needsUpgrade) {
        try {
          const newSalt = randomHex(16);
          const newHash = await hashPassword(newSalt, password);
          await env.DB.prepare("UPDATE admins SET salt = ?, pass_hash = ?, pass_recovery = '' WHERE LOWER(username) = LOWER(?)")
            .bind(newSalt, newHash, row.username).run();
        } catch (e) {}
      }
      isOwner = Boolean(row.is_owner);
      canonicalUsername = row.username;
      label = row.label;
      const rawTier = String(row.role_tier || "").toLowerCase();
      const rawRank = Number(row.rank || 0);
      isAdmin = Boolean(isOwner || rawTier === "admin" || rawTier === "coadmin" || rawTier === "moderator" || rawRank >= 40);
      roleTier = isOwner ? "owner" : (isAdmin ? "admin" : "member");
      rank = isOwner ? ROLE_RANKS.owner : (isAdmin ? ROLE_RANKS.admin : ROLE_RANKS.member);
      perms = isOwner ? ALL_PERMS : {};
    }

    await clearD1AuthFailure(env, uKey);
    const token = randomHex(24);
    const nowMs = Date.now();
    const expires = nowMs + 7 * 24 * 60 * 60 * 1000;
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(nowMs).run().catch(() => {});
    await env.DB.prepare(
      "INSERT INTO sessions (token, username, label, is_owner, role_tier, rank, perms_json, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(token, canonicalUsername, label, isOwner ? 1 : 0, roleTier, rank, JSON.stringify(perms), expires).run();
    await appendServerAudit(env, {
      actorUsername: canonicalUsername,
      actorLabel: label,
      actorRole: roleTier,
      category: "auth",
      action: "🔐 Signed in",
      targetSection: "sessions",
      targetItem: canonicalUsername,
      summary: `Role: ${roleTier} · Alliance: ${alliance}`
    });

    return json(
      { ok: true, sessionActive: true, user: { name: label, alliance, isAdmin, isOwner, roleTier, rank, adminUsername: isAdmin ? canonicalUsername : null, username: canonicalUsername, perms } },
      200,
      { "set-cookie": buildSessionCookie(token, request, 7 * 24 * 60 * 60) }
    );
  }

  return null;
}

export async function handleAuthenticatedAuthRoutes({ request, env, path, method, sess }) {
  // Self-Service Password Change (rate-limited, verifies current password, keeps current session active, revokes other sessions)
  if (path === "auth/change-password" && method === "POST") {
    const limited = checkRateLimit(request, "auth_change_pass", 8, 5 * 60 * 1000) || checkRateLimit(request, "auth_change_pass_u", 8, 5 * 60 * 1000, sess.username);
    if (limited) return limited;
    if (sess.isOwner) {
      return json({ ok: false, error: "Owner password is managed via Cloudflare Pages Secrets." }, 400);
    }
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const currentPassword = String(b.currentPassword || "");
    const newPassword = String(b.newPassword || "");
    if (!currentPassword) return json({ ok: false, error: "Current password is required" }, 400);
    if (newPassword.length < 8 || newPassword.length > 80) {
      return json({ ok: false, error: "New password must be 8–80 characters." }, 400);
    }
    if (currentPassword === newPassword) {
      return json({ ok: false, error: "New password must be different from your current password." }, 400);
    }
    const row = await getAdminRowByUsername(env, sess.username);
    if (!row) return json({ ok: false, error: "Account not found" }, 404);
    const { valid } = await verifyPassword(row.salt, currentPassword, row.pass_hash);
    if (!valid) {
      await appendServerAudit(env, {
        actorUsername: sess.username,
        actorLabel: sess.label,
        actorRole: sess.roleTier,
        category: "auth",
        action: "⚠️ Failed self-service password change",
        targetSection: "admins",
        targetItem: sess.username,
        summary: "Current password mismatch"
      });
      return json({ ok: false, error: "Current password is incorrect." }, 400);
    }
    const newSalt = randomHex(16);
    const newHash = await hashPassword(newSalt, newPassword);
    await env.DB.prepare("UPDATE admins SET salt = ?, pass_hash = ?, pass_recovery = '' WHERE LOWER(username) = LOWER(?) AND is_owner = 0")
      .bind(newSalt, newHash, sess.username).run();
    const kickRes = await env.DB.prepare("DELETE FROM sessions WHERE LOWER(username) = LOWER(?) AND token != ?")
      .bind(sess.username, sess.token).run();
    const revokedOther = (kickRes && kickRes.meta && kickRes.meta.changes) || 0;
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "auth",
      action: "🔑 Changed own password",
      targetSection: "admins",
      targetItem: sess.username,
      summary: `PBKDF2 updated · ${revokedOther} other session(s) revoked`
    });
    return json({ ok: true, revokedOther });
  }


  return null;
}
