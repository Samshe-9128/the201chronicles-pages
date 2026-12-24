// Alliances, Events & Archives Page (extracted verbatim from features/pages.js — Phase 3D)
function renderAlliances() {
  const activeTab = ui.alliancesTab || "upcoming";
  const alliancesList = getAlliances();
  const evList = state.events || [];
  const pastCnt = evList.filter(isPastDatedEvent).length;
  return `
  <div class="section-head" style="margin-top:0;">
    <div>
      <div class="kicker">${esc(t("alliances.kickerPrefix"))} · ${alliancesList.length} ${esc(t("alliances.alliancesWord"))}</div>
      <h1>${esc(t("alliances.title"))}</h1>
      <p class="desk-only" style="color:var(--text-dim);margin:0;">${esc(t("alliances.desc"))}</p>
    </div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      ${!isLoggedIn() ? `<button class="btn gold" onclick="navigate('vip')">${esc(t("alliances.signInSuggest"))}</button>` : `<button class="btn gold" onclick="openEventModal()">${esc(t("alliances.suggestEvent"))}</button>`}
    </div>
  </div>
  <div class="mob-seg-tabs" role="tablist" aria-label="Alliances & Events Sections">
    <button type="button" role="tab" data-tab="upcoming" aria-selected="${activeTab === "upcoming"}" class="mob-seg-btn ${activeTab === "upcoming" ? "active" : ""}" onclick="ui.alliancesTab='upcoming';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("calendar", activeTab === "upcoming", "mob-ic-svg") : "📅"}</span><span>${esc(t("mbn.events"))} (${evList.length})</span></button>
    <button type="button" role="tab" data-tab="schedule" aria-selected="${activeTab === "schedule"}" class="mob-seg-btn ${activeTab === "schedule" ? "active" : ""}" onclick="ui.alliancesTab='schedule';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("clock", activeTab === "schedule", "mob-ic-svg") : "🕒"}</span><span>${esc(t("alliances.colServerTime").split(" ")[0] === "Server" ? "Schedule" : (t("alliances.colServerTime").split(" ")[0] || "Schedule"))}</span></button>
    <button type="button" role="tab" data-tab="alliances" aria-selected="${activeTab === "alliances"}" class="mob-seg-btn ${activeTab === "alliances" ? "active" : ""}" onclick="ui.alliancesTab='alliances';render()"><span class="mob-ic-wrap">${typeof mobIconSvg === "function" ? mobIconSvg("swords", activeTab === "alliances", "mob-ic-svg") : "⚔️"}</span><span>${esc(t("alliances.alliancesWord").charAt(0).toUpperCase() + t("alliances.alliancesWord").slice(1).toLowerCase())}</span></button>
  </div>
  <div class="mob-tab-wrap" data-active-tab="${esc(activeTab)}">
    <div class="mob-tab-panel" data-panel="alliances">
      <div class="grid-4">
        ${alliancesList.map(a => `
          <div class="card leader-card mob-alliance-card" style="--ldr:${esc(a.color)};">
            <img loading="lazy" decoding="async" data-edit-img="alliance-${esc(a.code)}" src="${esc(a.img)}" alt="${esc(a.name)}" class="mob-alliance-img" style="width:100%;aspect-ratio:1/1;object-fit:cover;object-position:top center;border-radius:13px;border:2px solid ${esc(a.color)};box-shadow:0 8px 20px rgba(0,0,0,0.42);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem;margin-top:0.15rem;">
              <div class="notranslate" style="display:flex;align-items:baseline;gap:0.45rem;min-width:0;"><span class="alliance-code-serif">${esc(a.code)}</span><span class="alliance-title-clean" style="margin:0;color:var(--text-dim);">${esc(a.name)}</span></div>
            </div>
            <div><span class="alliance-lead-pill" style="margin-top:0;">${esc(t("alliances.leadLabel"))}: <span class="notranslate">${esc(a.lead)}</span></span></div>
            <p class="leader-notes desk-only">“<span ${typeof trAttr === "function" ? trAttr(a.blurb) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", a.blurb)) || a.blurb)}</span>”</p>
            <details class="mob-only mob-blurb-acc"><summary>${esc(t("common.details", "Details"))}</summary><p class="leader-notes" style="margin-top:0.45rem;">“<span ${typeof trAttr === "function" ? trAttr(a.blurb) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", a.blurb)) || a.blurb)}</span>”</p></details>
          </div>`).join("")}
      </div>
    </div>
    <div class="mob-tab-panel" data-panel="upcoming">
      <div class="section-head desk-only-flex">
        <h2>${esc(t("alliances.upcomingTitle"))} (${evList.length})</h2>
      </div>
      <div class="mob-only mob-ticket-list">
        ${evList.map((ev) => {
          const isPast = isPastDatedEvent(ev);
          const dateChip = ev.date === "daily" ? esc(t("alliances.dailyBadge")) : (Number(ev.repeatDays) > 1 ? `🔄 ${Number(ev.repeatDays)}d` : `📅 ${esc(ev.date)}`);
          return `
          <div class="mob-event-ticket${isPast ? " is-past" : ""}">
            <div class="mob-ticket-top">
              <div class="mob-ticket-title-wrap">
                <span class="chip notranslate">${esc(ev.alliance)}</span>
                <strong class="mob-ticket-name" ${typeof trAttr === "function" ? trAttr(ev.name) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.name)) || ev.name)}</strong>
                ${isPast ? `<span class="chip rose">${esc(t("alliances.pastBadge"))}</span>` : ""}
              </div>
            </div>
            <div class="mob-ticket-meta">
              <span class="mob-ticket-st notranslate">🕒 ${esc(ev.time)} ST</span>
              <span class="mob-ticket-local notranslate">📍 ${esc(stToLocal(ev.time))}</span>
              <span class="mob-ticket-date">${dateChip}</span>
            </div>
            ${ev.note ? `<div class="mob-ticket-note" ${typeof trAttr === "function" ? trAttr(ev.note) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.note)) || ev.note)}</div>` : ""}
          </div>`;
        }).join("")}
      </div>
      <div class="table-wrap desk-only-block" style="margin-bottom:1.5rem;">
        <table>
          <thead><tr><th>${esc(t("alliances.colEvent"))}</th><th>${esc(t("vip.colAlliance"))}</th><th>${esc(t("alliances.colDate"))}</th><th>${esc(t("alliances.colServerTime"))}</th><th>${esc(t("alliances.colLocalTime"))}</th><th>${esc(t("alliances.colNote"))}</th></tr></thead>
          <tbody>
            ${evList.map((ev) => {
              const isPast = isPastDatedEvent(ev);
              return `
              <tr${isPast ? ` style="opacity:0.6;"` : ""}>
                <td><strong ${typeof trAttr === "function" ? trAttr(ev.name) : ""}>${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.name)) || ev.name)}</strong>${isPast ? ` <span class="chip rose" style="font-size:0.62rem;margin-left:0.25rem;">${esc(t("alliances.pastBadge"))}</span>` : ""}</td>
                <td><span class="chip notranslate">${esc(ev.alliance)}</span></td>
                <td>${ev.date === "daily" ? `<span class="chip">${esc(t("alliances.dailyBadge"))}</span>` : (Number(ev.repeatDays) > 1 ? `<span class="chip gold">🔄 Every ${Number(ev.repeatDays)} days</span><div style="font-size:0.72rem;color:var(--text-muted);margin-top:0.15rem;">From ${esc(ev.date)}</div>` : `📅 <strong>${esc(ev.date)}</strong>`)}</td>
                <td class="notranslate" style="color:var(--gold);font-weight:700;">${esc(ev.time)} ST</td>
                <td class="notranslate" style="color:#5be6b6;font-weight:600;">${esc(stToLocal(ev.time))}</td>
                <td ${typeof trAttr === "function" ? trAttr(ev.note || "") : ""} style="color:var(--text-muted);">${esc((typeof getDynamicTranslated === "function" && getDynamicTranslated("", ev.note || "")) || ev.note || "")}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
    <div class="mob-tab-panel" data-panel="schedule">
      <div class="section-head desk-only-flex"><h2>${esc(t("alliances.regularTitle"))}</h2></div>
      <div class="mob-only mob-acc-list">
        ${alliancesList.map((a, idx) => `
          <details class="mob-acc"${idx === 0 ? " open" : ""} style="--ldr:${esc(a.color)};">
            <summary class="mob-acc-sum">
              <div style="display:flex;align-items:center;gap:0.6rem;min-width:0;">
                <img loading="lazy" decoding="async" src="${esc(a.img)}" alt="${esc(a.code)}" style="width:34px;height:34px;border-radius:10px;object-fit:cover;object-position:top center;border:1.5px solid ${esc(a.color)};flex-shrink:0;">
                <div class="notranslate" style="min-width:0;"><strong style="color:${esc(a.color)};font-size:1rem;">${esc(a.code)}</strong> <span style="color:var(--text-dim);font-size:0.86rem;">${esc(a.name)}</span></div>
              </div>
              <span class="mob-acc-chev">▾</span>
            </summary>
            <div class="mob-acc-body">
              <div class="mob-sched-row"><span>${esc(t("alliances.colCage"))}</span><strong>${esc(a.cage)}</strong></div>
              <div class="mob-sched-row"><span>${esc(t("alliances.colTurmoil"))}</span><strong>${esc(a.turmoil)}</strong></div>
              <div class="mob-sched-row"><span>${esc(t("alliances.colCrystal"))}</span><strong>${esc(a.crystal)}</strong></div>
              <div class="mob-sched-row"><span>${esc(t("alliances.colSandsea"))}</span><strong>${esc(a.sandsea)}</strong></div>
            </div>
          </details>`).join("")}
      </div>
      <div class="table-wrap desk-only-block">
        <table>
          <thead><tr><th>${esc(t("vip.colAlliance"))}</th><th>${esc(t("alliances.colCage"))}</th><th>${esc(t("alliances.colTurmoil"))}</th><th>${esc(t("alliances.colCrystal"))}</th><th>${esc(t("alliances.colSandsea"))}</th></tr></thead>
          <tbody>
            ${alliancesList.map(a => `
              <tr>
                <td><div style="display:flex;align-items:center;gap:0.5rem;"><img loading="lazy" decoding="async" src="${esc(a.img)}" style="width:30px;height:30px;border-radius:8px;object-fit:cover;object-position:top center;border:1px solid ${esc(a.color)};"><strong style="color:${esc(a.color)};">${esc(a.code)}</strong></div></td>
                <td>${esc(a.cage)}</td>
                <td>${esc(a.turmoil)}</td>
                <td>${esc(a.crystal)}</td>
                <td>${esc(a.sandsea)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>
  </div>`;
}

