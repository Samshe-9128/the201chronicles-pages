// Alliance Roster, Dossier, CSV Import/Export & Troop Calculations (extracted verbatim — Phase 5C)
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
    const findCol = (aliases, excludeIdx = -1) => {
      const exact = headers.findIndex((h, idx) => idx !== excludeIdx && aliases.includes(h));
      if (exact >= 0) return exact;
      return headers.findIndex((h, idx) => idx !== excludeIdx && aliases.some(a => a.length > 3 && h.includes(a)));
    };
    const iId = findCol(["playerid", "ingameid", "idno", "uid", "id"]);
    const iName = findCol(["name", "playername", "player", "ign", "username"], iId);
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
