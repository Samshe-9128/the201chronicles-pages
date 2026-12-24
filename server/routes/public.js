// Cellblock 201 — Public Read, Media, State Sync & Community Submission Routes
import {
  APP_BUILD_ID,
  LOCKED_OMAR_CHANNEL_ID,
  SNAPSHOT_LIMIT,
  PENDING_QUEUE_LIMIT,
  MAX_KV_PAYLOAD_BYTES,
  ROLE_RANKS,
  DEFAULT_POLLS,
  DEFAULT_COURT_CASES,
  DEFAULT_LEADERBOARD,
  DEFAULT_DUCK_EATEN,
  DEFAULT_BOD_WHIPS
} from "../../config/api-config.js";
import {
  upsertKvStmt,
  getClientIp,
  checkRateLimit,
  formatAuditUtc,
  mapAuditRow,
  json,
  readJson,
  safeJsonParse,
  safeDecodeParam,
  sendDiscordStaffWebhook,
  filterAccountProfilesForViewer
} from "../db.js";
import {
  sha256Hex,
  randomHex,
  getSession,
  isStaff,
  can
} from "../auth.js";
import {
  sanitizeMemberPayload
} from "../validators.js";

export async function handlePublicRoutes({ request, env, url, path, method, waitUntil }) {
  if (path === "health" && method === "GET") {
    let kvStamp = "";
    if (env.DB) {
      try {
        const [rSt, rVr, rSb, rAd] = await env.DB.batch([
          env.DB.prepare("SELECT MAX(updated_at) AS ts, COUNT(*) AS cnt, COALESCE(SUM(LENGTH(value_json)), 0) AS sz FROM site_kv"),
          env.DB.prepare("SELECT COUNT(*) AS cnt, MAX(id) AS mx FROM vip_requests"),
          env.DB.prepare("SELECT COUNT(*) AS cnt, COALESCE(SUM(CASE WHEN status = 'Pending review' THEN 1 ELSE 0 END), 0) AS pnd, COALESCE(SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END), 0) AS app, MAX(created_at) AS ts FROM submissions"),
          env.DB.prepare("SELECT COUNT(*) AS cnt, COALESCE(SUM(LENGTH(perms_json) + rank), 0) AS sig FROM admins")
        ]);
        const st = rSt && rSt.results && rSt.results[0];
        const vr = rVr && rVr.results && rVr.results[0];
        const sb = rSb && rSb.results && rSb.results[0];
        const ad = rAd && rAd.results && rAd.results[0];
        const rawStamp = `${(st && st.ts) || ""}|${(st && st.cnt) || 0}:${(st && st.sz) || 0}|vr:${(vr && vr.cnt) || 0}:${(vr && vr.mx) || 0}|sb:${(sb && sb.cnt) || 0}:${(sb && sb.pnd) || 0}:${(sb && sb.app) || 0}:${(sb && sb.ts) || ""}|ad:${(ad && ad.cnt) || 0}:${(ad && ad.sig) || 0}`;
        kvStamp = (await sha256Hex(rawStamp)).slice(0, 16);
      } catch (e) {}
    }
    return json({ ok: true, server: 201, hasDB: Boolean(env.DB), hasR2: Boolean(env.MEDIA), buildId: APP_BUILD_ID, kvStamp, serverNow: Date.now() });
  }

  // Serve R2 uploaded media (strictly scoped to safe raster folders, no path traversal)
  if (path.startsWith("media/") && method === "GET") {
    if (!env.MEDIA) return json({ ok: false, error: "R2 bucket MEDIA not bound" }, 503);
    let key = "";
    try { key = decodeURIComponent(path.slice(6)); } catch (e) { return json({ ok: false, error: "Invalid media key" }, 400); }
    if (!/^(posters|news|inline|wardens|game|media|r4|members)\/[A-Za-z0-9._-]+$/.test(key) || key.includes("..")) {
      return json({ ok: false, error: "Forbidden media path" }, 403);
    }
    const obj = await env.MEDIA.get(key);
    if (!obj) return new Response("Not found", { status: 404 });
    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    const ext = (key.split(".").pop() || "").toLowerCase();
    const fallbackMime = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" }[ext] || "application/octet-stream";
    const ct = (headers.get("content-type") || "").toLowerCase();
    if (!/^image\/(jpeg|png|webp|gif)$/.test(ct)) {
      headers.set("content-type", fallbackMime);
    }
    headers.set("cache-control", "public, max-age=31536000, immutable");
    headers.set("x-content-type-options", "nosniff");
    return new Response(obj.body, { headers });
  }

  // Auto-fetch Omar's latest YouTube videos via free YouTube RSS feed (locked to @omartaw1)
  if (path === "omar-videos" && method === "GET") {
    const limited = checkRateLimit(request, "pub_omar_videos", 30, 5 * 60 * 1000);
    if (limited) return limited;
    const channelId = LOCKED_OMAR_CHANNEL_ID;
    try {
      const ytRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
        cf: { cacheTtl: 900 }
      });
      if (!ytRes.ok) return json({ ok: false, error: "YouTube feed returned " + ytRes.status }, 502);
      const xml = await ytRes.text();

      const videos = [];
      const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
      for (const ent of entries.slice(0, 9)) {
        const idM = ent.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
        const titleM = ent.match(/<title>([^<]+)<\/title>/);
        const pubM = ent.match(/<published>([^<]+)<\/published>/);
        if (idM) {
          const dt = pubM ? pubM[1].slice(0, 10) : "";
          videos.push({
            id: "yt-" + idM[1],
            youtubeId: idM[1],
            title: (titleM ? titleM[1] : "Omar Video").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">"),
            note: dt ? `Auto-synced from YouTube · ${dt}` : "Auto-synced from YouTube"
          });
        }
      }
      return json({ ok: true, channelId, videos });
    } catch (e) {
      return json({ ok: false, error: "YouTube feed fetch failed." }, 502);
    }
  }

  if (!env.DB) {
    return json({ ok: false, error: "D1 database binding DB is not configured." }, 503);
  }

  // 1. Public + Authenticated State Sync
  if (path === "state" && method === "GET") {
    const sess = await getSession(request, env);
    const staff = isStaff(sess);
    const wantVip = staff;
    const wantMig = staff;
    const stmts = [env.DB.prepare("SELECT key, value_json FROM site_kv")];
    if (wantVip) stmts.push(env.DB.prepare("SELECT id, name, alliance, note, created_at FROM vip_requests ORDER BY id DESC"));
    if (wantMig) stmts.push(env.DB.prepare("SELECT receipt_code, kind, name, info, body, status, created_at FROM submissions ORDER BY created_at DESC"));
    const batchRes = await env.DB.batch(stmts);
    const results = (batchRes[0] && batchRes[0].results) || [];
    const data = {};
    let rawPendingQueue = [];
    let rawSubHistory = [];
    for (const r of results) {
      if (r.key === "pollVoters" || r.key === "newsVoters" || r.key === "courtVoters" || r.key === "authThrottle") continue;
      if (r.key === "memberSubHistory") {
        const parsedHist = safeJsonParse(r.value_json, []);
        if (Array.isArray(parsedHist)) rawSubHistory = parsedHist;
        continue;
      }
      if (r.key === "roster" && !sess) continue;
      if ((r.key === "auditLog" || r.key === "snapshots" || r.key === "trashBin") && (!sess || !sess.isOwner)) continue;
      if (r.key === "pendingQueue") {
        const allQ = safeJsonParse(r.value_json, []);
        if (Array.isArray(allQ)) rawPendingQueue = allQ;
        if (!staff) continue;
        data.pendingQueue = rawPendingQueue;
        continue;
      }
      try {
        let parsedVal = JSON.parse(r.value_json);
        if (r.key === "accountProfiles") {
          parsedVal = filterAccountProfilesForViewer(parsedVal, sess);
        } else if (r.key === "siteConfig" && parsedVal && typeof parsedVal === "object" && (!sess || !sess.isOwner)) {
          parsedVal = Object.assign({}, parsedVal);
          delete parsedVal.memberPhotoLimit;
        }
        data[r.key] = parsedVal;
      } catch (e) {}
    }
    if (sess && sess.username) {
      const uname = sess.username.toLowerCase();
      const seenIds = new Set();
      const mySubs = [];
      for (const it of rawPendingQueue) {
        if (!it || String(it.submittedByUsername || "").toLowerCase() !== uname) continue;
        const sid = String(it.id || "");
        if (sid && seenIds.has(sid)) continue;
        if (sid) seenIds.add(sid);
        const p = it.payload || {};
        const summary = String(p.title || p.clue || p.q || p.code || p.name || p.text || it.kind || "Submission").slice(0, 90);
        mySubs.push({ id: sid, kind: it.kind || "item", by: sess.label, summary, status: "Pending", date: it.date || "" });
      }
      for (const h of rawSubHistory) {
        if (!h || String(h.username || "").toLowerCase() !== uname) continue;
        const sid = String(h.id || "");
        if (sid && seenIds.has(sid)) continue;
        if (sid) seenIds.add(sid);
        mySubs.push({ id: sid, kind: h.kind || "item", by: sess.label, summary: String(h.summary || h.kind || "Submission").slice(0, 90), status: h.status === "Approved" ? "Approved" : "Rejected", date: h.date || "" });
      }
      data.mySubmissions = mySubs.slice(0, 50);
    }
    let bIdx = 1;
    if (wantVip) {
      data.vipRequests = (batchRes[bIdx] && batchRes[bIdx].results) || [];
      bIdx++;
    }
    if (wantMig) {
      const map = {};
      for (const s of (batchRes[bIdx] && batchRes[bIdx].results) || []) map[s.receipt_code] = s;
      data.submissions = map;
    }
    // For Owner, hydrate lightweight snapshot metadata + latest 50 audit_logs from dedicated tables if migrated
    if (sess && sess.isOwner) {
      try {
        const snapRes = await env.DB.prepare("SELECT id, label, created_by, LENGTH(payload_json) AS size_bytes, created_at FROM snapshots ORDER BY created_at DESC LIMIT ?").bind(SNAPSHOT_LIMIT).all();
        if (snapRes && Array.isArray(snapRes.results)) {
          data.snapshots = snapRes.results.map(s => ({
            id: s.id,
            label: s.label,
            by: s.created_by,
            sizeBytes: Number(s.size_bytes || 0),
            ts: Number(s.created_at || 0),
            at: formatAuditUtc(s.created_at)
          }));
        }
      } catch (e) {}
      try {
        const logRes = await env.DB.prepare("SELECT id, actor_username, actor_label, actor_role, category, action, target_section, target_item, summary, source, created_at FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT 50").all();
        if (logRes && Array.isArray(logRes.results)) {
          data.auditLog = logRes.results.map(mapAuditRow);
        }
      } catch (e) {}
    }
    return json({ ok: true, state: data, session: sess ? { username: sess.username, label: sess.label, isOwner: sess.isOwner, roleTier: sess.roleTier, rank: sess.rank, perms: sess.perms } : null, serverNow: Date.now() });
  }


  // 3. Public Community Submissions (open for visitors, rate-limited)
  if (path === "public/vip-request" && method === "POST") {
    const limited = checkRateLimit(request, "pub_vip_req", 10, 10 * 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const name = String(b.name || "").trim().slice(0, 60);
    if (!name) return json({ ok: false, error: "Player name is required" }, 400);
    const alliance = String(b.alliance || "HAV").trim().slice(0, 12) || "HAV";
    const note = String(b.note || "").trim().slice(0, 1500);
    const res = await env.DB.prepare("INSERT INTO vip_requests (name, alliance, note) VALUES (?, ?, ?)").bind(name, alliance, note).run();
    return json({ ok: true, id: (res && res.meta && res.meta.last_row_id) || null }, 201);
  }

  // Auto-upsert player combat dossier directly into Tension's Roster (signed-in members/admins only; updates only changed fields)
  if (path === "public/roster-upsert" && method === "POST") {
    const sess = await getSession(request, env);
    if (!sess) return json({ ok: false, error: "Sign in as a Server 201 member to update Tension's Roster." }, 401);
    const limited = checkRateLimit(request, "pub_roster_upsert", 20, 10 * 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const playerId = String(b.playerId || "").trim().slice(0, 24);
    const name = String(b.name || "").trim().slice(0, 60);
    if (!name) return json({ ok: false, error: "In-Game Name is required" }, 400);
    const alliance = String(b.alliance || "HAV").trim().slice(0, 12) || "HAV";
    const hasShield = Object.prototype.hasOwnProperty.call(b, "shield") && String(b.shield || "").trim() !== "";
    const hasBomber = Object.prototype.hasOwnProperty.call(b, "bomber") && String(b.bomber || "").trim() !== "";
    const hasShooter = Object.prototype.hasOwnProperty.call(b, "shooter") && String(b.shooter || "").trim() !== "";
    const shield = hasShield ? String(b.shield).trim().slice(0, 24) : "Below FC 8";
    const bomber = hasBomber ? String(b.bomber).trim().slice(0, 24) : "Below FC 8";
    const shooter = hasShooter ? String(b.shooter).trim().slice(0, 24) : "Below FC 8";
    const t11 = String(b.t11 || "").trim().slice(0, 40);
    const troops = String(b.troops || "").trim().slice(0, 120);
    const heroes = String(b.heroes || "").trim().slice(0, 600);
    const power = String(b.power || "").trim().slice(0, 32);
    const updatedAt = String(b.updatedAt || new Date().toISOString().slice(0, 10)).slice(0, 24);

    const kvRow = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'roster'").first();
    let roster = [];
    if (kvRow && kvRow.value_json) {
      try { const parsed = JSON.parse(kvRow.value_json); if (Array.isArray(parsed)) roster = parsed; } catch (e) {}
    }

    const idx = roster.findIndex(r =>
      (playerId && r.playerId && String(r.playerId).trim().toLowerCase() === playerId.toLowerCase()) ||
      String(r.name || "").trim().toLowerCase() === name.toLowerCase()
    );

    const parseHeroes = (s) => String(s || "").split(/[,;|]/).map(x => x.trim()).filter(Boolean);
    const sessUserLower = String(sess.username || "").trim().toLowerCase();
    const sessLabelLower = String(sess.label || "").trim().toLowerCase();
    const sessBaseName = sessLabelLower.replace(/\s*\([^)]*\)\s*$/, "").trim();
    let status = "added", changes = [];
    if (idx < 0) {
      const entry = { playerId, name, alliance, t11, shield, bomber, shooter, troops, heroes, power: power || "Active", updatedAt, lastChanges: "New entry", ownerUsername: sessUserLower };
      roster.push(entry);
      changes = ["New entry"];
    } else {
      const cur = Object.assign({}, roster[idx]);
      const canEditAny = can(sess, "vipRoster");
      const curOwner = String(cur.ownerUsername || "").trim().toLowerCase();
      const curNameLower = String(cur.name || "").trim().toLowerCase();
      const isOwnRow = curOwner
        ? curOwner === sessUserLower
        : (curNameLower === sessUserLower || curNameLower === sessLabelLower || (sessBaseName && curNameLower === sessBaseName));
      if (!canEditAny && !isOwnRow) {
        return json({ ok: false, error: "Forbidden: you can only update your own roster dossier." }, 403);
      }
      if (!cur.ownerUsername && isOwnRow) cur.ownerUsername = sessUserLower;
      if (playerId && playerId !== String(cur.playerId || "")) { cur.playerId = playerId; changes.push(`ID: ${playerId}`); }
      if (name && name !== String(cur.name || "")) { changes.push(`Name: ${cur.name || "-"} → ${name}`); cur.name = name; }
      if (alliance && alliance !== String(cur.alliance || "")) { changes.push(`Alliance: ${cur.alliance || "-"} → ${alliance}`); cur.alliance = alliance; }
      const troopPairs = [
        ["shield", "Shield", hasShield ? shield : ""],
        ["bomber", "Bomber", hasBomber ? bomber : ""],
        ["shooter", "Shooter", hasShooter ? shooter : ""]
      ];
      let perTroopChanged = false;
      troopPairs.forEach(([k, lbl, val]) => {
        if (val && val !== String(cur[k] || "")) {
          changes.push(`${lbl}: ${cur[k] || "Unset"} → ${val}`);
          cur[k] = val;
          perTroopChanged = true;
        }
      });
      if (power && power !== "Active" && power !== String(cur.power || "")) {
        changes.push(`Power: ${cur.power || "-"} → ${power}`);
        cur.power = power;
      } else if (!cur.power) {
        cur.power = power || "Active";
      }
      if (Object.prototype.hasOwnProperty.call(b, "heroes")) {
        const oldH = parseHeroes(cur.heroes), newH = parseHeroes(heroes);
        const oldSet = new Set(oldH.map(h => h.toLowerCase()));
        const newSet = new Set(newH.map(h => h.toLowerCase()));
        const addedH = newH.filter(h => !oldSet.has(h.toLowerCase()));
        const removedH = oldH.filter(h => !newSet.has(h.toLowerCase()));
        if (addedH.length || removedH.length) {
          const parts = [];
          if (addedH.length) parts.push(`+${addedH.join(", ")}`);
          if (removedH.length) parts.push(`-${removedH.join(", ")}`);
          changes.push(`4★+ SSR (${parts.join(" / ")})`);
          cur.heroes = newH.join(", ");
        }
      }
      if (t11 && t11 !== String(cur.t11 || "")) {
        if (!perTroopChanged) changes.push(`T11: ${cur.t11 || "-"} → ${t11}`);
        cur.t11 = t11;
      }
      if (troops && troops !== String(cur.troops || "")) {
        if (!perTroopChanged) changes.push(`Troops updated`);
        cur.troops = troops;
      }
      if (!changes.length) {
        status = "unchanged";
      } else {
        status = "updated";
        cur.updatedAt = updatedAt;
        cur.lastChanges = changes.join("; ").slice(0, 300);
        roster[idx] = cur;
      }
    }

    if (status !== "unchanged") {
      const serializedRoster = JSON.stringify(roster);
      if (new TextEncoder().encode(serializedRoster).length > MAX_KV_PAYLOAD_BYTES) {
        return json({ ok: false, error: `Roster exceeds ${Math.round(MAX_KV_PAYLOAD_BYTES / 1024)} KB storage limit.` }, 413);
      }
      await upsertKvStmt(env, "roster", serializedRoster).run();
    }
    return json({ ok: true, status, changes, total: roster.length }, status === "added" ? 201 : 200);
  }

  if (path === "public/submissions" && method === "POST") {
    const limited = checkRateLimit(request, "pub_sub", 10, 10 * 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const name = String(b.name || "").trim().slice(0, 60);
    if (!name) return json({ ok: false, error: "Player name is required" }, 400);
    const kind = String(b.kind || "Migration").trim().slice(0, 40) || "Migration";
    const info = String(b.info || "").trim().slice(0, 120);
    const body = String(b.body || "").trim().slice(0, 800);
    const code = "201-" + randomHex(3).toUpperCase();
    await env.DB.prepare(
      "INSERT INTO submissions (receipt_code, kind, name, info, body, status) VALUES (?, ?, ?, ?, ?, 'Pending review')"
    ).bind(code, kind, name, info, body).run();
    const isAbuse = /\[ABUSE\]/i.test(kind) || /\[ABUSE\]/i.test(info) || /\[ABUSE\]/i.test(body);
    const isBug = !isAbuse && (/\[BUG\]/i.test(kind) || /\[BUG\]/i.test(info) || /\[BUG\]/i.test(body));
    sendDiscordStaffWebhook(env, {
      title: isAbuse ? `🚨 Abuse Report · ${code}` : (isBug ? `🐛 Bug Report · ${code}` : `📩 New ${kind} · ${code}`),
      color: isAbuse ? 0xfb7185 : (isBug ? 0xf5c451 : 0x36d6a0),
      fields: [
        { name: "From", value: name, inline: true },
        { name: "Receipt", value: code, inline: true },
        { name: "Target / Info", value: info || "—", inline: false },
        { name: "Details", value: body || "—", inline: false }
      ],
      footer: "Cellblock 201 · Staff Inbox"
    }, waitUntil);
    return json({ ok: true, code, status: "Pending review" }, 201);
  }

  if (path.startsWith("public/submissions/") && method === "GET") {
    const dec = safeDecodeParam(path.split("/")[2] || "");
    if (!dec.ok) return json({ ok: false, error: "Invalid receipt code" }, 400);
    const code = dec.value.toUpperCase();
    const row = await env.DB.prepare("SELECT receipt_code, kind, name, info, status, created_at FROM submissions WHERE receipt_code = ?").bind(code).first();
    if (!row) return json({ ok: false, error: "Not found" }, 404);
    return json({ ok: true, submission: row });
  }

  if (path === "public/score" && method === "POST") {
    const limited = checkRateLimit(request, "pub_score", 6, 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const cleanStr = (v, max) => String(v || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
    const game = cleanStr(b.game, 30);
    const score = cleanStr(b.score, 30);
    if (!score) return json({ ok: false, error: "Score is required" }, 400);
    // Validate against real arcade games & plausible score bounds to prevent DevTools score spoofing
    let validScore = false;
    if (game === "Hero Memory Match") {
      const m = score.match(/^(\d{1,3}) moves$/);
      if (m) { const n = Number(m[1]); validScore = n >= 6 && n <= 200; }
    } else if (game === "Server 201 Trivia") {
      const m = score.match(/^(\d{1,3})\/(\d{1,3})$/);
      if (m) { const s = Number(m[1]), t = Number(m[2]); validScore = t >= 1 && t <= 100 && s >= 0 && s <= t; }
    } else if (game === "Whack-a-Inmate") {
      const m = score.match(/^(\d{1,3}) hits$/);
      if (m) { const n = Number(m[1]); validScore = n >= 1 && n <= 120; }
    }
    if (!validScore) return json({ ok: false, error: "Invalid arcade score submission." }, 400);
    const name = cleanStr(b.name, 40) || "Inmate";
    const alliance = cleanStr(b.alliance, 8) || "201";
    const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'leaderboard'").first();
    const parsedBoard = row ? safeJsonParse(row.value_json, null) : null;
    const board = Array.isArray(parsedBoard) ? parsedBoard : DEFAULT_LEADERBOARD.map(item => Object.assign({}, item));
    const top = board[0];
    if (top && top.name === name && top.game === game && top.score === score) {
      return json({ ok: true, leaderboard: board.slice(0, 20) }, 200);
    }
    board.unshift({
      name,
      alliance,
      game,
      score,
      date: new Date().toISOString().slice(0, 10)
    });
    const trimmed = board.slice(0, 20);
    await upsertKvStmt(env, "leaderboard", JSON.stringify(trimmed)).run();
    return json({ ok: true, leaderboard: trimmed }, 201);
  }

  if (path === "public/news-interact" && method === "POST") {
    const limited = checkRateLimit(request, "pub_news", 30, 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const id = String(b.id || "").trim().slice(0, 60);
    if (!id || !/^[A-Za-z0-9._-]{2,60}$/.test(id) || id === "__proto__" || id === "constructor" || id === "prototype") {
      return json({ ok: false, error: "Invalid article id" }, 400);
    }

    const [artRow, metaRow, voterRow] = await env.DB.batch([
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'newsArticles'"),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'newsMeta'"),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'newsVoters'")
    ]);
    const artVal = artRow && artRow.results && artRow.results[0] ? safeJsonParse(artRow.results[0].value_json, null) : null;
    if (Array.isArray(artVal) && artVal.length > 0 && !artVal.some(a => a && a.id === id)) {
      return json({ ok: false, error: "Article not found" }, 404);
    }

    const parsedMeta = metaRow && metaRow.results && metaRow.results[0] ? safeJsonParse(metaRow.results[0].value_json, {}) : {};
    const meta = (parsedMeta && typeof parsedMeta === "object" && !Array.isArray(parsedMeta)) ? parsedMeta : {};
    if (!Object.prototype.hasOwnProperty.call(meta, id) || !meta[id] || typeof meta[id] !== "object") {
      meta[id] = { reactions: {}, notes: [] };
    }

    if (b.action === "react") {
      const allowed = ["❤️", "😂", "🔥", "👏", "😈", "💀", "🫡"];
      const emoji = String(b.emoji || "");
      if (!allowed.includes(emoji)) return json({ ok: false, error: "Invalid reaction" }, 400);
      const sess = await getSession(request, env);
      const voterId = sess ? `u:${sess.username.toLowerCase()}` : `ip:${getClientIp(request)}`;
      const vKey = `${id}:${emoji}`;
      const voterHash = (await sha256Hex(`${vKey}:${voterId}`)).slice(0, 16);
      const parsedVoters = voterRow && voterRow.results && voterRow.results[0] ? safeJsonParse(voterRow.results[0].value_json, {}) : {};
      const voters = (parsedVoters && typeof parsedVoters === "object" && !Array.isArray(parsedVoters)) ? parsedVoters : {};
      const list = (Object.prototype.hasOwnProperty.call(voters, vKey) && Array.isArray(voters[vKey])) ? voters[vKey] : [];
      const idx = list.indexOf(voterHash);
      const wantRemove = b.delta === -1;

      meta[id].reactions = meta[id].reactions || {};
      let changed = false;
      if (wantRemove) {
        if (idx >= 0) {
          list.splice(idx, 1);
          meta[id].reactions[emoji] = Math.max(0, Number(meta[id].reactions[emoji] || 0) - 1);
          changed = true;
        }
      } else {
        if (idx === -1) {
          list.unshift(voterHash);
          voters[vKey] = list.slice(0, 500);
          meta[id].reactions[emoji] = Math.max(0, Number(meta[id].reactions[emoji] || 0)) + 1;
          changed = true;
        }
      }
      if (changed) {
        voters[vKey] = list.slice(0, 500);
        await env.DB.batch([
          upsertKvStmt(env, "newsMeta", JSON.stringify(meta)),
          upsertKvStmt(env, "newsVoters", JSON.stringify(voters))
        ]);
      }
      return json({ ok: true, newsMeta: meta }, 200);
    } else if (b.action === "note") {
      const noteLimited = checkRateLimit(request, "pub_news_note", 5, 5 * 60 * 1000);
      if (noteLimited) return noteLimited;
      const text = String(b.text || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 420);
      if (!text) return json({ ok: false, error: "Note cannot be empty" }, 400);
      const author = String(b.author || "Anonymous Inmate").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s*\((?:owner|admin|staff|member|r4|r5)\)\s*$/i, "").trim().slice(0, 48) || "Anonymous Inmate";
      const alliance = String(b.alliance || "201").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 12);
      meta[id].notes = meta[id].notes || [];
      const normText = text.toLowerCase();
      const isDup = meta[id].notes.slice(0, 15).some(n => n && String(n.author || "").toLowerCase() === author.toLowerCase() && String(n.text || "").trim().toLowerCase() === normText);
      if (isDup) return json({ ok: false, error: "Duplicate note already posted." }, 409);
      meta[id].notes.unshift({
        id: "n-" + Date.now() + "-" + randomHex(2),
        author,
        alliance,
        text,
        date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      });
      meta[id].notes = meta[id].notes.slice(0, 60);
      await upsertKvStmt(env, "newsMeta", JSON.stringify(meta)).run();
      return json({ ok: true, newsMeta: meta }, 200);
    }
    return json({ ok: false, error: "Invalid action" }, 400);
  }

  if (path === "public/poll-vote" && method === "POST") {
    const limited = checkRateLimit(request, "pub_poll", 30, 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const pollId = String(b.pollId || "").trim().slice(0, 60);
    const optionIndex = Number(b.optionIndex);
    if (!pollId || pollId === "__proto__" || pollId === "constructor" || pollId === "prototype" || !Number.isInteger(optionIndex) || optionIndex < 0) return json({ ok: false, error: "Invalid vote" }, 400);

    const [pollsRes, votersRes] = await env.DB.batch([
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'polls'"),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'pollVoters'")
    ]);
    const rawPolls = pollsRes && pollsRes.results && pollsRes.results[0] ? safeJsonParse(pollsRes.results[0].value_json, null) : null;
    const polls = Array.isArray(rawPolls) ? rawPolls : DEFAULT_POLLS.map(p => ({ id: p.id, q: p.q, opts: [...p.opts], votes: [...p.votes] }));
    const poll = Array.isArray(polls) ? polls.find(p => p && p.id === pollId) : null;
    if (!poll || !Array.isArray(poll.opts) || optionIndex >= poll.opts.length) return json({ ok: false, error: "Poll not found" }, 404);
    if (poll.expiresAt && Number(poll.expiresAt) > 0 && Date.now() >= Number(poll.expiresAt)) {
      return json({ ok: false, error: "This poll has ended.", polls }, 400);
    }

    const sess = await getSession(request, env);
    const voterId = sess ? `u:${sess.username.toLowerCase()}` : `ip:${getClientIp(request)}`;
    const voterHash = (await sha256Hex(`${pollId}:${voterId}`)).slice(0, 16);
    const parsedVoters = votersRes && votersRes.results && votersRes.results[0] ? safeJsonParse(votersRes.results[0].value_json, {}) : {};
    const allVoters = (parsedVoters && typeof parsedVoters === "object" && !Array.isArray(parsedVoters)) ? parsedVoters : {};
    const pollMap = (Object.prototype.hasOwnProperty.call(allVoters, pollId) && allVoters[pollId] && typeof allVoters[pollId] === "object" && !Array.isArray(allVoters[pollId])) ? allVoters[pollId] : {};
    const recordedPrev = pollMap[voterHash];

    const rawVotes = Array.isArray(poll.votes) ? poll.votes : [];
    poll.votes = poll.opts.map((_, i) => Math.max(0, Number(rawVotes[i] || 0)));
    if (recordedPrev === optionIndex) {
      return json({ ok: true, polls }, 200);
    }
    if (Number.isInteger(recordedPrev) && recordedPrev >= 0 && recordedPrev < poll.votes.length && poll.votes[recordedPrev] > 0) {
      poll.votes[recordedPrev] -= 1;
    }
    poll.votes[optionIndex] += 1;
    pollMap[voterHash] = optionIndex;
    const keys = Object.keys(pollMap);
    if (keys.length > 1000) {
      for (const oldKey of keys.slice(0, keys.length - 1000)) delete pollMap[oldKey];
    }
    allVoters[pollId] = pollMap;

    await env.DB.batch([
      upsertKvStmt(env, "polls", JSON.stringify(polls)),
      upsertKvStmt(env, "pollVoters", JSON.stringify(allVoters))
    ]);
    return json({ ok: true, polls }, 200);
  }

  if (path === "public/court-vote" && method === "POST") {
    const limited = checkRateLimit(request, "pub_court", 20, 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const caseId = String(b.caseId || "").trim().slice(0, 60);
    const verdict = b.verdict === "guilty" ? "guilty" : (b.verdict === "innocent" ? "innocent" : "");
    if (!caseId || caseId === "__proto__" || caseId === "constructor" || caseId === "prototype" || !verdict) return json({ ok: false, error: "Invalid vote" }, 400);
    const [casesRes, votersRes] = await env.DB.batch([
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'courtCases'"),
      env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'courtVoters'")
    ]);
    const rawCases = casesRes && casesRes.results && casesRes.results[0] ? safeJsonParse(casesRes.results[0].value_json, null) : null;
    const cases = Array.isArray(rawCases) ? rawCases : DEFAULT_COURT_CASES.map(c => Object.assign({}, c));
    const target = Array.isArray(cases) ? cases.find(c => c && c.id === caseId) : null;
    if (!target) return json({ ok: false, error: "Case not found" }, 404);
    const sess = await getSession(request, env);
    const voterId = sess ? `u:${sess.username.toLowerCase()}` : `ip:${getClientIp(request)}`;
    const voterHash = (await sha256Hex(`${caseId}:${voterId}`)).slice(0, 16);
    const parsedVoters = votersRes && votersRes.results && votersRes.results[0] ? safeJsonParse(votersRes.results[0].value_json, {}) : {};
    const allVoters = (parsedVoters && typeof parsedVoters === "object" && !Array.isArray(parsedVoters)) ? parsedVoters : {};
    const caseMap = (Object.prototype.hasOwnProperty.call(allVoters, caseId) && allVoters[caseId] && typeof allVoters[caseId] === "object" && !Array.isArray(allVoters[caseId])) ? allVoters[caseId] : {};
    const prevVerdict = caseMap[voterHash];
    if (prevVerdict === verdict) {
      return json({ ok: true, courtCases: cases }, 200);
    }
    if ((prevVerdict === "guilty" || prevVerdict === "innocent") && Number(target[prevVerdict] || 0) > 0) {
      target[prevVerdict] = Number(target[prevVerdict]) - 1;
    }
    target[verdict] = Math.max(0, Number(target[verdict] || 0)) + 1;
    caseMap[voterHash] = verdict;
    const keys = Object.keys(caseMap);
    if (keys.length > 1000) {
      for (const oldKey of keys.slice(0, keys.length - 1000)) delete caseMap[oldKey];
    }
    allVoters[caseId] = caseMap;
    await env.DB.batch([
      upsertKvStmt(env, "courtCases", JSON.stringify(cases)),
      upsertKvStmt(env, "courtVoters", JSON.stringify(allVoters))
    ]);
    return json({ ok: true, courtCases: cases }, 200);
  }

  if (path === "public/fun-hit" && method === "POST") {
    const limited = checkRateLimit(request, "pub_fun_hit", 25, 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b) return json({ ok: false, error: "Invalid JSON" }, 400);
    const key = b.target === "duck" ? "duckEaten" : (b.target === "bod" ? "bodWhips" : "");
    if (!key) return json({ ok: false, error: "Invalid target" }, 400);
    const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = ?").bind(key).first();
    const defaultCount = key === "duckEaten" ? DEFAULT_DUCK_EATEN : DEFAULT_BOD_WHIPS;
    const next = Math.max(0, Number(row ? safeJsonParse(row.value_json, defaultCount) : defaultCount)) + 1;
    await upsertKvStmt(env, key, JSON.stringify(next)).run();
    return json({ ok: true, key, count: next }, 200);
  }

  if (path === "public/fun-suggest" && method === "POST") {
    const limited = checkRateLimit(request, "pub_suggest", 10, 10 * 60 * 1000);
    if (limited) return limited;
    const b = await readJson(request);
    if (!b || !b.payload) return json({ ok: false, error: "Invalid JSON" }, 400);
    const kind = b.kind === "riddle" ? "riddle" : (b.kind === "court" ? "court" : "");
    if (!kind) return json({ ok: false, error: "Sign in required for this submission type" }, 401);
    const author = String(b.author || b.payload.author || "Visitor").trim().slice(0, 40) || "Visitor";
    const { payload: cleanPayload, error: valErr } = sanitizeMemberPayload(kind, Object.assign({}, b.payload, { author }), author);
    if (valErr) return json({ ok: false, error: valErr }, 400);
    const row = await env.DB.prepare("SELECT value_json FROM site_kv WHERE key = 'pendingQueue'").first();
    const parsedQ = row ? safeJsonParse(row.value_json, []) : [];
    const queue = Array.isArray(parsedQ) ? parsedQ : [];
    const item = {
      id: "pq-" + Date.now() + "-" + randomHex(2),
      kind,
      permKey: kind === "riddle" ? "riddles" : "games",
      submittedBy: `${author} (Visitor)`,
      date: new Date().toISOString().slice(0, 10),
      payload: cleanPayload
    };
    queue.unshift(item);
    await upsertKvStmt(env, "pendingQueue", JSON.stringify(queue.slice(0, PENDING_QUEUE_LIMIT))).run();
    return json({ ok: true, item }, 201);
  }

  return null;
}
