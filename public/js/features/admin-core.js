// Cellblock 201 — Admin Inline Editors, RBAC Permissions, Queue/Audit & Entity CRUD Modals
function applyLiveSpriteImages() {
  const xmas = typeof isChristmasThemeActive === "function" && isChristmasThemeActive();
  const dImg = document.querySelector("#roaming-duck img");
  const bImg = document.querySelector("#bod-flyby img");
  const duckSrc = xmas ? eImg("sprite-ducky-xmas", "./assets/ducky-xmas.png") : eImg("sprite-ducky", "./assets/ducky.png");
  const bodSrc = xmas ? eImg("sprite-bod-xmas", "./assets/bod-xmas.jpg") : eImg("sprite-bod", "./assets/bod.jpg");
  if (dImg && dImg.getAttribute("src") !== duckSrc) dImg.setAttribute("src", duckSrc);
  if (bImg && bImg.getAttribute("src") !== bodSrc) bImg.setAttribute("src", bodSrc);
}

function getAlliances() {
  const all = [...ALLIANCES, ...(state.customAlliances || [])];
  return all.map(a => { const m = Object.assign({}, a, (state.allianceEdits && state.allianceEdits[a.code]) || {}); m.img = eImg("alliance-" + a.code, m.img || "./assets/hav-mascot.jpg"); return m; });
}
function getWardens() {
  const hidden = new Set(state.hiddenWardens || []);
  const all = [...WARDENS, ...(state.customWardens || [])].filter(w => !hidden.has(w.id));
  return all.map(w => { const m = Object.assign({}, w, (state.wardenEdits && state.wardenEdits[w.id]) || {}); m.img = eImg("warden-" + w.id, m.img || "./assets/hav-mascot.jpg"); return m; });
}
function getAdminTier(adm) {
  if (!adm) return "guest";
  if (adm.isOwner || adm.roleTier === "owner") return "owner";
  if (adm.roleTier === "member") return "member";
  if (adm.roleTier === "admin" || adm.roleTier === "coadmin" || adm.roleTier === "moderator" || Number(adm.rank || 0) >= 40) return "admin";
  return "member";
}
function getAdminRank(adm) {
  if (!adm) return 0;
  const tier = getAdminTier(adm);
  if (tier === "owner") return 100;
  if (tier === "admin") return 50;
  if (tier === "member") return 10;
  return 0;
}
function getActiveAdmin() {
  if (!state.vipUser || !state.vipUser.adminUsername) return null;
  const list = state.admins || [];
  const found = list.find(a => a && a.username && a.username.toLowerCase() === String(state.vipUser.adminUsername).toLowerCase()) || null;
  if (found) {
    const tier = getAdminTier(found);
    if (tier !== "owner" && tier !== "admin") return null;
    return found;
  }
  if (state.vipUser.isOwner || state.vipUser.isAdmin) {
    const tier = getAdminTier(state.vipUser);
    if (tier === "owner" || tier === "admin") {
      return {
        username: state.vipUser.adminUsername,
        label: state.vipUser.name || state.vipUser.adminUsername,
        isOwner: Boolean(state.vipUser.isOwner),
        roleTier: tier,
        rank: Number(state.vipUser.rank || (tier === "owner" ? 100 : 50)),
        perms: state.vipUser.perms || {}
      };
    }
  }
  return null;
}
function isSamAdmin() { return Boolean(getActiveAdmin()); }
function isOwner() {
  const adm = getActiveAdmin();
  return Boolean(adm && getAdminTier(adm) === "owner");
}
function hasPerm(permKey) {
  const adm = getActiveAdmin();
  if (!adm) return false;
  if (getAdminTier(adm) === "owner") return true;
  if (permKey === "canDelete" || permKey === "manageAdmins" || permKey === "siteEditor" || permKey === "ownerOnly") return false;
  return true;
}

function isLoggedIn() {
  return Boolean(state.vipUser && state.vipUser.name);
}
function getVisiblePendingCount() {
  if (!isSamAdmin()) return 0;
  let count = (state.pendingQueue || []).length;
  count += (state.vipRequests || []).length;
  count += Object.values(state.submissions || {}).filter(s => s.status === "Pending review").length;
  return count;
}
function getPendingCount() {
  return getVisiblePendingCount();
}
function submitToQueue(kind, payload, permKey, directPublishFn) {
  const guestAllowed = kind === "riddle" || kind === "court";
  if (!isLoggedIn() && !guestAllowed) {
    toast("🔒 Please sign in via VIP Lounge first to submit!");
    navigate("vip");
    return;
  }
  if (isSamAdmin()) {
    directPublishFn();
    return;
  }
  state.pendingQueue = state.pendingQueue || [];
  const subName = (state.vipUser && state.vipUser.name) || (payload && payload.author) || "Visitor";
  const subAlliance = (state.vipUser && state.vipUser.alliance) || "201";
  const qItem = {
    id: "pq-" + Date.now() + "-" + Math.floor(Math.random() * 999),
    kind,
    permKey: permKey || "__admin__",
    submittedBy: `${subName} (${subAlliance})`,
    date: formatShortDate(),
    payload
  };
  state.pendingQueue.unshift(qItem);
  state.mySubmissions = state.mySubmissions || [];
  const summary = payload.clue || payload.title || payload.text || payload.q || payload.name || kind;
  const mySub = { id: qItem.id, kind, by: subName, summary: String(summary).slice(0, 75), status: "Pending" };
  state.mySubmissions.unshift(mySub);
  saveState();
  if (typeof syncMemberSubmit === "function") syncMemberSubmit(kind, payload, qItem, mySub);
  toast(isLoggedIn() ? "📩 Sent for Admin approval! Track status in VIP Lounge." : "📩 Sent for Admin approval! Once approved, it will go live.");
  render();
}

function logAudit(action, detail = "", type = "") {
  if (!action) return;
  const adm = getActiveAdmin();
  if (!adm) return;
  const t = type || (typeof inferAuditType === "function" ? inferAuditType(action) : "info");
  state.auditLog = state.auditLog || [];
  state.auditLog.unshift({
    actorUsername: adm.username || "",
    by: adm.label,
    role: getAdminTier(adm),
    category: t,
    type: t,
    action,
    detail: String(detail || "").slice(0, 280),
    ts: Date.now(),
    at: new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC"
  });
  state.auditLog = state.auditLog.slice(0, 100);
}

async function adminApprovePending(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const item = (state.pendingQueue || [])[idx];
  if (!item) return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && typeof syncPendingDecision === "function") {
    const ok = await syncPendingDecision(item.id, "approve", { skipKvAppend: false });
    if (!ok) return;
    if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
    toast("✅ Approved & published live!");
    return;
  }
  state.pendingQueue.splice(idx, 1);
  const mine = (state.mySubmissions || []).find(m => m.id === item.id);
  if (mine) mine.status = "Approved";
  logAudit(`Approved ${item.kind} submission from ${item.submittedBy}`);
  applyPendingPayload(item);
  saveState();
  toast("✅ Approved & published live!");
  render();
}
async function adminRejectPending(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const item = (state.pendingQueue || [])[idx];
  if (!item) return;
  if (typeof _apiLive !== "undefined" && _apiLive && typeof hasAuthSession === "function" && hasAuthSession() && typeof syncPendingDecision === "function") {
    const ok = await syncPendingDecision(item.id, "reject");
    if (!ok) return;
    if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
    toast("✕ Submission rejected.");
    return;
  }
  state.pendingQueue.splice(idx, 1);
  const mine = (state.mySubmissions || []).find(m => m.id === item.id);
  if (mine) mine.status = "Rejected";
  logAudit(`Rejected ${item.kind} submission from ${item.submittedBy}`);
  saveState();
  toast("✕ Submission rejected.");
  render();
}

function adminSaveAnnouncement(e) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  state.announcement = { active: fd.get("active") === "on", text: String(fd.get("text") || "").trim(), updatedAt: new Date().toISOString() };
  logAudit(`Updated announcement banner (${state.announcement.active ? "ON" : "OFF"})`);
  saveState(); if (typeof syncKV === "function") syncKV("announcement");
  toast("📢 Announcement banner saved!"); render();
}
function sanitizeGiftCodeInput(rawCode, rawReward) {
  const code = String(rawCode || "").trim();
  if (!/^[A-Za-z0-9_-]{3,24}$/.test(code)) {
    return { ok: false, error: "⛔ Security check: Gift code must be plain letters/numbers/-/_ only (3–24 chars, no HTML/links/symbols)." };
  }
  const rawRew = String(rawReward || "").trim();
  if (/(https?:\/\/|<|>|script:|javascript:)/i.test(rawRew)) {
    return { ok: false, error: "⛔ Security check: Reward note must be plain text only (no HTML or links)." };
  }
  const reward = rawRew.replace(/[<>"'`;{}]/g, "").slice(0, 60);
  return { ok: true, code, reward };
}
function openAddGiftCodeModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  openModal(`
    <h3>${isSamAdmin() ? "🎁 Add Active Gift Code" : "📩 Suggest Active Gift Code"}</h3>
    <p style="font-size:0.8rem;color:var(--text-muted);margin:0 0 0.6rem;">Security enforced: plain alphanumeric strings only (3–24 chars, no HTML, scripts, or links).</p>
    <form onsubmit="adminAddGiftCode(event)">
      <label class="field-label">Gift Code *</label><input class="input" name="code" required pattern="[A-Za-z0-9_-]{3,24}" maxlength="24" placeholder="e.g. loj2026">
      <label class="field-label">Reward / Note (plain text)</label><input class="input" name="reward" maxlength="60" placeholder="e.g. Gems + Speedups">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${isSamAdmin() ? "Publish Code" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function adminAddGiftCode(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const check = sanitizeGiftCodeInput(fd.get("code"), fd.get("reward"));
  if (!check.ok) { toast(check.error); return; }
  const obj = { code: check.code, reward: check.reward, active: true, addedAt: new Date().toISOString() };
  closeModal();
  submitToQueue("giftcode", obj, "__admin__", () => {
    state.giftCodes = state.giftCodes || [];
    state.giftCodes.unshift(obj);
    logAudit(`Added gift code ${obj.code}`);
    saveState(); if (typeof syncKV === "function") syncKV("giftCodes");
    toast("🎁 Gift code published!"); render();
  });
}
function openEditGiftCodeModal(idx) {
  if (!isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const g = (state.giftCodes || [])[idx];
  if (!g) return;
  openModal(`
    <h3>✏️ Edit Gift Code</h3>
    <form onsubmit="saveEditGiftCode(event,${idx})">
      <label class="field-label">Gift Code *</label>
      <input class="input" name="code" required pattern="[A-Za-z0-9_-]{3,24}" maxlength="24" value="${esc(g.code || '')}">
      <label class="field-label">Reward / Note (plain text)</label>
      <input class="input" name="reward" maxlength="60" value="${esc(g.reward || '')}">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Code</button>
      </div>
    </form>
  `);
}
function saveEditGiftCode(e, idx) {
  e.preventDefault();
  if (!isSamAdmin() || !state.giftCodes || !state.giftCodes[idx]) return;
  const fd = new FormData(e.target);
  const check = sanitizeGiftCodeInput(fd.get("code"), fd.get("reward"));
  if (!check.ok) { toast(check.error); return; }
  state.giftCodes[idx] = Object.assign({}, state.giftCodes[idx], { code: check.code, reward: check.reward, active: true });
  logAudit(`Edited gift code ${check.code}`);
  saveState(); if (typeof syncKV === "function") syncKV("giftCodes");
  closeModal(); toast("💾 Gift code updated!"); render();
}

function openEventModal(editIdx = -1) {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  const isEdit = editIdx >= 0 && state.events && state.events[editIdx];
  if (isEdit && !isSamAdmin()) { toast("⛔ Staff access required."); return; }
  const todayIso = getServerTodayIso();
  const ev = isEdit ? state.events[editIdx] : { name: "", alliance: "ALL", date: todayIso, time: "18:00", repeatDays: 0, note: "" };
  const isDaily = ev.date === "daily";
  const isEveryN = !isDaily && Number(ev.repeatDays) > 1;
  const curMode = isDaily ? "daily" : (isEveryN ? "everyN" : "dated");
  openModal(`
    <h3>${isEdit ? "✏️ Edit Event" : (isSamAdmin() ? "📅 Add Server 201 Event" : "📩 Suggest Server 201 Event")}</h3>
    <form onsubmit="saveEventModal(event,${editIdx})">
      <label class="field-label">Event Name *</label>
      <input class="input" name="name" required value="${esc(ev.name)}" placeholder="e.g. Cage Rally / SvS Prep / SandSea">
      <div class="grid-2" style="gap:0.5rem;">
        <div><label class="field-label">Alliance</label><input class="input" name="alliance" value="${esc(ev.alliance)}" placeholder="HAV / SoA / ROF / NBD / ALL"></div>
        <div><label class="field-label">Time (ST · HH:MM) *</label><input class="input" type="time" name="time" required value="${esc(ev.time || '18:00')}"></div>
      </div>
      <div class="grid-3" style="gap:0.5rem;align-items:end;">
        <div>
          <label class="field-label">Schedule Type</label>
          <select class="select" name="mode" onchange="const d=document.getElementById('ev-date-inp'),r=document.getElementById('ev-rep-inp');if(d)d.disabled=this.value==='daily';if(r)r.disabled=this.value!=='everyN';">
            <option value="dated" ${curMode==='dated'?"selected":""}>📅 One-Time Date</option>
            <option value="daily" ${curMode==='daily'?"selected":""}>🔁 Daily (Every 1 day)</option>
            <option value="everyN" ${curMode==='everyN'?"selected":""}>🔄 Repeat Every N Days</option>
          </select>
        </div>
        <div>
          <label class="field-label">Start / Event Date</label>
          <input id="ev-date-inp" class="input" type="date" name="date" value="${isDaily ? todayIso : esc(ev.date || todayIso)}" ${isDaily?"disabled":""}>
        </div>
        <div>
          <label class="field-label">Repeat Every (Days)</label>
          <input id="ev-rep-inp" class="input" type="number" min="2" max="365" name="repeatDays" value="${isEveryN ? Number(ev.repeatDays) : 2}" placeholder="e.g. 2, 3, 7, 14" ${curMode!=='everyN'?"disabled":""}>
        </div>
      </div>
      <div style="font-size:0.74rem;color:var(--text-muted);margin-top:0.35rem;">Tip: Choose <strong>Repeat Every N Days</strong> and enter <code>2</code> for every 2 days (Cage), <code>3</code> for every 3 days, <code>7</code> for weekly, or <code>14</code> for SandSea.</div>
      <label class="field-label">Note (optional)</label>
      <input class="input" name="note" value="${esc(ev.note || "")}" placeholder="e.g. Rally leads check in 15m early">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${isEdit ? "💾 Save Event" : (isSamAdmin() ? "Publish Event" : "📩 Send for Approval")}</button>
      </div>
    </form>
  `);
}
function saveEventModal(e, editIdx) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const mode = fd.get("mode");
  const todayIso = getServerTodayIso();
  const dateVal = mode === "daily" ? "daily" : (String(fd.get("date") || "").trim() || todayIso);
  const repeatDays = mode === "daily" ? 1 : (mode === "everyN" ? Math.max(2, Math.min(365, parseInt(fd.get("repeatDays"), 10) || 2)) : 0);
  const evName = String(fd.get("name") || "").trim();
  if (!evName) { toast("Event name is required."); return; }
  const evObj = {
    id: (editIdx >= 0 && state.events[editIdx]) ? state.events[editIdx].id : ("ev-" + Date.now()),
    name: evName,
    alliance: String(fd.get("alliance") || "ALL").trim(),
    date: dateVal,
    repeatDays,
    time: String(fd.get("time") || "18:00").trim(),
    note: String(fd.get("note") || "").trim()
  };
  if (editIdx >= 0 && isSamAdmin()) {
    closeModal();
    state.events[editIdx] = evObj;
    logAudit(`Edited event "${evObj.name}" (${evObj.date} ${evObj.time} ST)`);
    saveState(); if (typeof syncKV === "function") syncKV("events");
    toast("💾 Event updated!"); render();
    return;
  }
  closeModal();
  submitToQueue("event", evObj, "__admin__", () => {
    state.events = state.events || [];
    state.events.push(evObj);
    logAudit(`Added event "${evObj.name}" (${evObj.date} ${evObj.time} ST)`);
    saveState(); if (typeof syncKV === "function") syncKV("events");
    toast("📅 Event added to Server 201 schedule!"); render();
  });
}

function openAddAllianceModal() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  openModal(`
    <h3>⚔️ Add New Alliance</h3>
    <form onsubmit="adminAddAlliance(event)">
      <div class="grid-2" style="gap:0.5rem;">
        <div><label class="field-label">Tag (3-4 chars) *</label><input class="input" name="code" required maxlength="6" placeholder="e.g. KNG"></div>
        <div><label class="field-label">Full Name *</label><input class="input" name="name" required placeholder="Alliance Name"></div>
        <div><label class="field-label">Leader *</label><input class="input" name="lead" required placeholder="Leader IGN"></div>
        <div><label class="field-label">Accent Color</label><input class="input" type="color" name="color" value="#e6b85c"></div>
      </div>
      <label class="field-label">Cage / Event Summary</label><input class="input" name="cage" placeholder="e.g. Cage 1: 18:00 ST">
      <label class="field-label">Motto / Blurb</label><input class="input" name="blurb" placeholder="Short alliance description">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">Add Alliance</button>
      </div>
    </form>
  `);
}
function adminAddAlliance(e) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const code = String(fd.get("code") || "").trim().toUpperCase();
  const name = String(fd.get("name") || "").trim();
  if (!code || !name) { toast("Alliance code and name are required."); return; }
  if (getAlliances().some(a => String(a.code || "").toUpperCase() === code)) {
    toast(`Alliance "${code}" already exists.`);
    return;
  }
  state.customAlliances = state.customAlliances || [];
  const rawColor = String(fd.get("color") || "#e6b85c").trim();
  const safeColor = /^#[0-9a-f]{3,8}$/i.test(rawColor) ? rawColor : "#e6b85c";
  state.customAlliances.push({
    code, name, lead: String(fd.get("lead") || "").trim(),
    color: safeColor, img: "./assets/hav-mascot.jpg",
    cage: String(fd.get("cage") || "TBA"), turmoil: "TBA", crystal: "TBA", sandsea: "TBA",
    blurb: String(fd.get("blurb") || "")
  });
  logAudit(`Added alliance ${code}`);
  saveState(); if (typeof syncKV === "function") syncKV("customAlliances");
  closeModal(); toast(`⚔️ Added alliance ${code}!`); render();
}
function openEditAllianceModal(code) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const a = getAlliances().find(x => x.code === code);
  if (!a) return;
  openModal(`
    <h3>✏️ Edit Alliance — ${esc(a.code)}</h3>
    <form onsubmit="adminSaveAlliance(event,'${escJs(a.code)}')">
      <div class="grid-2" style="gap:0.5rem;">
        <div><label class="field-label">Alliance Name *</label><input class="input" name="name" required value="${esc(a.name || '')}"></div>
        <div><label class="field-label">Leader</label><input class="input" name="lead" value="${esc(a.lead || '')}"></div>
        <div><label class="field-label">Cage</label><input class="input" name="cage" value="${esc(a.cage || '')}"></div>
        <div><label class="field-label">Turmoil</label><input class="input" name="turmoil" value="${esc(a.turmoil || '')}"></div>
        <div><label class="field-label">Crystal</label><input class="input" name="crystal" value="${esc(a.crystal || '')}"></div>
        <div><label class="field-label">SandSea</label><input class="input" name="sandsea" value="${esc(a.sandsea || '')}"></div>
      </div>
      <label class="field-label">Motto / Blurb</label>
      <textarea class="textarea" name="blurb" style="min-height:70px;">${esc(a.blurb || '')}</textarea>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;flex-wrap:wrap;">
        <button type="button" class="btn" onclick="openInlineImageEditor('alliance-${escJs(a.code)}','${escJs(a.img)}')">🖼️ Change Image</button>
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">💾 Save Alliance</button>
      </div>
    </form>
  `);
}
async function adminDeleteAlliance(code) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const removed = (state.customAlliances || []).find(a => a.code === code);
  if (!removed) { toast("Built-in Server 201 alliances can be edited, not deleted."); return; }
  const liveKey = "alliance-" + code;
  const prevLiveImg = (state.liveImages && state.liveImages[liveKey]) || "";
  state.customAlliances = (state.customAlliances || []).filter(a => a.code !== code);
  if (state.allianceEdits && state.allianceEdits[code]) delete state.allianceEdits[code];
  if (prevLiveImg && state.liveImages) delete state.liveImages[liveKey];
  logAudit(`Deleted custom alliance ${code}`, "", "delete");
  saveState();
  let saved = true;
  if (typeof syncKV === "function") {
    saved = await syncKV("customAlliances");
    await syncKV("allianceEdits");
    if (prevLiveImg) await syncKV("liveImages");
  }
  if (saved && typeof apiDeleteMedia === "function") {
    const mediaUrls = new Set([removed.img, prevLiveImg].filter(u => typeof u === "string" && u.startsWith("/api/media/")));
    mediaUrls.forEach(u => apiDeleteMedia(u).catch(() => {}));
  }
  toast(`Deleted alliance ${code}.`); render();
}

let _pendingWardenAvatar = "";
function handleWardenAvatarFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const st = document.getElementById("warden-avatar-status");
  uploadImageSmart(f, {
    maxDim: 640,
    quality: 0.85,
    folder: "wardens",
    onStatus: (msg) => { if (st) st.textContent = msg; },
    onDone: (src, info) => {
      _pendingWardenAvatar = src;
      const pv = document.getElementById("warden-avatar-preview");
      if (pv) pv.src = src;
      if (st) st.textContent = "Ready (" + info + ")";
      toast(`🖼️ Avatar ready (${info})!`);
    }
  });
}
function openAddWardenModal() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  _pendingWardenAvatar = "";
  openModal(`
    <h3>🛡️ Add New Warden / Officer</h3>
    <form onsubmit="adminAddWarden(event)">
      <div style="display:flex;align-items:center;gap:0.75rem;margin:0.5rem 0 0.75rem;">
        <img id="warden-avatar-preview" src="./assets/hav-mascot.jpg" alt="" style="width:56px;height:56px;border-radius:12px;object-fit:cover;border:1px solid var(--border-accent);flex-shrink:0;">
        <div>
          <label class="btn" style="cursor:pointer;font-size:0.78rem;">📁 Upload Avatar<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none;" onchange="handleWardenAvatarFile(event)"></label>
          <div id="warden-avatar-status" style="font-size:0.72rem;color:var(--mint);margin-top:0.2rem;">Optional (defaults to HAV mascot)</div>
        </div>
      </div>
      <div class="grid-2" style="gap:0.5rem;">
        <div><label class="field-label">Name *</label><input class="input" name="name" required></div>
        <div><label class="field-label">Alliance *</label><input class="input" name="alliance" required placeholder="HAV / SoA / ROF / NBD"></div>
      </div>
      <label class="field-label">Role</label><input class="input" name="role" value="R4 / Officer">
      <label class="field-label">Duties</label><input class="input" name="duties" placeholder="e.g. Diplomacy & SvS Rally Lead">
      <label class="field-label">Notes</label><input class="input" name="notes" placeholder="Fun Server 201 bio">
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">Add Warden</button>
      </div>
    </form>
  `);
}
function adminAddWarden(e) {
  e.preventDefault();
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const fd = new FormData(e.target);
  const name = String(fd.get("name") || "").trim();
  const alliance = String(fd.get("alliance") || "").trim();
  if (!name || !alliance) { toast("Warden name and alliance are required."); return; }
  const img = (_pendingWardenAvatar && typeof isSafeImageUrl === "function" && isSafeImageUrl(_pendingWardenAvatar)) ? _pendingWardenAvatar : "./assets/hav-mascot.jpg";
  _pendingWardenAvatar = "";
  state.customWardens = state.customWardens || [];
  const w = { id: "cw-" + Date.now(), name, alliance, role: String(fd.get("role") || "R4").trim() || "R4", img, duties: String(fd.get("duties") || "").trim(), notes: String(fd.get("notes") || "").trim() };
  state.customWardens.push(w);
  logAudit(`Added warden ${w.name} (${w.alliance})`);
  saveState(); if (typeof syncKV === "function") syncKV("customWardens");
  closeModal(); toast("🛡️ Warden added!"); render();
}
async function adminRemoveWarden(id) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const isCustom = (state.customWardens || []).some(w => w.id === id) || String(id || "").startsWith("cw-");
  const wObj = getWardens().find(w => w.id === id);
  const liveKey = "warden-" + id;
  const prevLiveImg = (isCustom && state.liveImages && state.liveImages[liveKey]) || "";
  state.customWardens = (state.customWardens || []).filter(w => w.id !== id);
  state.hiddenWardens = state.hiddenWardens || [];
  if (!state.hiddenWardens.includes(id)) state.hiddenWardens.push(id);
  if (isCustom && prevLiveImg && state.liveImages) delete state.liveImages[liveKey];
  logAudit(`Removed warden: ${wObj ? wObj.name : id}`, wObj ? `${wObj.alliance} · ${wObj.role}` : id, "delete");
  saveState();
  let saved = true;
  if (typeof syncKV === "function") {
    saved = await syncKV("customWardens");
    await syncKV("hiddenWardens");
    if (isCustom && prevLiveImg) await syncKV("liveImages");
  }
  if (saved && isCustom && typeof apiDeleteMedia === "function") {
    const mediaUrls = new Set([wObj && wObj.img, prevLiveImg].filter(u => typeof u === "string" && u.startsWith("/api/media/")));
    mediaUrls.forEach(u => apiDeleteMedia(u).catch(() => {}));
  }
  toast("Warden removed."); render();
}
function adminRestoreWardens() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  state.hiddenWardens = [];
  logAudit("Restored all hidden default wardens", "All default leaders visible again", "undo");
  saveState(); if (typeof syncKV === "function") syncKV("hiddenWardens");
  toast("♻️ All default wardens restored!"); render();
}
function adminDelGiftCode(idx) {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const rem = (state.giftCodes || []).splice(idx, 1)[0];
  if (rem) logAudit(`Removed gift code: ${rem.code}`, rem.reward || "", "delete");
  saveState(); if (typeof syncKV === "function") syncKV("giftCodes");
  toast("Gift code deleted."); render();
}
function recordArcadeScore(game, score) {
  const entry = {
    name: (state.vipUser && state.vipUser.name) ? state.vipUser.name : "Guest Inmate",
    alliance: (state.vipUser && state.vipUser.alliance) ? state.vipUser.alliance : "201",
    game, score, date: formatShortDate()
  };
  mutateSilent(() => {
    state.leaderboard = state.leaderboard || [];
    state.leaderboard.unshift(entry);
    state.leaderboard = state.leaderboard.slice(0, 20);
  });
  if (typeof syncPublicScore === "function") syncPublicScore(entry);
  if (typeof ui !== "undefined" && ui.route === "arcade") render();
}

// Live Server Time (UTC-02:00) Clock & Dynamic Dated/Recurring Next Event Countdown
function updateServerClock() {
  if (document.hidden) return;
  const now = new Date(typeof cb201Now === "function" ? cb201Now() : Date.now());
  const stMs = now.getTime() - APP_CONFIG.SERVER_TZ_OFFSET_MS;
  const st = new Date(stMs);
  const pad = n => String(n).padStart(2, "0");
  const hh = st.getUTCHours(), mm = st.getUTCMinutes(), ss = st.getUTCSeconds();
  const clockEl = document.getElementById("st-live-clock");
  if (clockEl) {
    if (window.innerWidth <= 768 && typeof mobIconSvg === "function") {
      const timeStr = `${pad(hh)}:${pad(mm)} ST`;
      const txtEl = clockEl.querySelector(".mob-clock-txt");
      if (txtEl) {
        txtEl.textContent = timeStr;
      } else {
        clockEl.innerHTML = `${mobIconSvg("clock", false, "mob-clock-svg")}<span class="mob-clock-txt">${timeStr}</span>`;
      }
    } else {
      clockEl.textContent = `🕒 ${pad(hh)}:${pad(mm)}:${pad(ss)} ST`;
    }
  }

  const box = document.getElementById("next-event-box");
  const mobPill = document.getElementById("mob-next-event-pill");
  if (box || mobPill) {
    const evList = (state.events && state.events.length) ? state.events : [];
    let best = null, bestDiff = Infinity;
    const curSec = hh * 3600 + mm * 60 + ss;
    for (const ev of evList) {
      const [eh, em] = String(ev.time || "18:00").split(":").map(Number);
      if (isNaN(eh) || isNaN(em) || eh < 0 || eh > 23 || em < 0 || em > 59) continue;
      let diffSec = Infinity;
      if (ev.date === "daily") {
        diffSec = (eh * 3600 + em * 60) - curSec;
        if (diffSec <= 0) diffSec += 86400;
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(String(ev.date || ""))) {
        const [Y, M, D] = ev.date.split("-").map(Number);
        let targetUtcMs = Date.UTC(Y, M - 1, D, eh + 2, em, 0);
        const rep = Number(ev.repeatDays || 0);
        if (rep > 1 && targetUtcMs <= now.getTime()) {
          const periodMs = rep * 86400 * 1000;
          const steps = Math.floor((now.getTime() - targetUtcMs) / periodMs) + 1;
          targetUtcMs += steps * periodMs;
        }
        diffSec = Math.floor((targetUtcMs - now.getTime()) / 1000);
        if (diffSec <= 0) continue;
      }
      if (diffSec < bestDiff) { bestDiff = diffSec; best = ev; }
    }
    let nextHtml = "";
    let mobHtml = "";
    if (best) {
      const days = Math.floor(bestDiff / 86400);
      const dh = Math.floor((bestDiff % 86400) / 3600), dm = Math.floor((bestDiff % 3600) / 60), ds = bestDiff % 60;
      const cdStr = (days > 0 ? `${days}d ` : "") + `${pad(dh)}:${pad(dm)}:${pad(ds)}`;
      const schedLbl = best.date === "daily" ? "🔁 Daily" : (Number(best.repeatDays) > 1 ? `🔄 Every ${Number(best.repeatDays)}d` : `📅 ${esc(best.date)}`);
      nextHtml = `<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
        <div><span class="chip">${esc(best.alliance)}</span> <strong style="margin-left:0.35rem;">${esc(best.name)}</strong><div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.2rem;">${schedLbl} · ${esc(best.time)} ST (${esc(stToLocal(best.time))} local)</div></div>
        <div style="font-size:1.2rem;font-weight:900;color:var(--gold);font-variant-numeric:tabular-nums;">${cdStr}</div>
      </div>`;
      mobHtml = `<span class="mob-live-dot"></span><span class="mob-next-ev-txt"><strong class="notranslate">${esc(best.alliance)}</strong> · ${esc(best.name)}</span><span class="mob-next-ev-cd notranslate">${cdStr}</span>`;
    } else {
      nextHtml = `<div style="font-size:0.84rem;color:var(--text-muted);">No upcoming events scheduled. Admins can add dated events in Alliances &amp; Events.</div>`;
      mobHtml = `<span class="mob-live-dot"></span><span class="mob-next-ev-txt">Alliances &amp; Events</span>`;
    }
    if (box && box._lastHtml !== nextHtml) {
      box.innerHTML = nextHtml;
      box._lastHtml = nextHtml;
    }
    if (mobPill && mobPill._lastHtml !== mobHtml) {
      mobPill.innerHTML = mobHtml;
      mobPill._lastHtml = mobHtml;
    }
  }
}
clearInterval(window._stClockTimer);
window._stClockTimer = setInterval(updateServerClock, 1000);
if (!window._stClockVisBound) {
  window._stClockVisBound = true;
  document.addEventListener("visibilitychange", () => { if (!document.hidden) updateServerClock(); });
}
