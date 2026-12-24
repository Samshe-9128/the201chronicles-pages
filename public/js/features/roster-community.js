// Cellblock 201 — Migration, Omar TV, VIP Lounge, Roster Dossier/CSV & Community Board
function renderMigrate() {
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("migrate.kicker"))}</div>
      <h1>${esc(t("migrate.title"))}</h1>
    </div>
  </div>
  <div class="grid-2">
    <div class="card glow">
      <h3>${esc(t("migrate.submitTitle"))}</h3>
      <form onsubmit="submitMigration(event)">
        <label class="field-label">${esc(t("migrate.typeLabel"))}</label>
        <select class="select" name="kind"><option value="Standard Migration">${esc(t("migrate.typeStandard"))}</option><option value="Elite Migration">${esc(t("migrate.typeElite"))}</option><option value="Private Note to Council">${esc(t("migrate.typeCouncil"))}</option></select>
        <div class="grid-2" style="gap:0.6rem;">
          <div><label class="field-label">${esc(t("migrate.nameLabel"))}</label><input class="input" name="name" required placeholder="${esc(t("migrate.namePh"))}"></div>
          <div><label class="field-label">${esc(t("migrate.gameIdLabel"))}</label><input class="input" name="gameId" required maxlength="32" placeholder="e.g. 123456789"></div>
        </div>
        <label class="field-label">${esc(t("migrate.serverPowerLabel"))}</label>
        <input class="input" name="info" required placeholder="${esc(t("migrate.serverPowerPh"))}">
        <label class="field-label">${esc(t("migrate.msgLabel"))}</label>
        <textarea class="textarea" name="body" placeholder="HAV, SoA, ROF, or NBD..."></textarea>
        <button type="submit" class="btn primary" style="margin-top:0.85rem;">${esc(t("migrate.submitBtn"))}</button>
      </form>
    </div>
    <div class="card">
      <h3>${esc(t("migrate.receiptTitle"))}</h3>
      <form onsubmit="lookupReceipt(event)">
        <input class="input" name="code" placeholder="201-XXXXX" required>
        <button type="submit" class="btn gold" style="margin-top:0.65rem;">${esc(t("migrate.checkBtn"))}</button>
      </form>
      <div id="receipt-out" style="margin-top:0.9rem;"></div>
    </div>
  </div>`;
}


async function syncOmarFeed(manual) {
  const ch = LOCKED_OMAR_CHANNEL_ID;
  try {
    const res = await apiGetOmarVideos(ch);
    if (res && res.ok && Array.isArray(res.videos) && res.videos.length) {
      ui.omarFeedError = false;
      const manualVids = (state.omarVideos || []).filter(v => v && !String(v.id || "").startsWith("yt-") && v.youtubeId);
      mutateSilent(() => { state.omarVideos = [...res.videos, ...manualVids]; });
      if (typeof hasPerm === "function" && hasPerm("omar") && typeof syncKV === "function") {
        const saved = await syncKV("omarVideos");
        if (!saved) {
          if (manual) toast("⚠️ Loaded videos locally, but couldn't save to cloud. Please try again.");
          render();
          return;
        }
      }
      if (manual) toast(`📺 Loaded ${res.videos.length} latest videos from Omar's YouTube!`);
      render();
    } else {
      ui.omarFeedError = true;
      if (manual) toast("⚠️ Couldn't load latest videos right now. Please try again.");
      if (ui.route === "omar") render();
    }
  } catch (e) {
    ui.omarFeedError = true;
    if (manual) toast("⚠️ Couldn't load latest videos right now. Please try again.");
    if (ui.route === "omar") render();
  }
}

function openAddVideoModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  openModal(`
    <h3>${hasPerm("omar") ? "📺 Add Omar YouTube Video" : "📩 Suggest Omar YouTube Video"}</h3>
    <form onsubmit="addVideo(event)">
      <label class="field-label">Video Title *</label><input class="input" name="title" required>
      <label class="field-label">YouTube URL or Video ID *</label><input class="input" name="url" required placeholder="Paste YouTube link or 11-char video ID">
      <label class="field-label">Short Note</label><input class="input" name="note" placeholder="Optional caption">
      <div style="margin-top:0.9rem;display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn gold">${hasPerm("omar") ? "Add Video" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function extractYT(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(s) ? s : "");
}
function addVideo(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim();
  if (!title) { toast("Video title is required."); return; }
  const id = extractYT(fd.get("url"));
  if (!id) { toast("⚠️ Please paste a valid YouTube link or 11-character video ID."); return; }
  const vid = { id: "vid-" + Date.now(), title, note: String(fd.get("note") || "").trim(), youtubeId: id };
  closeModal();
  submitToQueue("video", vid, "omar", () => {
    state.omarVideos = state.omarVideos || [];
    state.omarVideos.unshift(vid);
    logAudit("Added Omar TV video", title.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("omarVideos");
    toast("📺 Video embedded!");
    render();
  });
}
function _showAuthInlineError(msg) {
  const errBox = document.getElementById("auth-inline-error");
  const card = document.getElementById("auth-form-card");
  if (errBox) {
    errBox.textContent = msg;
    errBox.style.display = "block";
  }
  if (card) {
    card.classList.remove("auth-shake");
    void card.offsetWidth;
    card.classList.add("auth-shake");
  }
  toast(msg);
}

async function runAuthVaultSequence(mode, taskFn) {
  const ov = document.getElementById("auth-vault-overlay");
  const core = document.getElementById("auth-radar-core");
  const titleEl = document.getElementById("auth-vault-title");
  const stepEl = document.getElementById("auth-vault-step");
  const fillEl = document.getElementById("auth-vault-fill");
  const errBox = document.getElementById("auth-inline-error");
  if (errBox) errBox.style.display = "none";

  const steps = mode === "signup"
    ? ["Forging Cellblock 201 ID Pass…", "Registering Alliance Crest…", "Activating Member Clearance…"]
    : ["Scanning Server 201 Credentials…", "Verifying Alliance Clearance…", "Unlocking VIP Gatehouse…"];

  if (ov) {
    ov.classList.remove("is-success", "is-error");
    ov.hidden = false;
    if (core) core.textContent = mode === "signup" ? "🪪" : "🔐";
    if (titleEl) titleEl.textContent = mode === "signup" ? "Forging Your Pass…" : "Verifying Clearance…";
    if (stepEl) stepEl.textContent = steps[0];
    if (fillEl) fillEl.style.width = "18%";
  }

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const animPromise = (async () => {
    await sleep(340);
    if (stepEl) stepEl.textContent = steps[1];
    if (fillEl) fillEl.style.width = "58%";
    await sleep(360);
    if (stepEl) stepEl.textContent = steps[2];
    if (fillEl) fillEl.style.width = "88%";
    await sleep(280);
  })();

  let result;
  try {
    const [res] = await Promise.all([Promise.resolve().then(taskFn), animPromise]);
    result = res;
  } catch (err) {
    result = { ok: false, error: "Couldn't reach the server. Check your internet connection and try again." };
  }

  if (result && result.ok) {
    if (ov) {
      ov.classList.add("is-success");
      if (core) core.textContent = "✓";
      if (titleEl) titleEl.textContent = mode === "signup" ? "PASS FORGED!" : "ACCESS GRANTED!";
      if (stepEl) stepEl.textContent = result.sub || "Welcome to Cellblock 201";
      if (fillEl) fillEl.style.width = "100%";
    }
    await sleep(480);
    if (typeof result.onComplete === "function") result.onComplete();
    return;
  }

  const errMsg = (result && result.error) || "❌ Verification failed.";
  if (ov) {
    ov.classList.add("is-error");
    if (core) core.textContent = "✕";
    if (titleEl) titleEl.textContent = "CLEARANCE DENIED";
    if (stepEl) stepEl.textContent = errMsg.replace(/^❌\s*/, "");
    if (fillEl) fillEl.style.width = "100%";
    await sleep(580);
    ov.hidden = true;
    ov.classList.remove("is-error");
  }
  _showAuthInlineError(errMsg);
}

let _authSubmitInFlight = false;

async function vipSignIn(e) {
  e.preventDefault();
  if (_authSubmitInFlight) return;
  const fd = new FormData(e.target);
  const name = String(fd.get("name") || "").trim();
  const pass = String(fd.get("pass") || "");
  const alliance = String(fd.get("alliance") || ui.vipAuthAlliance || "HAV");
  _authSubmitInFlight = true;
  try {
  await runAuthVaultSequence("signin", async () => {
    if (typeof _apiLive !== "undefined" && _apiLive) {
      try {
        const res = await apiAuthLogin(name, pass, alliance);
        if (!res || !res.ok) return { ok: false, error: "❌ " + ((res && res.error) || "Wrong username or password. Please try again.") };
        if (typeof setAuthSessionActive === "function") setAuthSessionActive(true);
        state.vipUser = res.user;
        if (res.user.isAdmin && !state.admins.some(a => a.username.toLowerCase() === String(res.user.adminUsername || "").toLowerCase())) {
          state.admins.push({ username: res.user.adminUsername, pass: "", label: res.user.name, isOwner: res.user.isOwner, roleTier: res.user.roleTier, rank: res.user.rank, perms: res.user.perms });
        }
        await initCloudflareSync();
        return {
          ok: true,
          sub: res.user.isAdmin ? `${res.user.isOwner ? "Owner Hub" : "Admin Hub"} unlocked for ${res.user.name}` : `VIP Lounge unlocked for ${res.user.name}`,
          onComplete: () => {
            toast(res.user.isAdmin ? `${res.user.isOwner ? "👑" : "🛡️"} Welcome ${res.user.name} — ${res.user.isOwner ? "Owner Hub" : "Admin Hub"} unlocked!` : "🔐 VIP Lounge unlocked!");
            if (res.user.isAdmin) { ui.adminSection = "inbox"; navigate("admin"); }
            else render();
          }
        };
      } catch (err) { return { ok: false, error: "❌ Couldn't reach the server. Check your internet connection and try again." }; }
    }

    const existingAcc = (state.admins || []).find(a => a.username.toLowerCase() === name.toLowerCase());
    if (!existingAcc) return { ok: false, error: "❌ Account not found. Switch to Create Pass to sign up!" };
    if (existingAcc.pass !== pass) return { ok: false, error: "❌ Incorrect password for this account." };
    const roleTier = getAdminTier(existingAcc);
    const rank = getAdminRank(existingAcc);
    const isAdm = rank >= 40;
    state.vipUser = {
      name: existingAcc.label,
      alliance,
      isAdmin: isAdm,
      isOwner: Boolean(existingAcc.isOwner),
      roleTier,
      rank,
      adminUsername: isAdm ? existingAcc.username : null,
      username: existingAcc.username
    };
    saveState();
    return {
      ok: true,
      sub: isAdm ? `${ROLE_META[roleTier] ? ROLE_META[roleTier].label : "Staff"} · ${existingAcc.isOwner ? "Owner Hub" : "Admin Hub"} Ready` : `Member Lounge Ready · ${existingAcc.label}`,
      onComplete: () => {
        toast(isAdm ? `${existingAcc.isOwner ? "👑" : "🛡️"} Welcome ${existingAcc.label} — ${existingAcc.isOwner ? "Owner Hub" : "Admin Hub"} unlocked!` : `🔐 Welcome ${existingAcc.label} — Member Lounge unlocked!`);
        if (isAdm) { ui.adminSection = "inbox"; navigate("admin"); }
        else render();
      }
    };
  });
  } finally { _authSubmitInFlight = false; }
}

const _RESERVED_MEMBER_USERNAMES = new Set(["admin", "owner", "root", "system", "mod", "moderator", "staff", "support", "cellblock"]);

async function memberRegister(e) {
  e.preventDefault();
  if (_authSubmitInFlight) return;
  const fd = new FormData(e.target);
  const label = String(fd.get("label") || "").trim();
  const alliance = String(fd.get("alliance") || ui.vipAuthAlliance || "HAV").trim();
  const username = String(fd.get("username") || "").trim();
  const pass = String(fd.get("pass") || "");
  const pass2 = String(fd.get("pass2") || "");
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) { _showAuthInlineError("❌ Username must be 3–30 chars (letters, numbers, . _ -)."); return; }
  if (_RESERVED_MEMBER_USERNAMES.has(username.toLowerCase())) { _showAuthInlineError("❌ This username is reserved. Please choose another."); return; }
  if (pass.length < 8) { _showAuthInlineError("❌ Password must be at least 8 characters."); return; }
  if (pass !== pass2) { _showAuthInlineError("❌ Passwords do not match!"); return; }
  _authSubmitInFlight = true;
  try {
  await runAuthVaultSequence("signup", async () => {
    if (typeof _apiLive !== "undefined" && _apiLive) {
      try {
        const res = await apiAuthRegister(username, pass, label, alliance);
        if (!res || !res.ok) return { ok: false, error: "❌ " + ((res && res.error) || "Registration failed.") };
        if (typeof setAuthSessionActive === "function") setAuthSessionActive(true);
        state.vipUser = res.user;
        await initCloudflareSync();
        return {
          ok: true,
          sub: `${res.user.name} · Member Pass Active`,
          onComplete: () => {
            toast(`✨ Welcome ${res.user.name} — Member account created!`);
            render();
          }
        };
      } catch (err) { return { ok: false, error: "❌ Couldn't reach the server. Check your internet connection and try again." }; }
    }

    if ((state.admins || []).some(a => a.username.toLowerCase() === username.toLowerCase())) {
      return { ok: false, error: "❌ Username already taken. Sign in instead." };
    }
    const displayLabel = label.includes("(") ? label : `${label || username} (${alliance})`;
    state.admins = state.admins || [];
    state.admins.push({ username, pass, label: displayLabel, isOwner: false, roleTier: "member", rank: 10, perms: {} });
    state.vipUser = { name: displayLabel, alliance, isAdmin: false, isOwner: false, roleTier: "member", rank: 10, adminUsername: null, username };
    saveState();
    return {
      ok: true,
      sub: `${displayLabel} · Member Pass Active`,
      onComplete: () => {
        toast(`✨ Welcome ${displayLabel} — Member account created!`);
        render();
      }
    };
  });
  } finally { _authSubmitInFlight = false; }
}
// --- Roster Dossier & Troop/Hero Helpers ---
function parseTroopCell(val) {
  const s = String(val || "").trim();
  const t11 = /\bt11\b/i.test(s);
  const m = s.match(/fc\s*(8|9|10)/i);
  const fc = m ? `FC ${m[1]}` : (/below/i.test(s) ? "Below FC 8" : (s && !t11 ? s : "Below FC 8"));
  return { fc: ROSTER_FC_LEVELS.includes(fc) ? fc : "Below FC 8", t11 };
}
function formatTroopCell(fc, t11) {
  const base = ROSTER_FC_LEVELS.includes(fc) ? fc : "Below FC 8";
  return t11 ? `${base} T11` : base;
}
function computeT11Summary(shield, bomber, shooter) {
  const s = parseTroopCell(shield), b = parseTroopCell(bomber), sh = parseTroopCell(shooter);
  const list = [];
  if (s.t11) list.push("Shield");
  if (b.t11) list.push("Bomber");
  if (sh.t11) list.push("Shooter");
  if (list.length === 3) return "All 3 T11";
  if (list.length > 0) return `${list.length}/3 (${list.join(", ")})`;
  return "No T11";
}
function buildTroopsSummaryText(shield, bomber, shooter) {
  return `Shield: ${shield || "Below FC 8"} · Bomber: ${bomber || "Below FC 8"} · Shooter: ${shooter || "Below FC 8"}`;
}
function getRosterHeroList(heroesVal) {
  if (Array.isArray(heroesVal)) return heroesVal.map(h => String(h || "").trim()).filter(Boolean);
  return String(heroesVal || "").split(/[,;|]/).map(h => h.trim()).filter(Boolean);
}
function csvEscapeCell(val) {
  let s = String(val == null ? "" : val);
  if (/^[=+@\t\r]|^-(?=[A-Za-z=(])/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Build the interactive 3-step Player Dossier Form HTML (used for VIP submission, Add Player, and Edit Player). */
function buildRosterFormHtml(opts) {
  const o = opts || {};
  const init = o.initial || {};
  const shieldP = parseTroopCell(init.shield);
  const bomberP = parseTroopCell(init.bomber);
  const shooterP = parseTroopCell(init.shooter);
  const selectedHeroes = new Set(getRosterHeroList(init.heroes).map(h => h.toLowerCase()));
  const defAlliance = init.alliance || (state.vipUser && state.vipUser.alliance) || "HAV";

  window._rfState = {
    shield: shieldP,
    bomber: bomberP,
    shooter: shooterP,
    heroes: new Set(
      ROSTER_SSR_HEROES.flatMap(g => g.heroes.map(h => h.name)).filter(n => selectedHeroes.has(n.toLowerCase()))
    )
  };
  const all3 = shieldP.t11 && bomberP.t11 && shooterP.t11;
  const troopsDef = [
    { key: "shield", icon: "🛡️", label: "Shield", data: shieldP },
    { key: "bomber", icon: "💣", label: "Bomber", data: bomberP },
    { key: "shooter", icon: "🎯", label: "Shooter", data: shooterP }
  ];

  return `
    ${uiModalHeader(o.title || "📋 Server 201 Player Combat Dossier")}
    ${o.subtitle ? `<p style="font-size:0.83rem;color:var(--text-dim);margin:0 0 0.75rem;">${esc(o.subtitle)}</p>` : ""}
    <form id="roster-dossier-form" class="rf-shell" onsubmit="${o.onSubmit}">
      <div id="rf-live-bar" class="rf-live-bar">
        <div class="rf-live-meta">
          <span id="rf-live-t11" class="rf-badge ${all3 ? "gold" : "sky"}">${all3 ? "👑 All 3 T11" : esc(computeT11Summary(formatTroopCell(shieldP.fc, shieldP.t11), formatTroopCell(bomberP.fc, bomberP.t11), formatTroopCell(shooterP.fc, shooterP.t11)))}</span>
          <span id="rf-live-heroes" class="rf-badge mint">⭐ 4★+ SSR: ${window._rfState.heroes.size} selected</span>
        </div>
        <span style="font-size:0.74rem;color:var(--text-muted);">Live Dossier Preview</span>
      </div>

      <div class="rf-step">
        <div class="rf-step-head">
          <div class="rf-step-title"><span class="rf-step-num">01</span> Player Identity</div>
        </div>
        <div class="rf-grid-2">
          <div>
            <label class="field-label" style="margin-top:0;">In-Game ID No. *</label>
            <input class="input" name="playerId" required inputmode="numeric" pattern="[0-9A-Za-z_-]{3,24}" placeholder="e.g. 10482931" value="${esc(init.playerId || "")}" oninput="rfLookupExistingById(this.value)">
          </div>
          <div>
            <label class="field-label" style="margin-top:0;">In-Game Name *</label>
            <input class="input" name="name" required maxlength="60" placeholder="e.g. Sam" value="${esc(init.name || "")}">
          </div>
          <div>
            <label class="field-label" style="margin-top:0;">Alliance *</label>
            <select class="select" name="alliance">${getAlliances().map(a => `<option value="${esc(a.code)}" ${defAlliance === a.code ? "selected" : ""}>${esc(a.code)} — ${esc(a.name)}</option>`).join("")}</select>
          </div>
          <div>
            <label class="field-label" style="margin-top:0;">Power (Optional)</label>
            <input class="input" name="power" maxlength="32" placeholder="e.g. 420M" value="${esc(init.power || "")}">
          </div>
        </div>
        <div id="rf-existing-hint" style="display:none;margin-top:0.65rem;"></div>
      </div>

      <div class="rf-step">
        <div class="rf-step-head">
          <div class="rf-step-title"><span class="rf-step-num">02</span> Troops: FC Level &amp; T11 Status</div>
          <button type="button" id="rf-all3-btn" class="t11-toggle-btn ${all3 ? "active" : ""}" onclick="rfToggleAllT11()">👑 All 3 T11</button>
        </div>
        <p style="font-size:0.77rem;color:var(--text-muted);margin:0 0 0.6rem;">Pick your troop FC level (<strong>FC 8 / FC 9 / FC 10</strong>) for each class, then tick <strong>⚡ T11</strong> only for troops where you have T11 unlocked.</p>
        <div class="troop-fc-list">
          ${troopsDef.map(tr => `
            <div id="rf-row-${tr.key}" class="troop-fc-row ${tr.data.t11 ? "has-t11" : ""}">
              <div class="troop-fc-top">
                <div class="troop-fc-name">${tr.icon} ${tr.label} <span id="rf-preview-${tr.key}" class="rf-badge ${tr.data.t11 ? "gold" : ""}" style="font-size:0.7rem;">${esc(formatTroopCell(tr.data.fc, tr.data.t11))}</span></div>
                <button type="button" id="rf-t11-${tr.key}" class="t11-toggle-btn ${tr.data.t11 ? "active" : ""}" onclick="rfToggleTroopT11('${tr.key}')">${tr.data.t11 ? "✓ ⚡ T11 Unlocked" : "⚡ T11 Unlocked?"}</button>
              </div>
              <div class="troop-fc-pills">
                ${ROSTER_FC_LEVELS.map(lv => `<button type="button" class="fc-pill-btn ${tr.data.fc === lv ? "active" : ""}" data-troop="${tr.key}" data-fc="${esc(lv)}" onclick="rfSetTroopFc('${tr.key}','${escJs(lv)}')">${esc(lv)}</button>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="rf-step">
        <div class="rf-step-head">
          <div class="rf-step-title"><span class="rf-step-num">03</span> SSR Heroes (4★ &amp; Above Only)</div>
          <span id="rf-hero-count" class="rf-badge gold">${window._rfState.heroes.size} ticked</span>
        </div>
        <p style="font-size:0.77rem;color:var(--gold-soft);margin:0 0 0.55rem;">⭐ Tick <strong>ONLY</strong> the SSR heroes you have at <strong>4★ (4 Stars) or higher</strong>.</p>
        <input type="search" class="input" placeholder="🔍 Quick filter hero name (e.g. Tyronn, Ada, Wukong)..." style="margin-bottom:0.65rem;padding:0.48rem 0.72rem;font-size:0.84rem;" oninput="rfFilterHeroes(this.value)">
        <div id="rf-hero-groups">
          ${ROSTER_SSR_HEROES.map(grp => `
            <div class="hero-class-block" data-hero-group="${esc(grp.group)}">
              <div class="hero-class-head" style="color:${grp.color};">${grp.icon} ${esc(grp.group)} SSR</div>
              <div class="hero-chip-grid">
                ${grp.heroes.map(h => {
                  const isSel = window._rfState.heroes.has(h.name);
                  return `<button type="button" class="hero-chip ${isSel ? "selected" : ""}" data-hero-name="${esc(h.name)}" onclick="rfToggleHero(this,'${escJs(h.name)}')"><span class="hc-tick">${isSel ? "✓" : "+"}</span> ${esc(h.name)} <span class="hero-chip-sn">${esc(h.season)}</span></button>`;
                }).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="modal-actions" style="display:flex;gap:0.55rem;justify-content:flex-end;margin-top:0.2rem;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn gold">${o.submitLabel || "💾 Save Player Dossier"}</button>
      </div>
    </form>
  `;
}

function rfSetTroopFc(key, fc) {
  if (!window._rfState || !window._rfState[key]) return;
  window._rfState[key].fc = fc;
  document.querySelectorAll(`.fc-pill-btn[data-troop="${key}"]`).forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-fc") === fc);
  });
  rfUpdateLiveBar();
}
function rfToggleTroopT11(key) {
  if (!window._rfState || !window._rfState[key]) return;
  window._rfState[key].t11 = !window._rfState[key].t11;
  rfSyncTroopDom();
  rfUpdateLiveBar();
}
function rfToggleAllT11() {
  if (!window._rfState) return;
  const allOn = window._rfState.shield.t11 && window._rfState.bomber.t11 && window._rfState.shooter.t11;
  const next = !allOn;
  window._rfState.shield.t11 = next;
  window._rfState.bomber.t11 = next;
  window._rfState.shooter.t11 = next;
  rfSyncTroopDom();
  rfUpdateLiveBar();
}
function rfSyncTroopDom() {
  if (!window._rfState) return;
  ["shield", "bomber", "shooter"].forEach(k => {
    const on = !!window._rfState[k].t11;
    const row = document.getElementById(`rf-row-${k}`);
    const btn = document.getElementById(`rf-t11-${k}`);
    if (row) row.classList.toggle("has-t11", on);
    if (btn) {
      btn.classList.toggle("active", on);
      btn.textContent = on ? "✓ ⚡ T11 Unlocked" : "⚡ T11 Unlocked?";
    }
  });
  const allBtn = document.getElementById("rf-all3-btn");
  const allOn = window._rfState.shield.t11 && window._rfState.bomber.t11 && window._rfState.shooter.t11;
  if (allBtn) allBtn.classList.toggle("active", allOn);
}
function rfToggleHero(btn, heroName) {
  if (!window._rfState) return;
  if (window._rfState.heroes.has(heroName)) {
    window._rfState.heroes.delete(heroName);
    btn.classList.remove("selected");
    const tk = btn.querySelector(".hc-tick"); if (tk) tk.textContent = "+";
  } else {
    window._rfState.heroes.add(heroName);
    btn.classList.add("selected");
    const tk = btn.querySelector(".hc-tick"); if (tk) tk.textContent = "✓";
  }
  rfUpdateLiveBar();
}
function rfFilterHeroes(q) {
  const term = String(q || "").trim().toLowerCase();
  document.querySelectorAll("#rf-hero-groups .hero-class-block").forEach(block => {
    let any = false;
    block.querySelectorAll(".hero-chip").forEach(chip => {
      const match = !term || (chip.getAttribute("data-hero-name") || "").toLowerCase().includes(term);
      chip.style.display = match ? "" : "none";
      if (match) any = true;
    });
    block.style.display = any ? "" : "none";
  });
}
function rfUpdateLiveBar() {
  if (!window._rfState) return;
  ["shield", "bomber", "shooter"].forEach(k => {
    const p = document.getElementById(`rf-preview-${k}`);
    if (p) {
      p.textContent = formatTroopCell(window._rfState[k].fc, window._rfState[k].t11);
      p.className = `rf-badge ${window._rfState[k].t11 ? "gold" : ""}`;
    }
  });
  const sh = formatTroopCell(window._rfState.shield.fc, window._rfState.shield.t11);
  const bo = formatTroopCell(window._rfState.bomber.fc, window._rfState.bomber.t11);
  const st = formatTroopCell(window._rfState.shooter.fc, window._rfState.shooter.t11);
  const sum = computeT11Summary(sh, bo, st);
  const t11El = document.getElementById("rf-live-t11");
  if (t11El) {
    t11El.textContent = sum === "All 3 T11" ? "👑 All 3 T11" : sum;
    t11El.className = `rf-badge ${sum === "All 3 T11" ? "gold" : (sum === "No T11" ? "sky" : "mint")}`;
  }
  const cnt = window._rfState.heroes.size;
  const hEl = document.getElementById("rf-live-heroes");
  const cEl = document.getElementById("rf-hero-count");
  if (hEl) hEl.textContent = `⭐ 4★+ SSR: ${cnt} selected`;
  if (cEl) cEl.textContent = `${cnt} ticked`;
}
function readRosterFormPayload(form) {
  const fd = new FormData(form);
  const st = window._rfState || {
    shield: { fc: "Below FC 8", t11: false },
    bomber: { fc: "Below FC 8", t11: false },
    shooter: { fc: "Below FC 8", t11: false },
    heroes: new Set()
  };
  const shield = formatTroopCell(st.shield.fc, st.shield.t11);
  const bomber = formatTroopCell(st.bomber.fc, st.bomber.t11);
  const shooter = formatTroopCell(st.shooter.fc, st.shooter.t11);
  const t11 = computeT11Summary(shield, bomber, shooter);
  const heroArr = Array.from(st.heroes);
  return {
    playerId: String(fd.get("playerId") || "").trim(),
    name: String(fd.get("name") || "").trim(),
    alliance: String(fd.get("alliance") || "HAV").trim(),
    t11,
    shield,
    bomber,
    shooter,
    troops: buildTroopsSummaryText(shield, bomber, shooter),
    heroes: heroArr.join(", "),
    power: String(fd.get("power") || "").trim(),
    updatedAt: typeof formatShortDate === "function" ? formatShortDate() : new Date().toISOString().slice(0, 10)
  };
}

/** Upsert a player directly into a roster array, updating ONLY changed fields on re-submit (zero duplicates). */
function upsertRosterPlayer(list, incoming) {
  const arr = Array.isArray(list) ? list : [];
  const pid = String(incoming.playerId || "").trim();
  const name = String(incoming.name || "").trim();
  const idx = arr.findIndex(r =>
    (pid && r.playerId && String(r.playerId).trim().toLowerCase() === pid.toLowerCase()) ||
    (name && String(r.name || "").trim().toLowerCase() === name.toLowerCase())
  );
  const stamp = incoming.updatedAt || (typeof formatShortDate === "function" ? formatShortDate() : new Date().toISOString().slice(0, 10));
  if (idx < 0) {
    const row = Object.assign({}, incoming, {
      power: incoming.power || "Active",
      updatedAt: stamp,
      lastChanges: "New entry"
    });
    arr.push(row);
    return { status: "added", row, changes: ["New entry"] };
  }
  const cur = Object.assign({}, arr[idx]);
  const changes = [];
  if (pid && pid !== String(cur.playerId || "")) { cur.playerId = pid; changes.push(`ID: ${pid}`); }
  if (name && name !== String(cur.name || "")) { changes.push(`Name: ${cur.name || "-"} → ${name}`); cur.name = name; }
  if (incoming.alliance && incoming.alliance !== String(cur.alliance || "")) {
    changes.push(`Alliance: ${cur.alliance || "-"} → ${incoming.alliance}`);
    cur.alliance = incoming.alliance;
  }
  [["shield", "Shield"], ["bomber", "Bomber"], ["shooter", "Shooter"]].forEach(([k, lbl]) => {
    const nextVal = String(incoming[k] || "").trim();
    if (nextVal && nextVal !== String(cur[k] || "")) {
      changes.push(`${lbl}: ${cur[k] || "Unset"} → ${nextVal}`);
      cur[k] = nextVal;
    }
  });
  const nextPower = String(incoming.power || "").trim();
  if (nextPower && nextPower !== "Active" && nextPower !== String(cur.power || "")) {
    changes.push(`Power: ${cur.power || "-"} → ${nextPower}`);
    cur.power = nextPower;
  } else if (!cur.power) {
    cur.power = nextPower || "Active";
  }
  const oldH = getRosterHeroList(cur.heroes);
  const newH = getRosterHeroList(incoming.heroes);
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
  const hasPerTroop = Boolean(cur.shield || cur.bomber || cur.shooter);
  if (hasPerTroop) {
    cur.t11 = computeT11Summary(cur.shield, cur.bomber, cur.shooter);
    cur.troops = buildTroopsSummaryText(cur.shield, cur.bomber, cur.shooter);
  }
  if (!changes.length) return { status: "unchanged", row: cur, changes: [] };
  cur.updatedAt = stamp;
  cur.lastChanges = changes.join("; ");
  arr[idx] = cur;
  return { status: "updated", row: cur, changes };
}

function rfLookupExistingById(val) {
  const el = document.getElementById("rf-existing-hint");
  if (!el) return;
  const q = String(val || "").trim().toLowerCase();
  if (q.length < 3) { el.style.display = "none"; el.innerHTML = ""; return; }
  const idx = (state.roster || []).findIndex(r => r.playerId && String(r.playerId).trim().toLowerCase() === q);
  if (idx < 0) { el.style.display = "none"; el.innerHTML = ""; return; }
  const r = state.roster[idx];
  el.style.display = "block";
  el.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;padding:0.55rem 0.72rem;border-radius:11px;background:rgba(52,211,153,0.12);border:1px solid rgba(52,211,153,0.4);font-size:0.79rem;">
    <span>✅ Existing profile found: <strong>${esc(r.name)}</strong> (${esc(r.alliance)}) — only changed fields will update.</span>
    <button type="button" class="btn" style="padding:0.28rem 0.62rem;font-size:0.75rem;" onclick="rfLoadExistingIntoForm(${idx})">↻ Load Current Details</button>
  </div>`;
}

function rfLoadExistingIntoForm(idx) {
  const r = (state.roster || [])[idx];
  if (!r) return;
  openModal(buildRosterFormHtml({
    title: `🔄 Update Profile · ${esc(r.name)}`,
    subtitle: "Loaded your current saved details — change only what upgraded and hit Save. Only changed fields update in the CSV!",
    initial: r,
    onSubmit: "submitVipDossierForm(event)",
    submitLabel: "🚀 Save Changes to Roster & CSV"
  }));
}

function openVipDossierModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in as a Server 201 Member first to submit your roster profile!"); navigate("vip"); return; }
  let existing = null;
  const cleanUserName = (state.vipUser && state.vipUser.name) ? String(state.vipUser.name).replace(/\s*\([^)]*\)\s*$/, "").trim() : "";
  if (cleanUserName) {
    const uName = cleanUserName.toLowerCase();
    existing = (state.roster || []).find(r => String(r.name || "").trim().toLowerCase() === uName) || null;
  }
  openModal(buildRosterFormHtml({
    title: existing ? `🔄 Update Your T11 &amp; 4★+ SSR Profile` : "📋 Submit Your T11 &amp; 4★+ SSR Profile",
    subtitle: existing
      ? "Your current profile is loaded — only changed fields will update automatically in Tension's Roster & CSV (no approval wait)."
      : "Saves directly to Tension's Roster & CSV instantly (no approval wait). If you submit again later, only changed fields update.",
    initial: existing || (state.vipUser ? { name: cleanUserName || state.vipUser.name, alliance: state.vipUser.alliance } : {}),
    onSubmit: "submitVipDossierForm(event)",
    submitLabel: "🚀 Save Directly to Roster & CSV"
  }));
}
async function submitVipDossierForm(e) {
  e.preventDefault();
  if (!isLoggedIn()) { closeModal(); toast("🔒 Sign in as a Server 201 Member first!"); navigate("vip"); return; }
  const payload = readRosterFormPayload(e.target);
  if (!payload.playerId || !payload.name) { toast("Player ID and In-Game Name are required."); return; }
  state.roster = state.roster || [];
  const res = upsertRosterPlayer(state.roster, payload);
  closeModal();
  if (res.status === "unchanged") {
    toast("ℹ️ No changes detected — your CSV profile is already up to date!");
    return;
  }
  saveState();
  render();
  if (typeof _apiLive !== "undefined" && _apiLive && typeof syncPublicRosterUpsert === "function") {
    const apiRes = await syncPublicRosterUpsert(payload).catch(() => null);
    if (!apiRes || !apiRes.ok) {
      toast(`⚠️ Couldn't save your dossier. ${(apiRes && apiRes.error) || "Please try again."}`);
      if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
      return;
    }
  } else if (typeof syncKV === "function") {
    const ok = await syncKV("roster");
    if (!ok) return;
  }
  if (res.status === "added") {
    toast(`✅ ${payload.name} added directly to Tension's Roster & CSV!`);
  } else {
    toast(`✅ Updated ${payload.name} in CSV! Changed: ${res.changes.slice(0, 3).join(", ")}`);
  }
}

function openAddRosterModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  openModal(buildRosterFormHtml({
    title: "➕ Add / Update Player in Tension's Roster",
    subtitle: "Saves directly to Tension's Roster & CSV. Matching ID/Name updates only changed fields.",
    onSubmit: "addRosterRow(event)",
    submitLabel: "💾 Save to Roster & CSV"
  }));
}
async function addRosterRow(e) {
  e.preventDefault();
  if (!isLoggedIn()) { closeModal(); toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  const row = readRosterFormPayload(e.target);
  if (!row.playerId || !row.name) { toast("Player ID and Name are required."); return; }
  state.roster = state.roster || [];
  const res = upsertRosterPlayer(state.roster, row);
  closeModal();
  if (res.status === "unchanged") {
    toast("ℹ️ No changes detected — player is already up to date in CSV!");
    return;
  }
  saveState();
  render();
  if (hasPerm("vipRoster") && typeof syncKV === "function") {
    const ok = await syncKV("roster");
    if (!ok) return;
  } else if (typeof _apiLive !== "undefined" && _apiLive && typeof syncPublicRosterUpsert === "function") {
    const apiRes = await syncPublicRosterUpsert(row).catch(() => null);
    if (!apiRes || !apiRes.ok) {
      toast(`⚠️ Couldn't save that roster entry. ${(apiRes && apiRes.error) || "Please try again."}`);
      if (typeof refreshCloudStateNow === "function") await refreshCloudStateNow();
      return;
    }
  }
  toast(res.status === "added" ? `✅ Added ${row.name} to Tension's Roster & CSV!` : `✅ Updated ${row.name}! Changed: ${res.changes.slice(0, 3).join(", ")}`);
}

function openRosterDossierModal(idx) {
  const r = (state.roster || [])[idx];
  if (!r) return;
  const hasPerTroop = Boolean(r.shield || r.bomber || r.shooter);
  const sP = parseTroopCell(r.shield), bP = parseTroopCell(r.bomber), shP = parseTroopCell(r.shooter);
  const heroList = getRosterHeroList(r.heroes);
  const isAll3 = r.t11 === "All 3 T11" || (sP.t11 && bP.t11 && shP.t11);
  openModal(`
    ${uiModalHeader(`🪖 ${esc(r.name)}`)}
    <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;margin-bottom:0.85rem;">
      <span class="chip">${esc(r.alliance || "201")}</span>
      ${r.playerId ? `<button type="button" class="rf-badge sky" style="cursor:pointer;" onclick="copyTextValue('${escJs(r.playerId)}','Copied ID #${escJs(r.playerId)}!')" title="Click to copy Player ID">🆔 ${esc(r.playerId)} 📋</button>` : ""}
      <span class="rf-badge ${isAll3 ? "gold" : "mint"}">${isAll3 ? "👑 All 3 T11" : esc(r.t11 || "T11 Status")}</span>
      ${r.power ? `<span class="rf-badge">⚔️ ${esc(r.power)}</span>` : ""}
    </div>
    ${hasPerTroop ? `
      <div class="dossier-troop-grid">
        <div class="dossier-troop-box ${sP.t11 ? "is-t11" : ""}">
          <div style="font-size:0.75rem;color:var(--text-muted);font-weight:700;">🛡️ SHIELD</div>
          <div style="font-size:0.95rem;font-weight:800;margin-top:0.2rem;color:${sP.t11 ? "var(--gold-soft)" : "#fff"};">${esc(r.shield || "Below FC 8")}</div>
        </div>
        <div class="dossier-troop-box ${bP.t11 ? "is-t11" : ""}">
          <div style="font-size:0.75rem;color:var(--text-muted);font-weight:700;">💣 BOMBER</div>
          <div style="font-size:0.95rem;font-weight:800;margin-top:0.2rem;color:${bP.t11 ? "var(--gold-soft)" : "#fff"};">${esc(r.bomber || "Below FC 8")}</div>
        </div>
        <div class="dossier-troop-box ${shP.t11 ? "is-t11" : ""}">
          <div style="font-size:0.75rem;color:var(--text-muted);font-weight:700;">🎯 SHOOTER</div>
          <div style="font-size:0.95rem;font-weight:800;margin-top:0.2rem;color:${shP.t11 ? "var(--gold-soft)" : "#fff"};">${esc(r.shooter || "Below FC 8")}</div>
        </div>
      </div>
    ` : `<div class="rf-step" style="margin-bottom:0.8rem;"><div style="font-size:0.76rem;color:var(--text-muted);font-weight:700;margin-bottom:0.2rem;">TROOPS</div><div style="font-weight:600;">${esc(r.troops || "Not specified")}</div></div>`}
    <div class="rf-step">
      <div class="rf-step-head" style="margin-bottom:0.5rem;">
        <div class="rf-step-title" style="font-size:0.86rem;">⭐ 4★+ SSR Heroes (${heroList.length})</div>
      </div>
      <div class="hero-chip-grid">
        ${heroList.length ? heroList.map(h => `<span class="hero-chip selected" style="cursor:default;min-height:auto;padding:0.25rem 0.55rem;">✓ ${esc(h)}</span>`).join("") : `<span style="font-size:0.82rem;color:var(--text-muted);">No 4★+ SSR heroes listed yet.</span>`}
      </div>
    </div>
    ${(r.updatedAt || r.lastChanges) ? `<div style="margin-top:0.7rem;padding:0.55rem 0.75rem;border-radius:11px;background:var(--bg-2);border:1px solid var(--border);font-size:0.78rem;color:var(--text-muted);">${r.updatedAt ? `🕒 <strong>Updated:</strong> ${esc(r.updatedAt)}` : ""}${r.updatedAt && r.lastChanges ? " · " : ""}${r.lastChanges ? `📝 <strong>Last change:</strong> ${esc(r.lastChanges)}` : ""}</div>` : ""}
    <div class="modal-actions" style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:0.9rem;">
      <button type="button" class="btn" onclick="closeModal()">Close</button>
    </div>
  `);
}

function importRosterCSV(e) {
  if (!isSamAdmin()) { toast("⛔ Staff access required for CSV import."); e.target.value = ""; return; }
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const lines = String(reader.result || "").replace(/^\uFEFF/, "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) { toast("CSV needs a header row and at least 1 player row."); return; }
    const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]+/g, ""));
    const findCol = (aliases) => headers.findIndex(h => aliases.some(a => h === a || (a.length > 3 && h.includes(a))));
    const iId = findCol(["playerid", "ingameid", "idno", "uid", "id"]);
    const iName = findCol(["name", "player", "ign", "username"]);
    const iAll = findCol(["alliance", "ally", "tag"]);
    const iT11 = findCol(["t11status", "all3t11", "t11"]);
    const iShield = findCol(["shield", "shieldbearer"]);
    const iBomber = findCol(["bomber", "artillery"]);
    const iShooter = findCol(["shooter", "archer", "gunner"]);
    const iTroops = findCol(["troops", "troopfocus"]);
    const iHeroes = findCol(["4ssr", "ssrheroes", "heroes", "mainheroes"]);
    const iPower = findCol(["power", "bp"]);
    const useHeaderMap = iName >= 0 || iId >= 0 || iShield >= 0;

    state.roster = state.roster || [];
    let added = 0, updated = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      let row;
      if (useHeaderMap) {
        const name = (iName >= 0 ? cols[iName] : cols[0]) || "";
        if (!name) continue;
        const playerId = iId >= 0 ? (cols[iId] || "") : "";
        const alliance = (iAll >= 0 ? cols[iAll] : "") || "HAV";
        const shield = iShield >= 0 ? (cols[iShield] || "") : "";
        const bomber = iBomber >= 0 ? (cols[iBomber] || "") : "";
        const shooter = iShooter >= 0 ? (cols[iShooter] || "") : "";
        const hasPerTroop = Boolean(shield || bomber || shooter);
        const t11 = (iT11 >= 0 && cols[iT11]) ? cols[iT11] : (hasPerTroop ? computeT11Summary(shield, bomber, shooter) : "");
        const troops = (iTroops >= 0 && cols[iTroops]) ? cols[iTroops] : (hasPerTroop ? buildTroopsSummaryText(shield, bomber, shooter) : "");
        const heroes = iHeroes >= 0 ? (cols[iHeroes] || "") : "";
        const power = iPower >= 0 ? (cols[iPower] || "") : "";
        row = { playerId, name, alliance, t11, shield, bomber, shooter, troops, heroes, power };
      } else {
        if (!cols[0]) continue;
        row = { playerId: "", name: cols[0], alliance: cols[1] || "HAV", t11: cols[2] || "", shield: "", bomber: "", shooter: "", troops: cols[3] || "", heroes: cols[4] || "", power: cols[5] || "" };
      }
      const matchIdx = state.roster.findIndex(r =>
        (row.playerId && r.playerId && String(r.playerId).toLowerCase() === row.playerId.toLowerCase()) ||
        String(r.name || "").toLowerCase() === row.name.toLowerCase()
      );
      if (matchIdx >= 0) {
        const merged = Object.assign({}, state.roster[matchIdx]);
        Object.keys(row).forEach(k => { if (row[k] !== "" && row[k] !== undefined && row[k] !== null) merged[k] = row[k]; });
        if (merged.shield || merged.bomber || merged.shooter) {
          merged.t11 = computeT11Summary(merged.shield, merged.bomber, merged.shooter);
          merged.troops = buildTroopsSummaryText(merged.shield, merged.bomber, merged.shooter);
        }
        state.roster[matchIdx] = merged;
        updated++;
      } else {
        state.roster.push(row);
        added++;
      }
    }
    logAudit(`Imported VIP roster CSV (+${added} new, ${updated} updated)`, file.name || "", "add");
    saveState();
    if (typeof syncKV === "function") syncKV("roster");
    toast(`📥 CSV Synced: ${added} new · ${updated} updated!`);
    render();
  };
  reader.readAsText(file);
  e.target.value = "";
}

function exportRosterCSV() {
  const header = ["Player ID", "Name", "Alliance", "T11 Status", "Shield", "Bomber", "Shooter", "4★+ SSR Heroes", "Power", "Last Updated", "Last Changes"];
  const lines = [header.map(csvEscapeCell).join(",")];
  (state.roster || []).forEach(r => {
    lines.push([
      r.playerId || "",
      r.name || "",
      r.alliance || "",
      r.t11 || "",
      r.shield || "",
      r.bomber || "",
      r.shooter || "",
      r.heroes || "",
      r.power || "",
      r.updatedAt || "",
      r.lastChanges || ""
    ].map(csvEscapeCell).join(","));
  });
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `tension-roster-server201-${getServerTodayIso()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast("📤 Exported Tension's Roster CSV!");
}

function downloadRosterTemplateCSV() {
  const rows = [
    ["Player ID", "Name", "Alliance", "T11 Status", "Shield", "Bomber", "Shooter", "4★+ SSR Heroes", "Power", "Last Updated", "Last Changes"],
    ["10482931", "Sample Whale", "HAV", "All 3 T11", "FC 10 T11", "FC 10 T11", "FC 10 T11", "Tyronn, Ada, Wukong, Ryuichi Ito, Marcus, Otto", "520M", "20 Dec 2026", "New entry"],
    ["10991204", "Sample Fighter", "SoA", "No T11", "FC 9", "FC 8", "FC 9", "Phoenix, Sawyer, Veronica, Whisper", "310M", "20 Dec 2026", "Shooter: FC 8 -> FC 9"]
  ];
  const blob = new Blob(["\uFEFF" + rows.map(r => r.map(csvEscapeCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "tension-roster-template.csv";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast("📄 Downloaded Tension's CSV template!");
}
function addBoardPost(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const text = String(fd.get("text") || "").trim();
  if (!text) { toast("Please write a message before posting."); return; }
  const today = formatShortDate();
  const post = { channel: ui.activeChannel, author: state.vipUser ? state.vipUser.name : "Member", date: today, text };
  e.target.reset();
  submitToQueue("board", post, "board", () => {
    state.boardPosts = state.boardPosts || [];
    state.boardPosts.push(post);
    logAudit(`Posted to #${ui.activeChannel}`, text.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("boardPosts");
    toast("Posted to #" + ui.activeChannel);
    render();
  });
}
function openSuggestPosterModal() {
  if (!isLoggedIn()) { toast("🔒 Sign in via VIP Lounge first!"); navigate("vip"); return; }
  window._memberPosterData = "";
  openModal(`
    <h3>${hasPerm("gallery") ? "🖼️ Add Gallery Poster / Meme" : "📩 Suggest Poster / Meme for Approval"}</h3>
    <form onsubmit="submitMemberPoster(event)">
      <label class="field-label">Poster Title *</label>
      <input class="input" name="title" required placeholder="e.g. Server 201 War Banner">
      <label class="field-label">Image URL (https://...)</label>
      <input class="input" name="imgUrl" placeholder="Paste image link OR upload a file below">
      <label class="field-label">Or Upload Image File</label>
      <input type="file" accept="image/*" class="input" onchange="handleMemberPosterFile(event)">
      <div style="margin-top:0.9rem;display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn primary">${hasPerm("gallery") ? "Publish Poster" : "📩 Send for Approval"}</button>
      </div>
    </form>
  `);
}
function handleMemberPosterFile(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  uploadImageSmart(f, {
    maxDim: 1280,
    quality: 0.84,
    folder: "posters",
    allowR2: typeof hasPerm === "function" && hasPerm("gallery"),
    onDone: (src, info) => {
      window._memberPosterData = src;
      toast(`📁 Image ready (${info})!`);
    }
  });
}
function submitMemberPoster(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const title = String(fd.get("title") || "").trim();
  if (!title) { toast("Poster title is required."); return; }
  const src = String(fd.get("imgUrl") || "").trim() || window._memberPosterData || "";
  if (!src) { toast("Paste an image URL or upload an image file first."); return; }
  if (typeof isSafeImageUrl === "function" && !isSafeImageUrl(src)) { toast("Please upload a valid image or paste an http(s):// image URL."); return; }
  const poster = { id: "gx-" + Date.now(), title, img: src };
  window._memberPosterData = "";
  closeModal();
  submitToQueue("gallery", poster, "gallery", () => {
    state.galleryExtra = state.galleryExtra || [];
    state.galleryExtra.unshift(poster);
    logAudit("Published gallery poster", title.slice(0, 70), "add");
    saveState();
    if (typeof syncKV === "function") syncKV("galleryExtra");
    toast("🖼️ Poster published to Gallery!");
    render();
  });
}

function openPosterModal() { openFeaturedPosterModal("WANTED: New Inmates — Server 201", "./assets/bloomin-poster.jpg"); }
function openOmarPosterModal() { openFeaturedPosterModal("👑 OMAR: The 'NO' King — SoA Alliance R5", "./assets/omar-poster.jpg"); }
function openSamPosterModal() { openFeaturedPosterModal("🙄 SAM: Lazy & Cute — ROF R5", "./assets/sam-poster.jpg"); }
function openSqueakPosterModal() { openFeaturedPosterModal("⚔️ SQUEAK: Never Bow Down — NBD R5", "./assets/squeak-poster.jpg"); }
async function submitMigration(e) {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const gameId = String(fd.get("gameId") || "").trim();
  const rawInfo = String(fd.get("info") || "").trim();
  const fullInfo = gameId ? `ID: ${gameId} · ${rawInfo}` : rawInfo;
  const payload = { kind: String(fd.get("kind") || "Migration").trim(), name: String(fd.get("name") || "").trim(), info: fullInfo, body: String(fd.get("body") || "").trim() };
  if (!payload.name) { toast("Player name is required."); return; }
  await withButtonBusy(form, "Submitting...", async () => {
    let code = "201-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    if (typeof syncPublicSubmission === "function") {
      const liveCode = await syncPublicSubmission(payload);
      if (liveCode) code = liveCode;
    }
    mutateSilent(() => {
      state.submissions = state.submissions || {};
      state.submissions[code] = { kind: payload.kind, name: payload.name, info: payload.info, body: payload.body, status: "Pending review" };
    });
    openModal(`
      <h3>✅ Request Submitted!</h3>
      <p style="font-size:0.98rem;font-weight:700;color:#5be6b6;margin:0.65rem 0 0.4rem;">🛡️ A Server 201 Admin will contact you in-game!</p>
      <p style="font-size:0.84rem;color:var(--text-dim);margin:0 0 0.8rem;">We've saved your In-Game ID (<strong>${esc(gameId || "—")}</strong>). You can also keep this receipt code to check your status anytime:</p>
      <div style="font-size:1.4rem;font-weight:900;color:var(--gold);text-align:center;padding:0.7rem;background:var(--bg-2);border-radius:10px;border:1px solid var(--border);margin:0.5rem 0 0.9rem;">${esc(code)}</div>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;">
        <button type="button" class="btn" onclick="copyTextValue('${escJs(code)}','Receipt code copied!')">📋 Copy Code</button>
        <button type="button" class="btn primary" onclick="closeModal(true)">Done</button>
      </div>
    `);
    form.reset();
  });
}
async function lookupReceipt(e) {
  e.preventDefault();
  const form = e.target;
  const code = String(new FormData(form).get("code") || "").trim().toUpperCase();
  if (!code) return;
  await withButtonBusy(form, "Checking...", async () => {
    let hit = null;
    if (typeof _apiLive !== "undefined" && _apiLive && typeof fetchPublicReceipt === "function") {
      hit = await fetchPublicReceipt(code);
      if (hit) mutateSilent(() => { state.submissions[code] = hit; });
    }
    if (!hit) hit = state.submissions[code];
    const el = document.getElementById("receipt-out");
    if (!el) return;
    el.innerHTML = hit ? `<div class="card glow"><strong>${esc(code)}</strong> · <span class="chip">${esc(hit.status)}</span><div style="font-size:0.84rem;color:var(--text-dim);margin-top:0.35rem;">${esc(hit.kind)} — ${esc(hit.name)} (${esc(hit.info)})</div></div>` : `<div style="color:var(--rose);">Receipt code not found.</div>`;
  });
}
