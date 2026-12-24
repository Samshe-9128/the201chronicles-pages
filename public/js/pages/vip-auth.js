// VIP Lounge, Login, Registration & Authentication (extracted verbatim — Phase 5B)
function getAuthAllianceAccent(code) {
  const map = { HAV: "#f5c451", SoA: "#fb7185", ROF: "#36d6a0", NBD: "#68b5ff" };
  return map[code] || "#f5c451";
}

function switchVipAuthMode(mode) {
  ui.vipAuthMode = mode === "signup" ? "signup" : "signin";
  render();
}

function selectAuthAlliance(code, btnEl) {
  ui.vipAuthAlliance = code;
  const shell = document.getElementById("auth-gate-shell");
  if (!shell) return;
  shell.querySelectorAll("input[name='alliance']").forEach(inp => { inp.value = code; });
  shell.querySelectorAll(".auth-al-chip").forEach(b => {
    const active = b.dataset.al === code;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", active ? "true" : "false");
  });
  const card = document.getElementById("auth-live-id-card");
  if (card) {
    card.style.setProperty("--al-accent", getAuthAllianceAccent(code));
    card.classList.remove("pulse-pop");
    void card.offsetWidth;
    card.classList.add("pulse-pop");
  }
  const badge = document.getElementById("auth-card-al-badge");
  if (badge) badge.textContent = code;
  const alObj = getAlliances().find(a => a.code === code);
  const sub = document.getElementById("auth-card-al-name");
  if (sub && alObj) sub.textContent = alObj.name;
}

function toggleAuthPass(btn) {
  const wrap = btn && btn.closest(".auth-input-shell");
  const inp = wrap && wrap.querySelector("input");
  if (!inp) return;
  const show = inp.type === "password";
  inp.type = show ? "text" : "password";
  btn.textContent = show ? "🙈" : "👁️";
  btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
}

const _RESERVED_USERNAMES_UI = new Set([
  "admin", "owner", "root", "system", "mod", "moderator", "staff", "support", "cellblock"
]);
let _authUserTimer = null;
let _authUserSeq = 0;
let _authUserLastChecked = "";
let _authUserLastState = "idle"; // "idle" | "checking" | "available" | "taken" | "reserved" | "invalid"

function _updateSignupSubmitState(formEl) {
  if (!formEl || formEl.dataset.authMode !== "signup") return;
  const submitBtn = formEl.querySelector("button[type='submit']");
  if (!submitBtn || submitBtn.dataset.busy === "1") return;
  const passVal = String((formEl.querySelector("input[name='pass']") || {}).value || "");
  const pass2Val = String((formEl.querySelector("input[name='pass2']") || {}).value || "");
  const blockedUser = _authUserLastState === "taken" || _authUserLastState === "reserved" || _authUserLastState === "invalid";
  const badMatch = Boolean(pass2Val && pass2Val !== passVal);
  submitBtn.disabled = blockedUser || badMatch;
}

function _scheduleSignupUsernameCheck(formEl, rawUser) {
  const statusEl = document.getElementById("auth-user-status");
  if (!statusEl) return;
  const u = String(rawUser || "").trim();
  clearTimeout(_authUserTimer);

  if (!u) {
    _authUserLastChecked = "";
    _authUserLastState = "idle";
    statusEl.textContent = "";
    statusEl.className = "auth-user-status";
    _updateSignupSubmitState(formEl);
    return;
  }
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(u)) {
    _authUserLastChecked = u;
    _authUserLastState = "invalid";
    statusEl.textContent = "✕ 3–30 chars: letters, numbers, . _ - only";
    statusEl.className = "auth-user-status bad";
    _updateSignupSubmitState(formEl);
    return;
  }
  if (_RESERVED_USERNAMES_UI.has(u.toLowerCase())) {
    _authUserLastChecked = u;
    _authUserLastState = "reserved";
    statusEl.textContent = "✕ Reserved username — choose another";
    statusEl.className = "auth-user-status bad";
    _updateSignupSubmitState(formEl);
    return;
  }
  if (u === _authUserLastChecked && (_authUserLastState === "available" || _authUserLastState === "taken")) {
    _updateSignupSubmitState(formEl);
    return;
  }

  _authUserLastState = "checking";
  statusEl.textContent = "◌ Checking availability...";
  statusEl.className = "auth-user-status checking";
  const seq = ++_authUserSeq;

  _authUserTimer = setTimeout(async () => {
    const inp = formEl.querySelector("input[name='username']");
    if (!inp || !inp.isConnected || String(inp.value || "").trim() !== u) return;

    let res = null;
    if (typeof _apiLive !== "undefined" && _apiLive && typeof apiCheckUsername === "function") {
      res = await apiCheckUsername(u);
    } else {
      const takenLocal = (state.admins || []).some(a => String(a.username || "").toLowerCase() === u.toLowerCase());
      res = { ok: true, available: !takenLocal, reason: takenLocal ? "taken" : "available" };
    }

    // Out-of-order guard: only apply if this is still the latest check and matches the live input value
    const liveInp = formEl.querySelector("input[name='username']");
    const liveStatus = document.getElementById("auth-user-status");
    if (seq !== _authUserSeq || !liveInp || !liveInp.isConnected || !liveStatus) return;
    if (String(liveInp.value || "").trim() !== u) return;

    _authUserLastChecked = u;
    if (res && res.ok) {
      if (res.available) {
        _authUserLastState = "available";
        liveStatus.textContent = "✓ Available";
        liveStatus.className = "auth-user-status ok";
      } else if (res.reason === "reserved") {
        _authUserLastState = "reserved";
        liveStatus.textContent = "✕ Reserved username — choose another";
        liveStatus.className = "auth-user-status bad";
      } else if (res.reason === "invalid") {
        _authUserLastState = "invalid";
        liveStatus.textContent = "✕ Invalid format (3–30 chars: letters, numbers, . _ -)";
        liveStatus.className = "auth-user-status bad";
      } else {
        _authUserLastState = "taken";
        liveStatus.textContent = "✕ Already taken — try another or sign in";
        liveStatus.className = "auth-user-status bad";
      }
    } else if (res && res.status === 429) {
      _authUserLastState = "idle";
      liveStatus.textContent = "⏳ Too many checks — wait a moment";
      liveStatus.className = "auth-user-status checking";
    } else {
      _authUserLastState = "idle";
      liveStatus.textContent = "";
      liveStatus.className = "auth-user-status";
    }
    _updateSignupSubmitState(formEl);
  }, 360);
}

function syncAuthCardPreview(formEl) {
  if (!formEl) return;
  const mode = formEl.dataset.authMode || "signin";
  const nameVal = String((formEl.querySelector("input[name='label']") || formEl.querySelector("input[name='name']") || {}).value || "").trim();
  const userVal = String((formEl.querySelector("input[name='username']") || formEl.querySelector("input[name='name']") || {}).value || "").trim();
  const passVal = String((formEl.querySelector("input[name='pass']") || {}).value || "");
  const pass2El = formEl.querySelector("input[name='pass2']");
  const pass2Val = pass2El ? String(pass2El.value || "") : "";

  const nameOut = document.getElementById("auth-card-callsign");
  const handleOut = document.getElementById("auth-card-handle");
  const statusOut = document.getElementById("auth-card-status");
  const progFill = document.getElementById("auth-step-fill");

  if (nameOut) nameOut.textContent = nameVal || (mode === "signup" ? "NEW RECRUIT" : "CELLBLOCK AGENT");
  if (handleOut) handleOut.textContent = userVal ? ("@" + userVal.replace(/^@/, "")) : "@server201";

  let pct = 25; // Alliance pre-selected
  if (nameVal || userVal) pct += 30;
  if (passVal.length >= (mode === "signup" ? 8 : 3)) pct += (mode === "signup" ? 25 : 45);
  if (mode === "signup" && pass2Val && pass2Val === passVal && passVal.length >= 8) pct += 20;
  if (progFill) progFill.style.width = Math.min(100, pct) + "%";

  if (statusOut) {
    if (pct >= 100) {
      statusOut.textContent = mode === "signup" ? "● READY TO FORGE PASS" : "● READY TO UNLOCK";
      statusOut.classList.add("is-ready");
    } else if (nameVal || userVal) {
      statusOut.textContent = "◌ AWAITING PASSKEY";
      statusOut.classList.remove("is-ready");
    } else {
      statusOut.textContent = "◌ STANDBY · ENTER CALLSIGN";
      statusOut.classList.remove("is-ready");
    }
  }

  // Password strength + match meter + live username availability on Sign Up
  if (mode === "signup") {
    _scheduleSignupUsernameCheck(formEl, userVal);
    let score = 0;
    if (passVal.length >= 8) score++;
    if (/[A-Z]/.test(passVal) && /[a-z]/.test(passVal)) score++;
    if (/\d/.test(passVal)) score++;
    if (/[^A-Za-z0-9]/.test(passVal) || passVal.length >= 12) score++;
    const labels = ["Enter 8+ chars", "Weak Key", "Guarded Key", "Warden Key", "T11 Fortress"];
    const bar = document.getElementById("auth-strength-meter");
    const lbl = document.getElementById("auth-strength-lbl");
    if (bar) bar.dataset.level = String(passVal ? Math.max(1, score) : 0);
    if (lbl) lbl.textContent = passVal ? labels[Math.max(1, score)] : labels[0];
    const matchBadge = document.getElementById("auth-match-badge");
    if (matchBadge) {
      if (!pass2Val) { matchBadge.textContent = ""; matchBadge.className = "auth-match-badge"; }
      else if (pass2Val === passVal) { matchBadge.textContent = "✓ Keys match"; matchBadge.className = "auth-match-badge ok"; }
      else { matchBadge.textContent = "✕ Keys differ"; matchBadge.className = "auth-match-badge bad"; }
    }
    _updateSignupSubmitState(formEl);
  }

  const errBox = document.getElementById("auth-inline-error");
  if (errBox && errBox.style.display !== "none") errBox.style.display = "none";
}

function renderVIP() {
  if (!state.vipUser) {
    const mode = ui.vipAuthMode === "signup" ? "signup" : "signin";
    const alliances = getAlliances();
    const selAl = ui.vipAuthAlliance && alliances.some(a => a.code === ui.vipAuthAlliance)
      ? ui.vipAuthAlliance
      : ((alliances[0] && alliances[0].code) || "HAV");
    const selAlObj = alliances.find(a => a.code === selAl) || { code: selAl, name: "Server 201" };
    const accent = getAuthAllianceAccent(selAl);

    const alliancePickerHtml = `
      <div class="auth-alliance-grid" role="group" aria-label="${esc(t("vip.allianceLabel"))}">
        ${alliances.map(a => {
          const isAct = a.code === selAl;
          const col = getAuthAllianceAccent(a.code);
          return `<button type="button" class="auth-al-chip ${isAct ? "active" : ""}" data-al="${esc(a.code)}" style="--al-accent:${col};" aria-pressed="${isAct ? "true" : "false"}" onclick="selectAuthAlliance('${escJs(a.code)}', this)">
            <span class="auth-al-dot" aria-hidden="true"></span>
            <span class="auth-al-code">${esc(a.code)}</span>
          </button>`;
        }).join("")}
      </div>`;

    return `
    <section id="auth-gate-shell" class="auth-gate-shell">
      <div class="auth-gate-head">
        <div>
          <div class="kicker">${esc(t("vip.kicker"))} · SECURITY GATEHOUSE</div>
          <h1 style="margin:0.15rem 0 0.25rem;">${esc(t("vip.title"))}</h1>
          <p style="color:var(--text-dim);margin:0;font-size:0.9rem;">${esc(t("vip.desc"))}</p>
        </div>
        <div class="auth-mode-tabs ${mode === "signup" ? "is-signup" : ""}" role="tablist" aria-label="Authentication Mode">
          <span class="auth-mode-slider" aria-hidden="true"></span>
          <button type="button" role="tab" aria-selected="${mode === "signin" ? "true" : "false"}" class="auth-mode-btn ${mode === "signin" ? "active" : ""}" onclick="switchVipAuthMode('signin')">🔐 Sign In</button>
          <button type="button" role="tab" aria-selected="${mode === "signup" ? "true" : "false"}" class="auth-mode-btn ${mode === "signup" ? "active" : ""}" onclick="switchVipAuthMode('signup')">✨ Create Pass</button>
        </div>
      </div>

      <div class="auth-stage-grid">
        <div class="auth-id-stage">
          <div id="auth-live-id-card" class="auth-id-card" style="--al-accent:${accent};">
            <div class="auth-scan-beam" aria-hidden="true"></div>
            <div class="auth-id-top">
              <div class="auth-id-brand">
                <span class="auth-id-chip">201</span>
                <div>
                  <div class="auth-id-org">CELLBLOCK 201</div>
                  <div class="auth-id-sub">SERVER 201 · CLEARANCE PASS</div>
                </div>
              </div>
              <span id="auth-card-al-badge" class="auth-id-al-badge">${esc(selAl)}</span>
            </div>

            <div class="auth-id-body">
              <div class="auth-id-avatar" aria-hidden="true">${mode === "signup" ? "🪪" : "🛡️"}</div>
              <div class="auth-id-identity">
                <div id="auth-card-callsign" class="auth-id-callsign">${mode === "signup" ? "NEW RECRUIT" : "CELLBLOCK AGENT"}</div>
                <div id="auth-card-handle" class="auth-id-handle">@server201</div>
                <div id="auth-card-al-name" class="auth-id-al-name">${esc(selAlObj.name)}</div>
              </div>
            </div>

            <div class="auth-id-progress-wrap">
              <div class="auth-id-prog-meta">
                <span id="auth-card-status" class="auth-card-status">◌ STANDBY · ENTER CALLSIGN</span>
                <span class="auth-id-mode-tag">${mode === "signup" ? "NEW MEMBER" : "GATEHOUSE"}</span>
              </div>
              <div class="auth-step-track"><div id="auth-step-fill" class="auth-step-fill" style="width:25%;"></div></div>
            </div>

            <div class="auth-id-footer">
              <div class="auth-barcode" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
              <span class="auth-id-stamp">UTC-02:00 · VERIFIED</span>
            </div>
          </div>

          <div class="auth-perks-strip">
            <div class="auth-perk-item"><span>🏆</span><span>Tension's T11 &amp; 4★+ SSR Roster</span></div>
            <div class="auth-perk-item"><span>📩</span><span>Submit News, Videos &amp; Riddles</span></div>
            <div class="auth-perk-item"><span>🛡️</span><span>Instant Admin Board Access</span></div>
          </div>
        </div>

        <div id="auth-form-card" class="card auth-form-card ${mode === "signup" ? "glow" : "gold"}">
          <div id="auth-vault-overlay" class="auth-vault-overlay" aria-live="polite" hidden>
            <div class="auth-radar">
              <div class="auth-radar-ring outer"></div>
              <div class="auth-radar-ring inner"></div>
              <div id="auth-radar-core" class="auth-radar-core">🔐</div>
            </div>
            <div id="auth-vault-title" class="auth-vault-title">Authenticating…</div>
            <div id="auth-vault-step" class="auth-vault-step">Scanning Server 201 Credentials…</div>
            <div class="auth-vault-bar"><div id="auth-vault-fill" class="auth-vault-fill"></div></div>
          </div>

          <div id="auth-inline-error" class="auth-inline-error" role="alert" style="display:none;"></div>

          ${mode === "signin" ? `
          <div class="auth-panel-anim" key="signin">
            <div class="auth-panel-head">
              <h2 style="margin:0;font-size:1.3rem;">${esc(t("vip.signInTitle"))}</h2>
              <p style="margin:0.2rem 0 0;font-size:0.83rem;color:var(--text-dim);">Present your callsign and passkey to unlock the VIP Lounge or Admin Board.</p>
            </div>
            <form data-auth-mode="signin" onsubmit="vipSignIn(event)" oninput="syncAuthCardPreview(this)">
              <input type="hidden" name="alliance" value="${esc(selAl)}">
              <label class="field-label">${esc(t("vip.allianceLabel"))}</label>
              ${alliancePickerHtml}

              <label class="field-label">${esc(t("vip.usernameLabel"))}</label>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">👤</span>
                <input class="input auth-input" name="name" required autocomplete="username" placeholder="e.g. bloomin201 / your username">
              </div>

              <label class="field-label">${esc(t("vip.passwordLabel"))}</label>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">🔑</span>
                <input class="input auth-input" type="password" name="pass" required autocomplete="current-password" placeholder="${esc(t("vip.passwordPh"))}">
                <button type="button" class="auth-pass-toggle" aria-label="Show password" onclick="toggleAuthPass(this)">👁️</button>
              </div>

              <button type="submit" class="btn gold auth-submit-btn">
                <span>🔓 ${esc(t("vip.signInSubmit"))}</span>
                <span class="auth-btn-arrow" aria-hidden="true">→</span>
              </button>
            </form>
            <div class="auth-switch-hint">
              New to Cellblock 201?
              <button type="button" class="auth-text-link" onclick="switchVipAuthMode('signup')">Forge a Free Member Pass ✨</button>
            </div>
          </div>
          ` : `
          <div class="auth-panel-anim" key="signup">
            <div class="auth-panel-head">
              <h2 style="margin:0;font-size:1.3rem;">${esc(t("vip.registerTitle"))}</h2>
              <p style="margin:0.2rem 0 0;font-size:0.83rem;color:var(--text-dim);">Forge your Server 201 Member Pass in seconds — free forever.</p>
            </div>
            <form data-auth-mode="signup" onsubmit="memberRegister(event)" oninput="syncAuthCardPreview(this)">
              <input type="hidden" name="alliance" value="${esc(selAl)}">
              <label class="field-label">${esc(t("vip.allianceLabel"))}</label>
              ${alliancePickerHtml}

              <div class="auth-two-col">
                <div>
                  <label class="field-label">${esc(t("vip.inGameNameLabel"))}</label>
                  <div class="auth-input-shell">
                    <span class="auth-in-ic" aria-hidden="true">⚔️</span>
                    <input class="input auth-input" name="label" required placeholder="e.g. Alex">
                  </div>
                </div>
                <div>
                  <label class="field-label">${esc(t("vip.chooseUserLabel"))}</label>
                  <div class="auth-input-shell">
                    <span class="auth-in-ic" aria-hidden="true">@</span>
                    <input class="input auth-input" name="username" required minlength="3" maxlength="30" autocomplete="username" placeholder="e.g. alex201">
                  </div>
                  <div id="auth-user-status" class="auth-user-status" aria-live="polite"></div>
                </div>
              </div>

              <div class="auth-two-col">
                <div>
                  <label class="field-label">Server #</label>
                  <div class="auth-input-shell">
                    <span class="auth-in-ic" aria-hidden="true">🌐</span>
                    <input class="input auth-input" name="serverNo" required maxlength="20" value="201" placeholder="e.g. 201">
                  </div>
                </div>
                <div>
                  <label class="field-label">Game ID #</label>
                  <div class="auth-input-shell">
                    <span class="auth-in-ic" aria-hidden="true">🪪</span>
                    <input class="input auth-input" name="gameId" required maxlength="40" placeholder="e.g. 10482951">
                  </div>
                </div>
              </div>

              <label class="field-label">${esc(t("vip.choosePassLabel"))}</label>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">🔑</span>
                <input class="input auth-input" type="password" name="pass" required minlength="8" autocomplete="new-password" placeholder="Min 8 chars">
                <button type="button" class="auth-pass-toggle" aria-label="Show password" onclick="toggleAuthPass(this)">👁️</button>
              </div>
              <div class="auth-strength-row">
                <div id="auth-strength-meter" class="auth-strength-meter" data-level="0">
                  <span></span><span></span><span></span><span></span>
                </div>
                <span id="auth-strength-lbl" class="auth-strength-lbl">Enter 8+ chars</span>
              </div>

              <div class="auth-confirm-label-row">
                <label class="field-label" style="margin:0;">${esc(t("vip.confirmPassLabel"))}</label>
                <span id="auth-match-badge" class="auth-match-badge"></span>
              </div>
              <div class="auth-input-shell">
                <span class="auth-in-ic" aria-hidden="true">🛡️</span>
                <input class="input auth-input" type="password" name="pass2" required minlength="8" autocomplete="new-password" placeholder="${esc(t("vip.passwordPh"))}">
                <button type="button" class="auth-pass-toggle" aria-label="Show password" onclick="toggleAuthPass(this)">👁️</button>
              </div>

              <button type="submit" class="btn primary auth-submit-btn">
                <span>⚡ ${esc(t("vip.registerBtn"))}</span>
                <span class="auth-btn-arrow" aria-hidden="true">→</span>
              </button>
            </form>
            <div class="auth-switch-hint">
              Already have a Cellblock Pass?
              <button type="button" class="auth-text-link" onclick="switchVipAuthMode('signin')">Sign In at Gatehouse 🔐</button>
            </div>
          </div>
          `}
        </div>
      </div>
    </section>`;
  }

  const t11Filter = ui.rosterT11Filter || "All";
  const rows = (Array.isArray(state.roster) ? state.roster : []).filter(r => {
    if (ui.rosterAlliance !== "All" && r.alliance !== ui.rosterAlliance) return false;
    const t11Str = String(r.t11 || "").trim().toLowerCase();
    if (t11Filter === "All3" && t11Str !== "all 3 t11") return false;
    if (t11Filter === "AnyT11" && (t11Str === "no t11" || t11Str === "no" || !t11Str)) return false;
    if (t11Filter === "NoT11" && t11Str !== "no t11" && t11Str !== "no" && t11Str !== "") return false;
    if (ui.rosterQ) {
      const hay = [r.playerId, r.name, r.alliance, r.heroes, r.troops, r.t11, r.shield, r.bomber, r.shooter, r.power].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(ui.rosterQ.toLowerCase())) return false;
    }
    return true;
  });
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("vip.unlockedKicker"))} · ${esc(state.vipUser.name)} (${esc(state.vipUser.alliance)})</div>
      <h1>${esc(t("vip.rosterTitle"))}</h1>
      <p style="color:var(--text-dim);margin:0;">${esc(t("vip.rosterDesc"))}</p>
    </div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      ${!isSamAdmin() ? `<button class="btn gold" onclick="openVipDossierModal()">✨ Submit My Profile</button>` : ""}
      ${isSamAdmin() ? `<button class="btn primary" onclick="navigate('admin')">${isOwner() ? "👑 Owner Hub" : "🛡️ Admin Hub"}${getVisiblePendingCount() ? ` (${getVisiblePendingCount()})` : ""}</button>` : ""}<button class="btn" onclick="openManageHomeModal()" title="Manage Home">⚙️ Manage Home</button>${!isOwner() ? `<button class="btn" onclick="openChangePasswordModal()" title="Change Password">🔑 Password</button>` : ""}<button class="btn" onclick="vipSignOut()" title="Lock VIP" aria-label="Lock VIP">🔒</button>
    </div>
  </div>
  ${isSamAdmin() ? (() => {
    const own = typeof isOwner === "function" && isOwner();
    const uKey = String((state.vipUser && state.vipUser.username) || "").trim().toLowerCase();
    const linkedWardenId = (uKey && state.accountWardens && state.accountWardens[uKey]) || "";
    const pend = typeof getVisiblePendingCount === "function" ? getVisiblePendingCount() : 0;
    return `<div class="card gold" style="margin-bottom:1.15rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.65rem;flex-wrap:wrap;margin-bottom:0.65rem;">
        <div>
          <h3 style="margin:0;">${own ? "👑 Owner Hub" : "🛡️ Admin Hub"}</h3>
          <p style="font-size:0.82rem;color:var(--text-dim);margin:0.18rem 0 0;">${own ? "Manage everything on Cellblock 201 from one place — Inbox, News, Events, Board, Gallery, Accounts &amp; Site Settings." : "Manage Inbox approvals, News, Events, Gift Codes, Polls, Board &amp; Gallery from one place."}</p>
        </div>
        <span class="chip ${own ? "gold" : ""}">${own ? "👑 Owner" : "🛡️ Admin"}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
        <button type="button" class="btn primary" style="font-size:0.8rem;" onclick="navigate('admin')">${own ? "👑 Open Owner Hub" : "🛡️ Open Admin Hub"}${pend ? ` (${pend} pending)` : ""} →</button>
        <button type="button" class="btn" style="font-size:0.8rem;" onclick="openProfileByIdentity('${escJs(uKey)}','${escJs(state.vipUser.name || "")}','${escJs(linkedWardenId)}')">📸 My Profile</button>
        <button type="button" class="btn" style="font-size:0.8rem;" onclick="openEditMyProfileModal()">✏️ Edit Profile</button>
        <button type="button" class="btn" style="font-size:0.8rem;" onclick="openMemberGalleryModal()">➕ Upload Photo</button>
        <button type="button" class="btn" style="font-size:0.8rem;" onclick="openPersonalInbox()">🔔 My Inbox</button>
        <button type="button" class="btn" style="font-size:0.8rem;" onclick="openManageHomeModal()">⚙️ Manage Home</button>
        <button type="button" class="btn" style="font-size:0.8rem;" onclick="navigate('help')">❓ Help Center</button>
      </div>
    </div>`;
  })() : ""}
  ${!isSamAdmin() ? (() => {
    const uKey = String((state.vipUser && state.vipUser.username) || "").trim().toLowerCase();
    const accProf = (uKey && state.accountProfiles && state.accountProfiles[uKey]) || {};
    const serverNo = String((state.vipUser && state.vipUser.serverNo) || accProf.serverNo || "201").trim();
    const gameId = String((state.vipUser && state.vipUser.gameId) || accProf.gameId || "").trim();
    const allianceCode = String((state.vipUser && state.vipUser.alliance) || accProf.alliance || "").trim();
    const aRank = typeof getAccountRank === "function" ? getAccountRank(uKey) : "";
    const linkedWardenId = (uKey && state.accountWardens && state.accountWardens[uKey]) || "";
    const linkedWarden = linkedWardenId && typeof getWardens === "function"
      ? getWardens().find(w => w && String(w.id || "").toLowerCase() === String(linkedWardenId).toLowerCase())
      : null;
    const myNameLower = String((state.vipUser && state.vipUser.name) || "").replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
    const myRosterIdx = (Array.isArray(state.roster) ? state.roster : []).findIndex(r => {
      if (!r) return false;
      if (gameId && r.playerId && String(r.playerId).trim().toLowerCase() === gameId.toLowerCase()) return true;
      const rName = String(r.name || "").trim().toLowerCase();
      return Boolean(rName && ((myNameLower && rName === myNameLower) || (uKey && rName === uKey)));
    });
    return `<div class="card glow" style="margin-bottom:1.15rem;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.65rem;">
      <div>
        <h3 style="margin:0;">${esc(t("vip.memberHubTitle"))}</h3>
        <p style="font-size:0.82rem;color:var(--text-dim);margin:0.18rem 0 0;">${esc(t("vip.memberHubDesc"))}</p>
      </div>
      <div style="display:flex;gap:0.35rem;flex-wrap:wrap;align-items:center;">
        <span class="chip">🔐 Member</span>
        ${aRank ? `<span class="chip gold">${aRank === "R5" ? "👑 R5" : "⚔️ R4"}</span>` : ""}
        ${linkedWarden ? `<span class="chip gold">🔗 ${esc(linkedWarden.name)}</span>` : ""}
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;padding:0.55rem 0.75rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);margin-bottom:0.75rem;font-size:0.82rem;">
      ${uKey ? `<span class="chip notranslate">@${esc(uKey)}</span>` : ""}
      ${allianceCode ? `<span class="chip">⚔️ ${esc(allianceCode)}</span>` : ""}
      <span class="chip">🌐 Server #${esc(serverNo)}</span>
      ${gameId ? `<span class="chip gold notranslate" title="Permanent Game ID">🪪 ID: ${esc(gameId)}</span>` : `<span style="color:var(--text-muted);font-size:0.78rem;">🪪 Permanent Game ID not set</span>`}
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.45rem;margin-bottom:0.65rem;">
      <button type="button" class="btn primary" style="font-size:0.78rem;" onclick="openProfileByIdentity('${escJs(uKey)}','${escJs(state.vipUser.name || "")}','${escJs(linkedWardenId)}')">📸 My Profile</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openEditMyProfileModal()">✏️ Edit Profile</button>
      <button type="button" class="btn gold" style="font-size:0.78rem;" onclick="openMemberGalleryModal()">➕ Upload Photo</button>
      ${myRosterIdx >= 0 ? `<button type="button" class="btn" style="font-size:0.78rem;" onclick="openRosterDossierModal(${myRosterIdx})">🛡️ My Roster Card</button>` : ""}
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="navigate('board')">💬 Community Board</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="navigate('report')">🚨 Report Issue</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openPersonalInbox()">🔔 My Inbox</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openManageHomeModal()">⚙️ Manage Home</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="navigate('help')">❓ Help Center</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
      <button type="button" class="btn gold" style="font-size:0.78rem;" onclick="openSuggestNewsModal()">${esc(t("news.suggestStory"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSubmitRiddleModal()">${esc(t("whoami.addRiddle"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSuggestTriviaModal()">${esc(t("arcade.suggestTrivia"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSubmitCourtModal()">${esc(t("arcade.suggestCourt"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openAddPollModal()">${esc(t("hub.suggestPoll"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openEventModal()">${esc(t("alliances.suggestEvent"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openAddGiftCodeModal()">${esc(t("hub.giftCodes"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openSuggestPosterModal()">${esc(t("gallery.suggestPoster"))}</button>
      <button type="button" class="btn" style="font-size:0.78rem;" onclick="openAddVideoModal()">${esc(t("omar.addVideo"))}</button>
    </div>
  </div>
  <div class="vip-submit-banner" style="margin-bottom:1.15rem;">
    <div style="min-width:0;flex:1 1 220px;">
      <h3 style="margin:0 0 0.25rem;">${esc(t("vip.t11ReqTitle"))}</h3>
      <p style="font-size:0.84rem;color:var(--text-dim);margin:0;">Update or submit your In-Game ID, FC 8/9/10 &amp; T11 troop tiers, and 4★+ SSR heroes.</p>
      <div class="vip-submit-banner-pills">
        <span class="vip-submit-pill">🆔 ID No.</span>
        <span class="vip-submit-pill">🛡️ Shield · 💣 Bomber · 🎯 Shooter</span>
        <span class="vip-submit-pill">⭐ 4★+ SSR Heroes</span>
      </div>
    </div>
    <button type="button" class="btn gold" onclick="openVipDossierModal()">✨ Open Interactive Form</button>
  </div>`;
  })() : ""}
  <div style="display:flex;gap:0.6rem;flex-wrap:wrap;margin-bottom:1rem;">
    <select class="select" style="width:auto;" onchange="cancelPendingSearchRender();ui.rosterAlliance=this.value;render()">
      <option value="All">${esc(t("vip.allAlliances"))}</option>
      ${getAlliances().map(a=>`<option value="${esc(a.code)}" ${ui.rosterAlliance===a.code?"selected":""}>${esc(a.code)}</option>`).join("")}
    </select>
    <select class="select" style="width:auto;" onchange="cancelPendingSearchRender();ui.rosterT11Filter=this.value;render()">
      <option value="All" ${t11Filter==="All"?"selected":""}>All Troop Tiers</option>
      <option value="All3" ${t11Filter==="All3"?"selected":""}>👑 All 3 T11</option>
      <option value="AnyT11" ${t11Filter==="AnyT11"?"selected":""}>⚡ Has T11</option>
      <option value="NoT11" ${t11Filter==="NoT11"?"selected":""}>🛡️ FC Only (No T11)</option>
    </select>
    <input id="roster-search-inp" class="input" style="max-width:320px;" placeholder="${esc(t("vip.searchPh"))}" aria-label="${esc(t("vip.searchPh"))}" value="${esc(ui.rosterQ)}" oninput="ui.rosterQ=this.value;renderKeepFocusDebounced(this,150)">
  </div>
  <div class="table-wrap">
    <table>
      <thead><tr><th>${esc(t("vip.colPlayer"))}</th><th>${esc(t("vip.colAlliance"))}</th><th>${esc(t("vip.colT11"))}</th><th>${esc(t("vip.colTroops"))}</th><th>${esc(t("vip.colHeroes"))}</th><th>${esc(t("vip.colPower"))}</th></tr></thead>
      <tbody>
        ${rows.map(r => {
          const rIdx = state.roster.indexOf(r);
          const hasPerTroop = Boolean(r.shield || r.bomber || r.shooter);
          const sP = hasPerTroop ? parseTroopCell(r.shield) : null;
          const bP = hasPerTroop ? parseTroopCell(r.bomber) : null;
          const shP = hasPerTroop ? parseTroopCell(r.shooter) : null;
          const isAll3 = r.t11 === "All 3 T11" || (sP && bP && shP && sP.t11 && bP.t11 && shP.t11);
          const hList = getRosterHeroList(r.heroes);
          const heroesPreview = hList.length > 4
            ? `${esc(hList.slice(0, 3).join(", "))} <span class="rf-badge gold" style="font-size:0.68rem;padding:0.1rem 0.4rem;">+${hList.length - 3} more</span>`
            : esc(r.heroes || "—");
          const troopsCell = hasPerTroop
            ? `<div class="roster-troop-tags">
                <span class="roster-troop-tag ${sP.t11 ? "is-t11" : ""}">🛡️ ${esc(r.shield || "Below FC 8")}</span>
                <span class="roster-troop-tag ${bP.t11 ? "is-t11" : ""}">💣 ${esc(r.bomber || "Below FC 8")}</span>
                <span class="roster-troop-tag ${shP.t11 ? "is-t11" : ""}">🎯 ${esc(r.shooter || "Below FC 8")}</span>
              </div>`
            : esc(r.troops || "—");
          return `<tr>
            <td><button type="button" class="roster-player-link" onclick="openRosterDossierModal(${rIdx})" title="View full combat dossier"><span class="rpl-name">${esc(r.name)}</span>${r.playerId ? `<span class="rpl-id">ID: ${esc(r.playerId)}</span>` : ""}</button></td>
            <td><span class="chip">${esc(r.alliance)}</span></td>
            <td><span class="rf-badge ${isAll3 ? "gold" : (String(r.t11 || "").toLowerCase() === "no t11" ? "" : "mint")}">${isAll3 ? "👑 All 3 T11" : esc(r.t11 || "—")}</span></td>
            <td>${troopsCell}</td>
            <td>${heroesPreview}</td>
            <td>${esc(r.power || "—")}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>
  ${(() => {
    const mine = (state.mySubmissions || []).filter(m => !state.vipUser || m.by === state.vipUser.name);
    if (!mine.length) return "";
    return `<div class="card" style="margin-top:1.25rem;">
      <h3>${esc(t("vip.mySubsTitle"))} (${mine.length})</h3>
      <div style="display:flex;flex-direction:column;gap:0.5rem;margin-top:0.65rem;">
        ${mine.slice(0, 12).map(m => {
          const stCol = m.status === "Approved" ? "#5be6b6" : (m.status === "Rejected" ? "var(--rose)" : "var(--gold)");
          const icon = m.status === "Approved" ? "✅" : (m.status === "Rejected" ? "✕" : "⏳");
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;padding:0.55rem 0.75rem;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);font-size:0.84rem;flex-wrap:wrap;">
            <span><span class="chip">${esc(m.kind.toUpperCase())}</span> ${esc(m.summary)}</span>
            <span style="font-weight:700;color:${stCol};">${icon} ${esc(m.status)}</span>
          </div>`;
        }).join("")}
      </div>
    </div>`;
  })()}`;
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
        try { localStorage.setItem("cb201_auth_sync", "login:" + Date.now()); } catch (e) {}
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
  const serverNo = String(fd.get("serverNo") || "201").trim().slice(0, 16) || "201";
  const gameId = String(fd.get("gameId") || "").trim().slice(0, 32);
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
        const res = await apiAuthRegister(username, pass, label, alliance, serverNo, gameId);
        if (!res || !res.ok) return { ok: false, error: "❌ " + ((res && res.error) || "Registration failed.") };
        if (typeof setAuthSessionActive === "function") setAuthSessionActive(true);
        try { localStorage.setItem("cb201_auth_sync", "login:" + Date.now()); } catch (e) {}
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

// Migration Page & Receipt Lookup (extracted verbatim from roster-community.js — Phase 5D)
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
