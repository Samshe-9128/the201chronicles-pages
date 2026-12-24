// Cellblock 201 — Authenticated Member Submission & Admin Management Routes
import {
  SNAPSHOT_LIMIT,
  PENDING_QUEUE_LIMIT,
  MEMBER_SUB_HISTORY_LIMIT,
  MAX_SNAPSHOT_BYTES,
  KEY_PERMS,
  ROLE_RANKS,
  SUBMISSION_KIND_TO_PERM,
  SUBMISSION_KIND_TO_KV_KEY,
  DEFAULT_POLLS,
  DEFAULT_COURT_CASES,
  DEFAULT_LEADERBOARD
} from "../../config/api-config.js";
import {
  upsertKvStmt,
  ARRAY_CONTENT_KEYS,
  RESTORABLE_KV_KEYS,
  checkRateLimit,
  formatAuditUtc,
  mapAuditRow,
  appendServerAudit,
  json,
  readJson,
  safeJsonParse,
  safeDecodeParam,
  sendDiscordStaffWebhook,
  filterAccountProfilesForViewer
} from "../db.js";
import {
  hashPassword,
  randomHex,
  getAdminRowByUsername,
  getConfiguredOwnerUsername,
  isStaff,
  normalizeRoleTier,
  canEditKvKey,
  canApproveItem
} from "../auth.js";
import {
  extractItemKey,
  hasArrayDeletions,
  validateAndNormalizeKvValue,
  sanitizeMemberPayload
} from "../validators.js";

async function cleanupUnreferencedR2Url(env, oldUrl) {
  try {
    const u = String(oldUrl || "").trim();
    if (!env || !env.MEDIA || !u.startsWith("/api/media/")) return;
    const r2Key = u.slice("/api/media/".length);
    if (!r2Key || r2Key.includes("..") || !/^(?:posters|news|inline|wardens|game|media|r4|members|gallery|live|emoji)\/[A-Za-z0-9._-]+$/.test(r2Key)) return;
    const refRows = await env.DB.prepare(
      "SELECT value_json FROM site_kv WHERE key IN ('galleryExtra','r4Gallery','memberGallery','accountProfiles','newsArticles','liveImages','customWardens','gameEmojis','trashBin','pendingQueue')"
    ).all();
    const rows = (refRows && refRows.results) || [];
    for (const r of rows) {
      if (r && typeof r.value_json === "string" && r.value_json.includes(u)) return;
    }
    await env.MEDIA.delete(r2Key);
  } catch (e) {}
}

export async function handleAdminRoutes({ request, env, url, path, method, sess, waitUntil }) {
  // Logged-in Member Submission → Pending Approval Queue (Tier 1+)
  if (path === "member/submit" && method === "POST") {
    const limited = checkRateLimit(request, "member_submit", 20, 10 * 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const permKey = Object.prototype.hasOwnProperty.call(SUBMISSION_KIND_TO_PERM, b.kind) ? SUBMISSION_KIND_TO_PERM[b.kind] : "";
    if (!permKey || !b.payload) return json({ ok: false, error: "Invalid submission kind" }, 400);
    const { payload: cleanPayload, error: valErr } = sanitizeMemberPayload(b.kind, b.payload, sess.label);
    if (valErr) return json({ ok: false, error: valErr }, 400);

    const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'pendingQueue'").first();
    const parsedQ = row ? safeJsonParse(row.value_json, []) : [];
    const queue = Array.isArray(parsedQ) ? parsedQ : [];
    const alliance = String(b.alliance || "201").trim().slice(0, 12) || "201";
    const item = {
      id: "pq-" + Date.now() + "-" + randomHex(2),
      kind: b.kind,
      permKey,
      submittedBy: `${sess.label} (${alliance})`,
      submittedByUsername: sess.username.toLowerCase(),
      submittedByLabel: sess.label,
      date: new Date().toISOString().slice(0, 10),
      payload: cleanPayload
    };
    queue.unshift(item);
    await upsertKvStmt(env, "pendingQueue", JSON.stringify(queue.slice(0, PENDING_QUEUE_LIMIT))).run();
    const preview = String((cleanPayload && (cleanPayload.title || cleanPayload.q || cleanPayload.clue || cleanPayload.name || cleanPayload.text)) || b.kind).slice(0, 240);
    sendDiscordStaffWebhook(env, {
      title: `📥 Pending Approval · ${String(b.kind).toUpperCase()}`,
      color: 0x68b5ff,
      fields: [
        { name: "Submitted By", value: item.submittedBy, inline: true },
        { name: "Type", value: String(b.kind), inline: true },
        { name: "Preview", value: preview, inline: false }
      ],
      footer: "Cellblock 201 · Pending Queue"
    }, waitUntil);
    return json({ ok: true, item }, 201);
  }

  // Logged-in Member Photo Upload to Cloudflare R2 (members/ folder, max 4 MB, raster only)
  if (path === "member/upload" && method === "POST") {
    const uploadLimited = checkRateLimit(request, "member_upload", 15, 10 * 60 * 1000, sess.username);
    if (uploadLimited) return uploadLimited;
    if (!env.MEDIA) return json({ ok: false, error: "R2 bucket MEDIA not bound" }, 503);
    let fd;
    try { fd = await request.formData(); } catch (e) { return json({ ok: false, error: "Invalid multipart form data" }, 400); }
    const file = fd.get("file");
    if (!file || typeof file === "string") return json({ ok: false, error: "No file uploaded" }, 400);
    const rawName = String(file.name || "").toLowerCase();
    const rawMime = String(file.type || "").toLowerCase();
    if (rawMime === "image/svg+xml" || rawName.endsWith(".svg")) {
      return json({ ok: false, error: "SVG uploads are blocked for security. Use PNG, JPG, WebP, or GIF." }, 400);
    }
    const allowedMime = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
    const ext = Object.prototype.hasOwnProperty.call(allowedMime, rawMime) ? allowedMime[rawMime] : "";
    if (!ext) return json({ ok: false, error: "Only JPG, PNG, WebP, or GIF images are allowed" }, 400);
    if (file.size <= 0) return json({ ok: false, error: "Uploaded file is empty" }, 400);
    if (file.size > 4 * 1024 * 1024) return json({ ok: false, error: "Image exceeds 4 MB limit" }, 413);
    const buf = await file.arrayBuffer();
    const u8 = new Uint8Array(buf);
    const isPng = u8.length >= 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47;
    const isJpg = u8.length >= 3 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff;
    const isGif = u8.length >= 6 && u8[0] === 0x47 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x38;
    const isWebp = u8.length >= 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 && u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50;
    const detectedMime = isPng ? "image/png" : (isJpg ? "image/jpeg" : (isGif ? "image/gif" : (isWebp ? "image/webp" : "")));
    if (!detectedMime) {
      return json({ ok: false, error: "Invalid raster image signature. Only real PNG, JPG, WebP, or GIF files are allowed." }, 400);
    }
    if (detectedMime !== rawMime) {
      return json({ ok: false, error: "Image content does not match declared file type." }, 400);
    }
    const key = `members/${Date.now()}-${randomHex(4)}.${ext}`;
    await env.MEDIA.put(key, buf, { httpMetadata: { contentType: rawMime } });
    return json({ ok: true, url: `/api/media/${key}`, key }, 201);
  }

  // Logged-in Member Home Layout Preferences (synced across iPhone, Android & PC via D1)
  if (path === "member/home-prefs" && method === "PUT") {
    const limited = checkRateLimit(request, "member_home_prefs", 30, 5 * 60 * 1000, sess.username);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b || !b.homePrefs || typeof b.homePrefs !== "object") return json({ ok: false, error: "Invalid home preferences" }, 400);
    const keys = ["storyRing", "news", "recentPosts", "alliances", "quickCards", "giftsEvents", "polls", "recruit"];
    const clean = {};
    for (const k of keys) clean[k] = b.homePrefs[k] !== false;
    const uKey = String(sess.username || "").trim().toLowerCase();
    if (!uKey) return json({ ok: false, error: "Invalid session" }, 401);
    const pRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'accountProfiles'").first();
    const pMap = pRow ? safeJsonParse(pRow.value_json, {}) : {};
    const nextMap = (pMap && typeof pMap === "object" && !Array.isArray(pMap)) ? Object.assign({}, pMap) : {};
    const cur = (nextMap[uKey] && typeof nextMap[uKey] === "object") ? Object.assign({}, nextMap[uKey]) : {};
    cur.homePrefs = clean;
    nextMap[uKey] = cur;
    await upsertKvStmt(env, "accountProfiles", JSON.stringify(nextMap)).run();
    return json({ ok: true, homePrefs: clean, accountProfiles: filterAccountProfilesForViewer(nextMap, sess) });
  }

  // Logged-in Member Personal Inbox Read Timestamp Sync (persists across devices in D1)
  if (path === "member/inbox-read" && method === "PUT") {
    const limited = checkRateLimit(request, "member_inbox_read", 60, 10 * 60 * 1000, sess.username);
    if (limited) return limited;
    const uKey = String(sess.username || "").trim().toLowerCase();
    if (!uKey) return json({ ok: false, error: "Invalid session" }, 401);
    const b = await readJson(request).catch(() => ({}));
    const readAt = (b && typeof b.readAt === "string" && b.readAt.trim()) ? b.readAt.trim().slice(0, 32) : new Date().toISOString();
    const pRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'accountProfiles'").first();
    const pMap = pRow ? safeJsonParse(pRow.value_json, {}) : {};
    const nextMap = (pMap && typeof pMap === "object" && !Array.isArray(pMap)) ? Object.assign({}, pMap) : {};
    const cur = (nextMap[uKey] && typeof nextMap[uKey] === "object") ? Object.assign({}, nextMap[uKey]) : {};
    cur.inboxReadAt = readAt;
    nextMap[uKey] = cur;
    await upsertKvStmt(env, "accountProfiles", JSON.stringify(nextMap)).run();
    return json({ ok: true, inboxReadAt: readAt, accountProfiles: filterAccountProfilesForViewer(nextMap, sess) });
  }

  // Owner-Only Edit Any Member Profile (including locked Game ID, displayName, alliance, bio, server, avatar)
  if (path === "admin/member-profile" && method === "PUT") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner access required." }, 403);
    const limited = checkRateLimit(request, "owner_member_profile_edit", 40, 10 * 60 * 1000, sess.username);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b || typeof b !== "object") return json({ ok: false, error: "Invalid JSON" }, 400);
    const targetUser = String(b.username || "").trim().toLowerCase();
    if (!targetUser) return json({ ok: false, error: "Target username is required." }, 400);
    const displayName = String(b.displayName || "").replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "").trim().slice(0, 60);
    const rawAl = String(b.alliance || "").trim().slice(0, 12);
    const alliance = rawAl.toUpperCase() === "SOA" ? "SoA" : rawAl;
    const bio = String(b.bio || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 240);
    const serverNo = String(b.serverNo || b.server || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 24);
    const gameId = String(b.gameId || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 40);
    const clearAvatar = Boolean(b.clearAvatar);
    const [pRow, gRow] = await Promise.all([
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'accountProfiles'").first(),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'memberGallery'").first()
    ]);
    const pMap = pRow ? safeJsonParse(pRow.value_json, {}) : {};
    const nextMap = (pMap && typeof pMap === "object" && !Array.isArray(pMap)) ? Object.assign({}, pMap) : {};
    const cur = (nextMap[targetUser] && typeof nextMap[targetUser] === "object") ? Object.assign({}, nextMap[targetUser]) : {};
    const prevAvatar = String(cur.avatar || "").trim();
    if (displayName) cur.displayName = displayName;
    if (alliance) cur.alliance = alliance;
    cur.bio = bio;
    if (serverNo) { cur.serverNo = serverNo; cur.server = serverNo; }
    cur.gameId = gameId;
    if (clearAvatar) cur.avatar = "";
    cur.updatedAt = new Date().toISOString().slice(0, 10);
    nextMap[targetUser] = cur;

    const gParsed = gRow ? safeJsonParse(gRow.value_json, []) : [];
    const gList = Array.isArray(gParsed) ? gParsed : [];
    let galleryChanged = false;
    const nextGallery = gList.map(item => {
      if (item && String(item.ownerUsername || "").toLowerCase() === targetUser) {
        galleryChanged = true;
        return Object.assign({}, item, {
          name: displayName || item.name,
          alliance: alliance || item.alliance || "HAV"
        });
      }
      return item;
    });
    const stmts = [upsertKvStmt(env, "accountProfiles", JSON.stringify(nextMap))];
    if (galleryChanged) {
      const check = validateAndNormalizeKvValue("memberGallery", nextGallery);
      if (!check.error) stmts.push(upsertKvStmt(env, "memberGallery", check.serialized));
    }
    await env.DB.batch(stmts);
    if (displayName) {
      try {
        await env.DB.prepare("UPDATE admins SET label = ? WHERE LOWER(username) = LOWER(?) AND LOWER(role_tier) != 'owner'").bind(displayName, targetUser).run();
      } catch (e) {}
    }
    if (clearAvatar && prevAvatar && prevAvatar.startsWith("/api/media/")) {
      await cleanupUnreferencedR2Url(env, prevAvatar);
    }
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "account",
      action: `✏️ Edited profile @${targetUser}`,
      targetSection: "Accounts",
      targetItem: targetUser,
      summary: `name=${displayName || "unchanged"}, alliance=${alliance || "unchanged"}, gameId=${gameId || "none"}`
    });
    return json({ ok: true, profile: cur, accountProfiles: nextMap, memberGallery: galleryChanged ? nextGallery : undefined });
  }

  // Logged-in Member Self-Profile Update (Display Name, Avatar, Alliance, Bio, Server — Game ID stays permanent)
  if (path === "member/profile" && method === "PUT") {
    const limited = checkRateLimit(request, "member_profile_edit", 20, 10 * 60 * 1000, sess.username);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b || typeof b !== "object") return json({ ok: false, error: "Invalid JSON" }, 400);
    const uKey = String(sess.username || "").trim().toLowerCase();
    if (!uKey) return json({ ok: false, error: "Invalid session" }, 401);
    const displayName = String(b.displayName || "").replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "").trim().slice(0, 60);
    if (!displayName || displayName.length < 2) {
      return json({ ok: false, error: "Display name must be at least 2 characters." }, 400);
    }
    const rawAl = String(b.alliance || "").trim().slice(0, 12);
    const alliance = rawAl.toUpperCase() === "SOA" ? "SoA" : rawAl;
    const bio = String(b.bio || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 240);
    const server = String(b.server || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 24);
    const rawAvatar = typeof b.avatar === "string" ? b.avatar.trim().slice(0, 220000) : null;
    if (rawAvatar && !rawAvatar.startsWith("/api/media/") && !rawAvatar.startsWith("./assets/") && !/^https?:\/\//i.test(rawAvatar) && !/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(rawAvatar)) {
      return json({ ok: false, error: "Invalid profile picture format." }, 400);
    }
    const [pRow, gRow] = await Promise.all([
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'accountProfiles'").first(),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'memberGallery'").first()
    ]);
    const pMap = pRow ? safeJsonParse(pRow.value_json, {}) : {};
    const nextMap = (pMap && typeof pMap === "object" && !Array.isArray(pMap)) ? Object.assign({}, pMap) : {};
    const cur = (nextMap[uKey] && typeof nextMap[uKey] === "object") ? Object.assign({}, nextMap[uKey]) : {};
    const prevAvatar = String(cur.avatar || "").trim();
    cur.displayName = displayName;
    if (alliance) cur.alliance = alliance;
    cur.bio = bio;
    if (server) cur.server = server;
    if (rawAvatar !== null) cur.avatar = rawAvatar;
    cur.updatedAt = new Date().toISOString().slice(0, 10);
    nextMap[uKey] = cur;

    const gParsed = gRow ? safeJsonParse(gRow.value_json, []) : [];
    const gList = Array.isArray(gParsed) ? gParsed : [];
    let galleryChanged = false;
    const nextGallery = gList.map(item => {
      if (item && String(item.ownerUsername || "").toLowerCase() === uKey) {
        galleryChanged = true;
        return Object.assign({}, item, {
          name: displayName,
          alliance: alliance || item.alliance || "HAV"
        });
      }
      return item;
    });

    const stmts = [upsertKvStmt(env, "accountProfiles", JSON.stringify(nextMap))];
    if (galleryChanged) {
      const check = validateAndNormalizeKvValue("memberGallery", nextGallery);
      if (!check.error) stmts.push(upsertKvStmt(env, "memberGallery", check.serialized));
    }
    await env.DB.batch(stmts);
    try {
      await env.DB.prepare("UPDATE admins SET label = ? WHERE LOWER(username) = LOWER(?)").bind(displayName, uKey).run();
    } catch (e) {}
    if (rawAvatar !== null && prevAvatar && prevAvatar !== rawAvatar && prevAvatar.startsWith("/api/media/")) {
      await cleanupUnreferencedR2Url(env, prevAvatar);
    }
    return json({ ok: true, profile: cur, accountProfiles: filterAccountProfilesForViewer(nextMap, sess), memberGallery: galleryChanged ? nextGallery : undefined });
  }

  // Logged-in Member Gallery CRUD (Instagram-style: Owner-configurable photo limit per account, default 30)
  if (path === "member/gallery" && method === "POST") {
    const limited = checkRateLimit(request, "member_gallery_create", 30, 10 * 60 * 1000, sess.username);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const name = String(b.name || "").replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "").trim().slice(0, 60);
    const description = String(b.description || "").trim().slice(0, 320);
    const rawImg = String(b.img || "").trim();
    if (!name) return json({ ok: false, error: "Display name is required." }, 400);
    if (!rawImg) return json({ ok: false, error: "Please upload a picture." }, 400);
    const [row, cfgRow, profRow] = await Promise.all([
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'memberGallery'").first(),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'siteConfig'").first(),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'accountProfiles'").first()
    ]);
    const parsed = row ? safeJsonParse(row.value_json, []) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const cfgObj = cfgRow ? safeJsonParse(cfgRow.value_json, {}) : {};
    const profMap = profRow ? safeJsonParse(profRow.value_json, {}) : {};
    const rawCap = Number(cfgObj && cfgObj.memberPhotoLimit);
    const photoLimit = (Number.isFinite(rawCap) && rawCap >= 10 && rawCap <= 500) ? Math.floor(rawCap) : 30;
    const uname = String(sess.username || "").toLowerCase();
    const profAlliance = String((profMap && profMap[uname] && profMap[uname].alliance) || "").trim().slice(0, 12);
    const rawAl = profAlliance || String(b.alliance || "HAV").trim().slice(0, 12);
    const alliance = rawAl.toUpperCase() === "SOA" ? "SoA" : (rawAl || "HAV");
    const ownItems = list.filter(x => x && String(x.ownerUsername || "").toLowerCase() === uname);
    if (ownItems.length >= photoLimit) {
      return json({ ok: false, error: "Photo upload limit reached. Delete an older photo to add a new one." }, 400);
    }
    const wantCover = Boolean(b.isCover) || ownItems.length === 0;
    const today = new Date().toISOString().slice(0, 10);
    const item = {
      id: "mg-" + Date.now() + "-" + randomHex(2),
      ownerUsername: uname,
      name,
      alliance,
      description,
      img: rawImg,
      isCover: wantCover,
      likes: [],
      comments: [],
      createdAt: today,
      updatedAt: today
    };
    const updatedBase = wantCover
      ? list.map(x => (x && String(x.ownerUsername || "").toLowerCase() === uname) ? Object.assign({}, x, { isCover: false }) : x)
      : list;
    const nextList = [item, ...updatedBase].slice(0, 1500);
    const check = validateAndNormalizeKvValue("memberGallery", nextList);
    if (check.error) return json({ ok: false, error: check.error }, check.status || 400);
    await upsertKvStmt(env, "memberGallery", check.serialized).run();
    return json({ ok: true, item: check.val[0], memberGallery: check.val }, 201);
  }

  // Logged-in Member Gallery Likes & Comments (any signed-in member/R4/R5/admin/owner)
  if (path === "member/gallery/interact" && method === "POST") {
    const limited = checkRateLimit(request, "member_gallery_interact", 60, 5 * 60 * 1000, sess.username);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const id = String(b.id || "").trim();
    const action = String(b.action || "").trim().toLowerCase();
    if (!id || !["like", "comment", "delete_comment"].includes(action)) {
      return json({ ok: false, error: "Invalid interaction request." }, 400);
    }
    const [row, profRow] = await Promise.all([
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'memberGallery'").first(),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'accountProfiles'").first()
    ]);
    const parsed = row ? safeJsonParse(row.value_json, []) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const profMap = profRow ? safeJsonParse(profRow.value_json, {}) : {};
    const idx = list.findIndex(x => x && x.id === id);
    if (idx === -1) return json({ ok: false, error: "Photo post not found." }, 404);
    const uname = String(sess.username || "").toLowerCase();
    const authorLabel = String(sess.label || sess.username || "Member").replace(/\s*\([^)]*\)\s*$/, "").trim().slice(0, 60);
    const authorAlliance = String((profMap && profMap[uname] && profMap[uname].alliance) || "").trim().slice(0, 12);
    const existing = list[idx];
    const nextList = list.slice();
    if (action === "like") {
      const curLikes = Array.isArray(existing.likes) ? existing.likes.map(u => String(u || "").toLowerCase()).filter(Boolean) : [];
      const hasLiked = curLikes.includes(uname);
      const nextLikes = hasLiked ? curLikes.filter(u => u !== uname) : [...curLikes, uname];
      const nextLikeMeta = (existing.likeMeta && typeof existing.likeMeta === "object" && !Array.isArray(existing.likeMeta)) ? Object.assign({}, existing.likeMeta) : {};
      if (hasLiked) delete nextLikeMeta[uname];
      else nextLikeMeta[uname] = { at: new Date().toISOString(), name: authorLabel, alliance: authorAlliance };
      nextList[idx] = Object.assign({}, existing, { likes: nextLikes, likeMeta: nextLikeMeta });
    } else if (action === "comment") {
      const text = String(b.text || "").trim().slice(0, 240);
      if (!text) return json({ ok: false, error: "Please write a comment first." }, 400);
      const curComments = Array.isArray(existing.comments) ? existing.comments.slice() : [];
      curComments.push({
        id: "c-" + Date.now() + "-" + randomHex(2),
        username: uname,
        author: authorLabel,
        alliance: authorAlliance,
        text,
        createdAt: new Date().toISOString().slice(0, 10),
        at: new Date().toISOString()
      });
      nextList[idx] = Object.assign({}, existing, { comments: curComments.slice(-50) });
    } else if (action === "delete_comment") {
      const cid = String(b.commentId || "").trim();
      if (!cid) return json({ ok: false, error: "Missing comment id." }, 400);
      const curComments = Array.isArray(existing.comments) ? existing.comments.slice() : [];
      const target = curComments.find(c => c && c.id === cid);
      if (!target) return json({ ok: false, error: "Comment not found." }, 404);
      const isCommentAuthor = String(target.username || "").toLowerCase() === uname;
      const isPhotoOwner = String(existing.ownerUsername || "").toLowerCase() === uname;
      if (!(isCommentAuthor || isPhotoOwner || sess.isOwner)) {
        return json({ ok: false, error: "Forbidden: you can only delete your own comment." }, 403);
      }
      nextList[idx] = Object.assign({}, existing, { comments: curComments.filter(c => c && c.id !== cid) });
    }
    const check = validateAndNormalizeKvValue("memberGallery", nextList);
    if (check.error) return json({ ok: false, error: check.error }, check.status || 400);
    await upsertKvStmt(env, "memberGallery", check.serialized).run();
    return json({ ok: true, item: check.val[idx], memberGallery: check.val });
  }

  if (path.startsWith("member/gallery/") && (method === "PUT" || method === "DELETE")) {
    const dec = safeDecodeParam(path.slice("member/gallery/".length));
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid gallery item id" }, 400);
    const id = dec.value;
    const limited = checkRateLimit(request, "member_gallery_edit", 30, 10 * 60 * 1000, sess.username);
    if (limited) return limited;
    const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'memberGallery'").first();
    const parsed = row ? safeJsonParse(row.value_json, []) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const idx = list.findIndex(x => x && x.id === id);
    if (idx === -1) return json({ ok: false, error: "Gallery entry not found" }, 404);
    const existing = list[idx];
    const uname = String(sess.username || "").toLowerCase();
    const ownerKey = String(existing.ownerUsername || "").toLowerCase();
    const isCardOwner = Boolean(ownerKey && ownerKey === uname);
    if (method === "DELETE") {
      if (!(isCardOwner || sess.isOwner)) return json({ ok: false, error: "Forbidden: you can only remove your own photo." }, 403);
      const nextList = list.filter(x => x && x.id !== id);
      if (existing.isCover && ownerKey) {
        const replacement = nextList.find(x => x && String(x.ownerUsername || "").toLowerCase() === ownerKey);
        if (replacement) replacement.isCover = true;
      }
      await upsertKvStmt(env, "memberGallery", JSON.stringify(nextList)).run();
      await cleanupUnreferencedR2Url(env, existing.img);
      return json({ ok: true, memberGallery: nextList });
    }
    if (!(isCardOwner || isStaff(sess))) return json({ ok: false, error: "Forbidden: you can only edit your own photo." }, 403);
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const name = String(b.name !== undefined ? b.name : existing.name).replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "").trim().slice(0, 60);
    const rawAl = String(b.alliance !== undefined ? b.alliance : (existing.alliance || "HAV")).trim().slice(0, 12);
    const alliance = rawAl.toUpperCase() === "SOA" ? "SoA" : (rawAl || "HAV");
    const description = String(b.description !== undefined ? b.description : (existing.description || "")).trim().slice(0, 320);
    const img = String(b.img !== undefined ? b.img : existing.img).trim();
    const setCover = b.isCover === true;
    if (!name || !img) return json({ ok: false, error: "Display name and picture are required." }, 400);
    const nextList = list.map((x, i) => {
      if (!x) return x;
      if (i === idx) {
        return Object.assign({}, existing, {
          name,
          alliance,
          description,
          img,
          isCover: setCover ? true : Boolean(existing.isCover),
          updatedAt: new Date().toISOString().slice(0, 10)
        });
      }
      if (setCover && ownerKey && String(x.ownerUsername || "").toLowerCase() === ownerKey) {
        return Object.assign({}, x, { isCover: false });
      }
      return x;
    });
    const check = validateAndNormalizeKvValue("memberGallery", nextList);
    if (check.error) return json({ ok: false, error: check.error }, check.status || 400);
    await upsertKvStmt(env, "memberGallery", check.serialized).run();
    if (existing.img && existing.img !== img) {
      await cleanupUnreferencedR2Url(env, existing.img);
    }
    return json({ ok: true, item: check.val[idx], memberGallery: check.val });
  }

  // Approve or Reject Pending Submission
  if (path.startsWith("admin/pending/") && (method === "POST" || method === "DELETE")) {
    const parts = path.split("/");
    const action = parts[3] || "";
    if (!((method === "POST" && action === "approve") || (method === "DELETE" && !action))) {
      return json({ ok: false, error: "Invalid pending queue action" }, 400);
    }
    const dec = safeDecodeParam(parts[2] || "");
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid submission id" }, 400);
    const id = dec.value;
    const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'pendingQueue'").first();
    const parsedQ = row ? safeJsonParse(row.value_json, []) : [];
    const queue = Array.isArray(parsedQ) ? parsedQ : [];
    const idx = queue.findIndex(it => it && it.id === id);
    if (idx === -1) return json({ ok: false, error: "Submission not found" }, 404);
    const item = queue[idx];
    if (!canApproveItem(sess, item)) return json({ ok: false, error: "Forbidden: missing " + item.permKey }, 403);

    const itemTitle = (item.payload && (item.payload.title || item.payload.clue || item.payload.q || item.payload.code || item.payload.name || item.payload.text)) || item.id;
    const buildHistoryStmt = async (decisionStatus) => {
      if (!item.submittedByUsername) return null;
      const histRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'memberSubHistory'").first();
      const parsedHist = histRow ? safeJsonParse(histRow.value_json, []) : [];
      const hist = Array.isArray(parsedHist) ? parsedHist.filter(h => h && h.id !== item.id) : [];
      hist.unshift({
        id: item.id,
        username: String(item.submittedByUsername).toLowerCase(),
        kind: item.kind,
        by: item.submittedByLabel || item.submittedBy || "Member",
        summary: String(itemTitle).slice(0, 90),
        status: decisionStatus,
        date: item.date || new Date().toISOString().slice(0, 10),
        decidedAt: Date.now()
      });
      return upsertKvStmt(env, "memberSubHistory", JSON.stringify(hist.slice(0, MEMBER_SUB_HISTORY_LIMIT)));
    };
    if (method === "POST" && action === "approve") {
      const b = await readJson(request);
      let targetKey = "";
      let targetSerialized = "";
      if (!b || !b.skipKvAppend) {
        targetKey = Object.prototype.hasOwnProperty.call(SUBMISSION_KIND_TO_KV_KEY, item.kind) ? SUBMISSION_KIND_TO_KV_KEY[item.kind] : "";
        if (targetKey) {
          const curRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = ?").bind(targetKey).first();
          const parsedArr = curRow ? safeJsonParse(curRow.value_json, null) : null;
          let arr;
          if (Array.isArray(parsedArr)) arr = parsedArr;
          else if (targetKey === "polls") arr = DEFAULT_POLLS.map(p => ({ id: p.id, q: p.q, opts: [...p.opts], votes: [...p.votes] }));
          else if (targetKey === "courtCases") arr = DEFAULT_COURT_CASES.map(c => Object.assign({}, c));
          else if (targetKey === "leaderboard") arr = DEFAULT_LEADERBOARD.map(l => Object.assign({}, l));
          else arr = [];
          if (item.kind === "video" || item.kind === "gallery" || item.kind === "giftcode" || item.kind === "news" || item.kind === "poll") arr.unshift(item.payload); else arr.push(item.payload);
          const checked = validateAndNormalizeKvValue(targetKey, arr);
          if (checked.error) return json({ ok: false, error: checked.error }, checked.status);
          targetSerialized = checked.serialized;
        }
      }
      queue.splice(idx, 1);
      const batchStmts = [
        upsertKvStmt(env, "pendingQueue", JSON.stringify(queue))
      ];
      if (targetKey && targetSerialized) {
        batchStmts.push(
          upsertKvStmt(env, targetKey, targetSerialized)
        );
      }
      const histStmt = await buildHistoryStmt("Approved");
      if (histStmt) batchStmts.push(histStmt);
      await env.DB.batch(batchStmts);
      await appendServerAudit(env, {
        actorUsername: sess.username,
        actorLabel: sess.label,
        actorRole: sess.roleTier,
        category: "content",
        action: `✅ Approved ${item.kind} submission`,
        targetSection: item.kind,
        targetItem: String(itemTitle).slice(0, 100),
        summary: `Pending → Live · From ${item.submittedBy || "member"}`
      });
      return json({ ok: true, approved: true });
    }
    queue.splice(idx, 1);
    const rejectStmts = [upsertKvStmt(env, "pendingQueue", JSON.stringify(queue))];
    const histStmt = await buildHistoryStmt("Rejected");
    if (histStmt) rejectStmts.push(histStmt);
    await env.DB.batch(rejectStmts);
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "delete",
      action: `✕ Rejected ${item.kind} submission`,
      targetSection: item.kind,
      targetItem: String(itemTitle).slice(0, 100),
      summary: `Pending → Rejected · From ${item.submittedBy || "member"}`
    });
    return json({ ok: true, rejected: true });
  }

  // Dedicated Atomic Recycle Bin Restore (Owner-only)
  if (path.startsWith("admin/trash/") && path.endsWith("/restore") && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid trash item id" }, 400);
    const id = dec.value;
    const binRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'trashBin'").first();
    const bin = binRow ? safeJsonParse(binRow.value_json, []) : [];
    const idx = Array.isArray(bin) ? bin.findIndex(t => t && t.id === id) : -1;
    if (idx === -1) return json({ ok: false, error: "Item not found in Recycle Bin" }, 404);
    const t = bin[idx];
    const targetKey = t.key === "warden" ? "hiddenWardens" : t.key;
    if (!canEditKvKey(sess, targetKey)) {
      return json({ ok: false, error: "Forbidden: missing permission to restore " + t.key }, 403);
    }

    const batchStmts = [];
    if (t.key === "warden") {
      const wid = t.item && t.item.id;
      const hwRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'hiddenWardens'").first();
      const hw = (hwRow ? safeJsonParse(hwRow.value_json, []) : []).filter(x => x !== wid);
      batchStmts.push(
        upsertKvStmt(env, "hiddenWardens", JSON.stringify(hw))
      );
      if (t.item && t.item.isCustom && t.item.data) {
        const cwRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'customWardens'").first();
        const cw = cwRow ? safeJsonParse(cwRow.value_json, []) : [];
        if (!cw.some(w => w && w.id === wid)) cw.push(t.item.data);
        batchStmts.push(
          upsertKvStmt(env, "customWardens", JSON.stringify(cw))
        );
      }
    } else if (t.key !== "trashBin" && ARRAY_CONTENT_KEYS.has(t.key)) {
      const curRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = ?").bind(t.key).first();
      const arr = curRow ? safeJsonParse(curRow.value_json, []) : [];
      const itemKey = extractItemKey(t.item);
      if (!itemKey || !arr.some(x => extractItemKey(x) === itemKey)) {
        arr.unshift(t.item);
      }
      const checked = validateAndNormalizeKvValue(t.key, arr);
      if (checked.error) return json({ ok: false, error: checked.error }, checked.status);
      batchStmts.push(
        upsertKvStmt(env, t.key, checked.serialized)
      );
    } else {
      return json({ ok: false, error: "Unsupported Recycle Bin section: " + t.key }, 400);
    }

    bin.splice(idx, 1);
    batchStmts.push(
      upsertKvStmt(env, "trashBin", JSON.stringify(bin))
    );
    await env.DB.batch(batchStmts);
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "undo",
      action: "♻️ Restored item from Recycle Bin",
      targetSection: t.key,
      targetItem: String(t.label || id).slice(0, 100),
      summary: `Trash → ${t.key} (originally deleted by ${t.by || "Admin"})`
    });
    return json({ ok: true, restored: t.label || id, trashCount: bin.length });
  }

  // Atomic Multi-Key Restore Batch (Owner-only: JSON Backup Import / Restore)
  if (path === "admin/restore-batch" && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const b = await readJson(request);
    if (!b || !b.kv || typeof b.kv !== "object" || Array.isArray(b.kv)) {
      return json({ ok: false, error: "Invalid kv payload" }, 400);
    }
    const reason = b.reason === "import" ? "import" : (b.reason === "snapshot" ? "snapshot" : "undo");
    const entries = Object.entries(b.kv).filter(([k]) => RESTORABLE_KV_KEYS.has(k));
    if (!entries.length) return json({ ok: false, error: "No valid restorable keys provided" }, 400);

    const stmts = [];
    const appliedKeys = [];
    for (const [k, rawVal] of entries) {
      const checked = validateAndNormalizeKvValue(k, rawVal);
      if (checked.error) return json({ ok: false, error: checked.error }, checked.status);
      stmts.push(
        upsertKvStmt(env, k, checked.serialized)
      );
      appliedKeys.push(k);
    }

    await env.DB.batch(stmts);
    const label = String(b.label || "").trim().slice(0, 100);
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: reason === "import" ? "config" : (reason === "snapshot" ? "snapshot" : "undo"),
      action: reason === "import" ? "📥 Imported JSON site backup" : (reason === "snapshot" ? "↩️ Restored Cloud Snapshot" : "↩️ Applied Undo/Redo batch"),
      targetSection: appliedKeys.slice(0, 4).join(", "),
      targetItem: label || `${appliedKeys.length} section(s)`,
      summary: `Atomic D1 write: ${appliedKeys.join(", ").slice(0, 220)}`
    });
    return json({ ok: true, restoredKeys: appliedKeys });
  }

  // Dedicated Cloud Snapshots Table Routes (Owner-only)
  if (path === "admin/snapshots" && method === "GET") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    try {
      const res = await env.DB.prepare(
        "SELECT id, label, created_by, LENGTH(payload_json) AS size_bytes, created_at FROM snapshots ORDER BY created_at DESC LIMIT ?"
      ).bind(SNAPSHOT_LIMIT).all();
      return json({
        ok: true,
        snapshots: (res && res.results || []).map(s => ({
          id: s.id,
          label: s.label,
          by: s.created_by,
          sizeBytes: Number(s.size_bytes || 0),
          ts: Number(s.created_at || 0),
          at: formatAuditUtc(s.created_at)
        }))
      });
    } catch (e) {
      return json({ ok: false, error: "Snapshots table not migrated yet. Run the D1 migration SQL." }, 503);
    }
  }

  if (path === "admin/snapshots" && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const snapLimited = checkRateLimit(request, "admin_snap_create", 10, 5 * 60 * 1000, sess.username);
    if (snapLimited) return snapLimited;
    const b = await readJson(request);
    const label = String((b && b.label) || "Manual Snapshot").trim().slice(0, 80) || "Manual Snapshot";
    const kvRows = await env.DB.prepare("SELECT key, value_json FROM site_kv").all();
    const payload = {};
    for (const r of (kvRows && kvRows.results) || []) {
      if (RESTORABLE_KV_KEYS.has(r.key)) {
        payload[r.key] = safeJsonParse(r.value_json, null);
      }
    }
    const serialized = JSON.stringify(payload);
    if (new TextEncoder().encode(serialized).length > MAX_SNAPSHOT_BYTES) {
      return json({ ok: false, error: "Snapshot exceeds 2 MB limit" }, 413);
    }
    const id = "sn-" + Date.now() + "-" + randomHex(2);
    const nowMs = Date.now();
    try {
      await env.DB.prepare(
        "INSERT INTO snapshots (id, label, created_by, payload_json, created_at) VALUES (?, ?, ?, ?, ?)"
      ).bind(id, label, sess.label, serialized, nowMs).run();
      await env.DB.prepare(
        `DELETE FROM snapshots WHERE id NOT IN (SELECT id FROM snapshots ORDER BY created_at DESC LIMIT ${SNAPSHOT_LIMIT})`
      ).run().catch(() => {});
    } catch (e) {
      return json({ ok: false, error: "Snapshots table not migrated yet. Run the D1 migration SQL." }, 503);
    }
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "snapshot",
      action: "📸 Saved Cloud Snapshot",
      targetSection: "snapshots",
      targetItem: label,
      summary: `${Object.keys(payload).length} sections · ${Math.round(serialized.length / 1024)} KB`
    });
    return json({ ok: true, snapshot: { id, label, by: sess.label, sizeBytes: serialized.length, ts: nowMs, at: formatAuditUtc(nowMs) } }, 201);
  }

  if (path.startsWith("admin/snapshots/") && path.endsWith("/restore") && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const snapResLimited = checkRateLimit(request, "admin_snap_restore", 5, 5 * 60 * 1000, sess.username);
    if (snapResLimited) return snapResLimited;
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid snapshot id" }, 400);
    const id = dec.value;
    let row = null;
    try {
      row = await env.DB.prepare("SELECT id, label, payload_json, created_at FROM snapshots WHERE id = ?").bind(id).first();
    } catch (e) {
      return json({ ok: false, error: "Snapshots table not migrated yet." }, 503);
    }
    if (!row) return json({ ok: false, error: "Snapshot not found" }, 404);
    const payload = safeJsonParse(row.payload_json, null);
    if (!payload || typeof payload !== "object") return json({ ok: false, error: "Corrupted snapshot payload" }, 500);

    const stmts = [];
    const restoredKeys = [];
    for (const [k, rawVal] of Object.entries(payload)) {
      if (!RESTORABLE_KV_KEYS.has(k) || rawVal === undefined) continue;
      const checked = validateAndNormalizeKvValue(k, rawVal);
      if (checked.error) continue;
      stmts.push(
        upsertKvStmt(env, k, checked.serialized)
      );
      restoredKeys.push(k);
    }
    if (!stmts.length) return json({ ok: false, error: "Snapshot contains no restorable sections" }, 400);
    await env.DB.batch(stmts);
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "snapshot",
      action: "↩️ Restored Cloud Snapshot",
      targetSection: "snapshots",
      targetItem: row.label,
      summary: `Restored ${restoredKeys.length} section(s) from ${formatAuditUtc(row.created_at)}`
    });
    return json({ ok: true, label: row.label, restoredKeys });
  }

  if (path.startsWith("admin/snapshots/") && method === "DELETE") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const snapDelLimited = checkRateLimit(request, "admin_snap_del", 15, 5 * 60 * 1000, sess.username);
    if (snapDelLimited) return snapDelLimited;
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid snapshot id" }, 400);
    const id = dec.value;
    try {
      const existing = await env.DB.prepare("SELECT label FROM snapshots WHERE id = ?").bind(id).first();
      if (!existing) return json({ ok: false, error: "Snapshot not found" }, 404);
      await env.DB.prepare("DELETE FROM snapshots WHERE id = ?").bind(id).run();
      await appendServerAudit(env, {
        actorUsername: sess.username,
        actorLabel: sess.label,
        actorRole: sess.roleTier,
        category: "snapshot",
        action: "🗑️ Deleted Cloud Snapshot",
        targetSection: "snapshots",
        targetItem: (existing && existing.label) || id,
        summary: "Removed snapshot from D1"
      });
      return json({ ok: true });
    } catch (e) {
      return json({ ok: false, error: "Snapshots table not migrated yet." }, 503);
    }
  }

  // Paginated, Filterable Owner Audit Log API (Tamper-Proof Read-Only)
  if (path === "admin/audit-logs" && method === "GET") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const auditLimited = checkRateLimit(request, "admin_audit_read", 60, 60 * 1000, sess.username);
    if (auditLimited) return auditLimited;
    const limit = Math.min(2000, Math.max(1, Number(url.searchParams.get("limit")) || 50));
    const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
    const actor = String(url.searchParams.get("actor") || "").trim();
    const category = String(url.searchParams.get("category") || "").trim().toLowerCase();
    const q = String(url.searchParams.get("q") || "").trim().toLowerCase();

    try {
      const where = [];
      const binds = [];
      if (actor && actor !== "all") {
        where.push("LOWER(actor_username) = LOWER(?)");
        binds.push(actor);
      }
      if (category && category !== "all") {
        where.push("category = ?");
        binds.push(category);
      }
      if (q) {
        const like = `%${q}%`;
        where.push("(LOWER(actor_username) LIKE ? OR LOWER(actor_label) LIKE ? OR LOWER(action) LIKE ? OR LOWER(target_section) LIKE ? OR LOWER(target_item) LIKE ? OR LOWER(summary) LIKE ?)");
        binds.push(like, like, like, like, like, like);
      }
      const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
      const [rowsRes, countRes, actorsRes, catRes] = await env.DB.batch([
        env.DB.prepare(`SELECT id, actor_username, actor_label, actor_role, category, action, target_section, target_item, summary, source, created_at FROM audit_logs ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).bind(...binds, limit, offset),
        env.DB.prepare(`SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`).bind(...binds),
        env.DB.prepare("SELECT actor_username, actor_label, COUNT(*) AS cnt FROM audit_logs GROUP BY LOWER(actor_username) ORDER BY cnt DESC LIMIT 30"),
        env.DB.prepare("SELECT category, COUNT(*) AS cnt FROM audit_logs GROUP BY category")
      ]);
      const logs = ((rowsRes && rowsRes.results) || []).map(mapAuditRow);
      const total = Number((countRes && countRes.results && countRes.results[0] && countRes.results[0].total) || 0);
      const actors = ((actorsRes && actorsRes.results) || []).map(a => ({ username: a.actor_username, label: a.actor_label, count: Number(a.cnt || 0) }));
      const categoryCounts = {};
      for (const c of (catRes && catRes.results) || []) categoryCounts[c.category] = Number(c.cnt || 0);
      return json({ ok: true, logs, total, limit, offset, actors, categoryCounts });
    } catch (e) {
      // Fallback for unmigrated D1 databases
      const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'auditLog'").first();
      const all = row ? safeJsonParse(row.value_json, []) : [];
      return json({ ok: true, logs: all.slice(offset, offset + limit), total: all.length, limit, offset, actors: [], categoryCounts: {}, fallback: true });
    }
  }

  // Append Client-Side Audit Log (for UI-only events without a dedicated server route)
  if (path === "admin/audit" && method === "POST") {
    if (!isStaff(sess)) return json({ ok: false, error: "Forbidden" }, 403);
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: b.type || "content",
      action: b.action || "",
      targetSection: b.section || "",
      targetItem: b.item || "",
      summary: b.detail || "",
      source: "client"
    });
    return json({ ok: true }, 201);
  }

  // Save any KV section (checks per-page permission, payload cap, schema, omarChannel lock, canDelete & trashBin protection)
  if (path.startsWith("admin/kv/") && method === "PUT") {
    const kvLimited = checkRateLimit(request, "admin_kv_write", 60, 60 * 1000, sess.username);
    if (kvLimited) return kvLimited;
    const decKey = safeDecodeParam(path.split("/")[2] || "");
    if (!decKey.ok || !decKey.value) return json({ ok: false, error: "Invalid config key" }, 400);
    const key = decKey.value;
    if (!Object.prototype.hasOwnProperty.call(KEY_PERMS, key)) return json({ ok: false, error: "Unknown or read-only config key" }, 400);
    if (!canEditKvKey(sess, key)) {
      const reqPerm = KEY_PERMS[key];
      return json({ ok: false, error: "Forbidden: missing " + (Array.isArray(reqPerm) ? reqPerm.join(" or ") : reqPerm) }, 403);
    }
    const body = await readJson(request);
    if (!body || !Object.prototype.hasOwnProperty.call(body, "value") || body.value === undefined) return json({ ok: false, error: "Missing value" }, 400);

    const checked = validateAndNormalizeKvValue(key, body.value);
    if (checked.error) return json({ ok: false, error: checked.error }, checked.status);
    const { val, serialized } = checked;

    let prevCount = null;
    if (ARRAY_CONTENT_KEYS.has(key)) {
      const existingRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = ?").bind(key).first();
      const existingVal = existingRow ? safeJsonParse(existingRow.value_json, []) : [];
      prevCount = Array.isArray(existingVal) ? existingVal.length : 0;
      const prevForCheck = key === "omarVideos"
        ? (Array.isArray(existingVal) ? existingVal.filter(v => v && !String(v.id || "").startsWith("yt-")) : [])
        : existingVal;
      const nextForCheck = key === "omarVideos"
        ? (Array.isArray(val) ? val.filter(v => v && !String(v.id || "").startsWith("yt-")) : [])
        : val;
      if (hasArrayDeletions(prevForCheck, nextForCheck) && !sess.isOwner) {
        return json({ ok: false, error: "Forbidden: Owner access required to delete items from " + key }, 403);
      }
    }

    await upsertKvStmt(env, key, serialized).run();

    if (key !== "trashBin") {
      const isDel = prevCount !== null && Array.isArray(val) && val.length < prevCount;
      const cat = key === "siteConfig" || key === "maintenance" || key === "announcement" ? "config" : (isDel ? "delete" : "content");
      const summary = prevCount !== null && Array.isArray(val)
        ? `${prevCount} → ${val.length} item(s)`
        : `${serialized.length} bytes updated`;
      await appendServerAudit(env, {
        actorUsername: sess.username,
        actorLabel: sess.label,
        actorRole: sess.roleTier,
        category: cat,
        action: isDel ? `🗑️ Removed item(s) in ${key}` : `💾 Updated ${key}`,
        targetSection: key,
        targetItem: key,
        summary
      });
    } else if (Array.isArray(val) && val.length === 0) {
      await appendServerAudit(env, {
        actorUsername: sess.username,
        actorLabel: sess.label,
        actorRole: sess.roleTier,
        category: "delete",
        action: "🗑️ Emptied Recycle Bin",
        targetSection: "trashBin",
        targetItem: "trashBin",
        summary: `${prevCount || 0} → 0 items`
      });
    }
    return json({ ok: true, key });
  }

  // Manage Accounts (Owner-only: simple Admin vs Member role management)
  if (path === "admin/admins" && method === "GET") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    let results = [];
    try {
      const q = await env.DB.prepare("SELECT username, label, is_owner, COALESCE(is_suspended, 0) AS is_suspended, role_tier, rank, perms_json, created_at FROM admins ORDER BY rank DESC, created_at ASC").all();
      results = q.results || [];
    } catch (e) {
      const q = await env.DB.prepare("SELECT username, label, is_owner, role_tier, rank, perms_json, created_at FROM admins ORDER BY rank DESC, created_at ASC").all();
      results = (q.results || []).map(r => Object.assign({}, r, { is_suspended: 0 }));
    }
    return json({ ok: true, admins: results.map(r => {
      const normTier = normalizeRoleTier(r.role_tier, Boolean(r.is_owner), r.rank);
      return {
        username: r.username,
        label: r.label,
        isOwner: Boolean(r.is_owner),
        isSuspended: Boolean(r.is_suspended),
        roleTier: normTier,
        rank: normTier === "owner" ? ROLE_RANKS.owner : (normTier === "admin" ? ROLE_RANKS.admin : ROLE_RANKS.member),
        perms: {}
      };
    }) });
  }

  if (path === "admin/admins" && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const acctLimited = checkRateLimit(request, "admin_acct_write", 20, 5 * 60 * 1000, sess.username);
    if (acctLimited) return acctLimited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const uname = String(b.username || "").trim();
    const lbl = String(b.label || uname).trim();
    const rawPass = String(b.pass || "");
    if (!uname || !rawPass) return json({ ok: false, error: "Username and password are required" }, 400);
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(uname)) return json({ ok: false, error: "Username must be 3–30 chars (letters, numbers, . _ -)." }, 400);
    if (rawPass.length < 8 || rawPass.length > 80) return json({ ok: false, error: "Password must be 8–80 characters" }, 400);
    const ownerUser = getConfiguredOwnerUsername(env, request).toLowerCase();
    if (ownerUser && uname.toLowerCase() === ownerUser) return json({ ok: false, error: "Cannot create account with owner username" }, 409);
    const dup = await env.DB.prepare("SELECT username FROM admins WHERE LOWER(username) = LOWER(?)").bind(uname).first();
    if (dup) return json({ ok: false, error: "Username already exists" }, 409);
    const targetTier = b.roleTier === "member" ? "member" : "admin";
    const targetRank = ROLE_RANKS[targetTier];
    const salt = randomHex(16);
    const hash = await hashPassword(salt, rawPass);
    try {
      await env.DB.prepare(
        "INSERT INTO admins (username, label, salt, pass_hash, pass_recovery, is_owner, is_suspended, role_tier, rank, perms_json) VALUES (?, ?, ?, ?, '', 0, 0, ?, ?, '{}')"
      ).bind(uname, lbl, salt, hash, targetTier, targetRank).run();
    } catch (e) {
      await env.DB.prepare(
        "INSERT INTO admins (username, label, salt, pass_hash, pass_recovery, is_owner, role_tier, rank, perms_json) VALUES (?, ?, ?, ?, '', 0, ?, ?, '{}')"
      ).bind(uname, lbl, salt, hash, targetTier, targetRank).run();
    }
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "admins",
      action: `➕ Created ${targetTier} account`,
      targetSection: "admins",
      targetItem: uname,
      summary: `Label: ${lbl} · Tier: ${targetTier}`
    });
    return json({ ok: true }, 201);
  }

  // Account Suspend / Unsuspend Toggle (Owner-only, never Owner or self, revokes active sessions)
  if (path.startsWith("admin/admins/") && path.endsWith("/suspend") && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const suspLimited = checkRateLimit(request, "admin_acct_write", 20, 5 * 60 * 1000, sess.username);
    if (suspLimited) return suspLimited;
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok) return json({ ok: false, error: "Invalid target username" }, 400);
    const target = dec.value;
    if (!target || target.toLowerCase() === sess.username.toLowerCase()) {
      return json({ ok: false, error: "Cannot suspend your own account" }, 403);
    }
    const ownerUser = getConfiguredOwnerUsername(env, request).toLowerCase();
    if (ownerUser && target.toLowerCase() === ownerUser) {
      return json({ ok: false, error: "Forbidden: cannot suspend the Owner" }, 403);
    }
    const existing = await getAdminRowByUsername(env, target);
    if (!existing) return json({ ok: false, error: "Account not found" }, 404);
    const curRank = existing.is_owner ? ROLE_RANKS.owner : Number(existing.rank || 40);
    if (existing.is_owner || sess.rank <= curRank) {
      return json({ ok: false, error: "Forbidden: target outranks or equals you" }, 403);
    }
    const b = await readJson(request);
    const nextSuspended = (b && typeof b.suspended === "boolean") ? b.suspended : !Boolean(existing.is_suspended);
    try {
      await env.DB.prepare("UPDATE admins SET is_suspended = ? WHERE LOWER(username) = LOWER(?) AND is_owner = 0")
        .bind(nextSuspended ? 1 : 0, target).run();
    } catch (e) {
      return json({ ok: false, error: "is_suspended column not migrated yet. Run the D1 migration SQL." }, 503);
    }
    let kicked = 0;
    if (nextSuspended) {
      const kRes = await env.DB.prepare("DELETE FROM sessions WHERE LOWER(username) = LOWER(?)").bind(target).run();
      kicked = (kRes && kRes.meta && kRes.meta.changes) || 0;
    }
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "admins",
      action: nextSuspended ? `⛔ Suspended account` : `✅ Unsuspended account`,
      targetSection: "admins",
      targetItem: existing.username,
      summary: nextSuspended ? `Active → Suspended (${kicked} session(s) revoked)` : "Suspended → Active"
    });
    return json({ ok: true, username: existing.username, isSuspended: nextSuspended, kicked });
  }

  if (path.startsWith("admin/admins/") && method === "PATCH") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const patchLimited = checkRateLimit(request, "admin_acct_write", 20, 5 * 60 * 1000, sess.username);
    if (patchLimited) return patchLimited;
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid target username" }, 400);
    const target = dec.value;
    if (target.toLowerCase() === sess.username.toLowerCase()) return json({ ok: false, error: "Cannot modify your own account" }, 403);
    const existing = await env.DB.prepare("SELECT is_owner, role_tier, rank FROM admins WHERE LOWER(username) = LOWER(?)").bind(target).first();
    if (!existing) return json({ ok: false, error: "Account not found" }, 404);
    if (existing.is_owner) return json({ ok: false, error: "Forbidden: cannot modify Owner" }, 403);
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    if (b.newPass) {
      const rawNew = String(b.newPass);
      if (rawNew.length < 8 || rawNew.length > 80) return json({ ok: false, error: "New password must be 8–80 characters" }, 400);
      const salt = randomHex(16);
      const hash = await hashPassword(salt, rawNew);
      await env.DB.prepare("UPDATE admins SET salt = ?, pass_hash = ?, pass_recovery = '' WHERE LOWER(username) = LOWER(?) AND is_owner = 0").bind(salt, hash, target).run();
      await env.DB.prepare("DELETE FROM sessions WHERE LOWER(username) = LOWER(?)").bind(target).run();
      await appendServerAudit(env, {
        actorUsername: sess.username,
        actorLabel: sess.label,
        actorRole: sess.roleTier,
        category: "admins",
        action: "🔑 Reset account password",
        targetSection: "admins",
        targetItem: target,
        summary: "PBKDF2 reset · All active sessions revoked"
      });
    }
    if (b.roleTier) {
      const nextTier = b.roleTier === "member" ? "member" : "admin";
      const nextRank = ROLE_RANKS[nextTier];
      await env.DB.prepare("UPDATE admins SET role_tier = ?, rank = ?, perms_json = '{}' WHERE LOWER(username) = LOWER(?) AND is_owner = 0").bind(nextTier, nextRank, target).run();
      await env.DB.prepare("UPDATE sessions SET role_tier = ?, rank = ?, perms_json = '{}' WHERE LOWER(username) = LOWER(?)").bind(nextTier, nextRank, target).run();
      await appendServerAudit(env, {
        actorUsername: sess.username,
        actorLabel: sess.label,
        actorRole: sess.roleTier,
        category: "admins",
        action: "🔄 Changed account role",
        targetSection: "admins",
        targetItem: target,
        summary: `${normalizeRoleTier(existing.role_tier, false, existing.rank)} → ${nextTier}`
      });
    }
    return json({ ok: true });
  }

  if (path.startsWith("admin/admins/") && method === "DELETE") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const delLimited = checkRateLimit(request, "admin_acct_write", 20, 5 * 60 * 1000, sess.username);
    if (delLimited) return delLimited;
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid target username" }, 400);
    const target = dec.value;
    if (target.toLowerCase() === sess.username.toLowerCase()) return json({ ok: false, error: "Cannot delete your own account" }, 403);
    const existing = await env.DB.prepare("SELECT is_owner, rank, role_tier FROM admins WHERE LOWER(username) = LOWER(?)").bind(target).first();
    if (!existing) return json({ ok: false, error: "Admin not found" }, 404);
    const curRank = existing.is_owner ? ROLE_RANKS.owner : Number(existing.rank || 40);
    if (existing.is_owner || sess.rank <= curRank) return json({ ok: false, error: "Forbidden: target outranks or equals you" }, 403);
    await env.DB.prepare("DELETE FROM admins WHERE LOWER(username) = LOWER(?) AND is_owner = 0").bind(target).run();
    await env.DB.prepare("DELETE FROM sessions WHERE LOWER(username) = LOWER(?)").bind(target).run();
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "delete",
      action: "🗑️ Deleted account",
      targetSection: "admins",
      targetItem: target,
      summary: `Previous role: ${existing.role_tier || "moderator"}`
    });
    return json({ ok: true });
  }

  // Active Sessions Overview (Owner-only)
  if (path === "admin/sessions" && method === "GET") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const nowMs = Date.now();
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(nowMs).run().catch(() => {});
    const { results } = await env.DB.prepare(
      "SELECT username, label, MAX(is_owner) AS is_owner, role_tier, MAX(rank) AS rank, COUNT(*) AS session_count, MAX(expires_at) AS latest_expiry FROM sessions WHERE expires_at >= ? GROUP BY LOWER(username) ORDER BY rank DESC, latest_expiry DESC"
    ).bind(nowMs).all();
    return json({
      ok: true,
      sessions: (results || []).map(r => ({
        username: r.username,
        label: r.label,
        isOwner: Boolean(r.is_owner),
        roleTier: r.role_tier || "member",
        rank: Number(r.rank || 10),
        sessionCount: Number(r.session_count || 1),
        latestExpiry: Number(r.latest_expiry || 0),
        isCurrentUser: r.username.toLowerCase() === sess.username.toLowerCase()
      }))
    });
  }

  // Instant Session Kick (Owner: kick all other sessions; Admin Manager: kick lower-rank admin)
  if (path === "admin/sessions/kick-all" && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const res = await env.DB.prepare("DELETE FROM sessions WHERE token != ?").bind(sess.token).run();
    const kicked = (res && res.meta && res.meta.changes) || 0;
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "auth",
      action: "🚪 Kicked all other active sessions",
      targetSection: "sessions",
      targetItem: "all",
      summary: `${kicked} session(s) forcibly signed out`
    });
    return json({ ok: true, kicked });
  }

  if (path.startsWith("admin/sessions/kick/") && method === "POST") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    const dec = safeDecodeParam(path.split("/")[3] || "");
    if (!dec.ok) return json({ ok: false, error: "Invalid target username" }, 400);
    const target = dec.value;
    if (!target || target.toLowerCase() === sess.username.toLowerCase()) return json({ ok: false, error: "Invalid target" }, 400);
    const ownerUser = getConfiguredOwnerUsername(env, request).toLowerCase();
    if (ownerUser && target.toLowerCase() === ownerUser) return json({ ok: false, error: "Forbidden: cannot kick owner" }, 403);
    const existing = await env.DB.prepare("SELECT is_owner, rank FROM admins WHERE LOWER(username) = LOWER(?)").bind(target).first();
    if (existing && (existing.is_owner || sess.rank <= Number(existing.rank || 40))) return json({ ok: false, error: "Forbidden: target outranks or equals you" }, 403);
    const res = await env.DB.prepare("DELETE FROM sessions WHERE LOWER(username) = LOWER(?)").bind(target).run();
    const kicked = (res && res.meta && res.meta.changes) || 0;
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "auth",
      action: "🚪 Force signed out user",
      targetSection: "sessions",
      targetItem: target,
      summary: `${kicked} active session(s) revoked`
    });
    return json({ ok: true, kicked });
  }

  // Approve / Dismiss VIP requests & Update Receipts
  if (path.startsWith("admin/vip-requests/") && method === "DELETE") {
    if (!isStaff(sess)) return json({ ok: false, error: "Forbidden" }, 403);
    const id = Number(path.split("/")[2]);
    if (!Number.isInteger(id) || id <= 0) return json({ ok: false, error: "Invalid request id" }, 400);
    await env.DB.prepare("DELETE FROM vip_requests WHERE id = ?").bind(id).run();
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "delete",
      action: "🗑️ Dismissed VIP request",
      targetSection: "vip_requests",
      targetItem: `#${id}`,
      summary: "Removed from VIP requests queue"
    });
    return json({ ok: true });
  }

  if (path.startsWith("admin/submissions/") && method === "PATCH") {
    if (!isStaff(sess)) return json({ ok: false, error: "Forbidden" }, 403);
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok || !dec.value) return json({ ok: false, error: "Invalid receipt code" }, 400);
    const code = dec.value.toUpperCase();
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const cur = await env.DB.prepare("SELECT status FROM submissions WHERE receipt_code = ?").bind(code).first();
    if (!cur) return json({ ok: false, error: "Receipt code not found" }, 404);
    const nextStatus = String(b.status || "Approved").trim().slice(0, 40) || "Approved";
    await env.DB.prepare("UPDATE submissions SET status = ? WHERE receipt_code = ?").bind(nextStatus, code).run();
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "content",
      action: "📋 Updated migration receipt",
      targetSection: "submissions",
      targetItem: code,
      summary: `${cur.status || "Pending review"} → ${nextStatus}`
    });
    return json({ ok: true });
  }

  // Upload Raster Image to Cloudflare R2 (posters, news, inline, wardens, game tiles)
  if (path === "admin/upload" && method === "POST") {
    if (!isStaff(sess)) return json({ ok: false, error: "Forbidden" }, 403);
    const uploadLimited = checkRateLimit(request, "admin_upload", 40, 5 * 60 * 1000, sess.username);
    if (uploadLimited) return uploadLimited;
    if (!env.MEDIA) return json({ ok: false, error: "R2 bucket MEDIA not bound" }, 503);
    let fd;
    try { fd = await request.formData(); } catch (e) { return json({ ok: false, error: "Invalid multipart form data" }, 400); }
    const file = fd.get("file");
    if (!file || typeof file === "string") return json({ ok: false, error: "No file uploaded" }, 400);
    const rawName = String(file.name || "").toLowerCase();
    const rawMime = String(file.type || "").toLowerCase();
    if (rawMime === "image/svg+xml" || rawName.endsWith(".svg")) {
      return json({ ok: false, error: "SVG uploads are blocked for security. Use PNG, JPG, WebP, or GIF." }, 400);
    }
    const allowedMime = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
    const ext = Object.prototype.hasOwnProperty.call(allowedMime, rawMime) ? allowedMime[rawMime] : "";
    if (!ext) return json({ ok: false, error: "Only JPG, PNG, WebP, or GIF images are allowed" }, 400);
    if (file.size <= 0) return json({ ok: false, error: "Uploaded file is empty" }, 400);
    if (file.size > 5 * 1024 * 1024) return json({ ok: false, error: "Image exceeds 5 MB limit" }, 413);
    const buf = await file.arrayBuffer();
    const u8 = new Uint8Array(buf);
    const isPng = u8.length >= 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47;
    const isJpg = u8.length >= 3 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff;
    const isGif = u8.length >= 6 && u8[0] === 0x47 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x38;
    const isWebp = u8.length >= 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 && u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50;
    const detectedMime = isPng ? "image/png" : (isJpg ? "image/jpeg" : (isGif ? "image/gif" : (isWebp ? "image/webp" : "")));
    if (!detectedMime) {
      return json({ ok: false, error: "Invalid raster image signature. Only real PNG, JPG, WebP, or GIF files are allowed." }, 400);
    }
    if (detectedMime !== rawMime) {
      return json({ ok: false, error: "Image content does not match declared file type." }, 400);
    }
    const safeFolders = new Set(["posters", "news", "inline", "wardens", "game", "media", "r4", "members"]);
    const reqFolder = String(fd.get("folder") || "posters").trim().toLowerCase();
    const folder = safeFolders.has(reqFolder) ? reqFolder : "posters";
    const key = `${folder}/${Date.now()}-${randomHex(4)}.${ext}`;
    await env.MEDIA.put(key, buf, { httpMetadata: { contentType: rawMime } });
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "content",
      action: `🖼️ Uploaded ${folder} image to R2`,
      targetSection: folder,
      targetItem: key,
      summary: `${Math.max(1, Math.round(file.size / 1024))} KB (${ext.toUpperCase()})`
    });
    return json({ ok: true, url: `/api/media/${key}`, key }, 201);
  }

  // Safe Orphan Cleanup for Replaced/Purged R2 Media (Owner-only)
  if (path.startsWith("admin/media/") && method === "DELETE") {
    if (!sess.isOwner) return json({ ok: false, error: "Forbidden: Owner only" }, 403);
    if (!env.MEDIA) return json({ ok: false, error: "R2 bucket MEDIA not bound" }, 503);
    let key = "";
    try { key = decodeURIComponent(path.slice(12)); } catch (e) { return json({ ok: false, error: "Invalid media key" }, 400); }
    if (!/^(posters|news|inline|wardens|game|media|r4|members)\/[A-Za-z0-9._-]+$/.test(key) || key.includes("..")) {
      return json({ ok: false, error: "Forbidden media path" }, 403);
    }
    const mediaUrl = `/api/media/${key}`;
    const refRows = await env.DB.prepare(
      "SELECT key, value_json FROM site_kv WHERE key IN ('galleryExtra','r4Gallery','memberGallery','newsArticles','liveImages','customWardens','gameEmojis','trashBin','pendingQueue','accountProfiles','boardPosts')"
    ).all();
    const rows = (refRows && refRows.results) || [];
    for (const r of rows) {
      if (r && typeof r.value_json === "string" && r.value_json.includes(mediaUrl)) {
        return json({ ok: true, deleted: false, reason: "still_referenced", key }, 200);
      }
    }
    await env.MEDIA.delete(key);
    await appendServerAudit(env, {
      actorUsername: sess.username,
      actorLabel: sess.label,
      actorRole: sess.roleTier,
      category: "delete",
      action: "🧹 Cleaned up orphaned R2 image",
      targetSection: key.split("/")[0] || "media",
      targetItem: key,
      summary: "Removed unreferenced R2 object"
    });
    return json({ ok: true, deleted: true, key }, 200);
  }

  return null;
}
