// Ducky & BOD Roaming Mascots + Particle/Click FX (extracted verbatim from features/arcade.js — Phase 4)
let _combo = 0, _comboAt = 0;
function comboLabel(base) {
  const n = Date.now(); _combo = (n - _comboAt < 4000) ? _combo + 1 : 1; _comboAt = n;
  return _combo > 1 ? `${base} ×${_combo}` : base;
}
function burstParticles(x, y, label, color, glyphs) {
  const lb = document.createElement("div"); lb.className = "fx-label"; lb.style.left = x + "px"; lb.style.top = (y - 10) + "px"; lb.style.color = color; lb.textContent = label;
  document.body.appendChild(lb); setTimeout(() => lb.remove(), 900);
  for (let i = 0; i < 8; i++) {
    const p = document.createElement("div"); p.className = "fx-part"; p.textContent = glyphs[i % glyphs.length];
    p.style.left = x + "px"; p.style.top = y + "px";
    const ang = (Math.PI * 2 * i) / 8, dist = 44 + Math.random() * 44;
    p.style.setProperty("--dx", Math.cos(ang) * dist + "px"); p.style.setProperty("--dy", Math.sin(ang) * dist + "px");
    document.body.appendChild(p); setTimeout(() => p.remove(), 750);
  }
}

const duckEl = document.getElementById("roaming-duck");
const bodEl = document.getElementById("bod-flyby");
let duckX = Math.max(80, window.innerWidth - 140), duckY = Math.max(220, window.innerHeight - 170), duckVX = -1.05, duckVY = -0.5, bodX = -260;
let _bodShakeTimer = null;
let _duckChompTimer = null;
let _bodWhipTimer = null;
let _fxUid = 0;

if (duckEl) duckEl.addEventListener("click", () => {
  const uid = ++_fxUid;
  mutateSilent(() => { state.duckEaten = Number(state.duckEaten || 0) + 1; });
  playSfx("chomp");
  if (typeof apiFunHit === "function" && typeof _apiLive !== "undefined" && _apiLive) {
    apiFunHit("duck").then(res => {
      if (res && res.ok && typeof res.count === "number") {
        mutateSilent(() => { state.duckEaten = res.count; });
        render();
      } else {
        toast("⚠️ Couldn't save that tap. " + ((res && res.error) || "Please try again."));
        if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
      }
    }).catch(() => {
      toast("⚠️ Couldn't save that tap. Check your internet connection and try again.");
      if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
    });
  }
  const r = duckEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;

  // 1. 3D-shaded Double-Chomp Jaws + Clinking Fork & Knife (unique gradient IDs per click)
  const fxNodes = [];
  const jawWrap = document.createElement("div");
  jawWrap.innerHTML =
    `<svg class="fx-jaw top" style="left:${cx}px;top:${cy}px" viewBox="0 0 132 56"><defs><linearGradient id="jawG1_${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffef9"/><stop offset="100%" stop-color="#f3dfae"/></linearGradient></defs><path d="M6,50 Q66,-14 126,50 L110,45 L98,25 L84,44 L66,20 L48,44 L34,25 L22,45 Z" fill="url(#jawG1_${uid})" stroke="#0b1224" stroke-width="3" stroke-linejoin="round"/></svg>` +
    `<svg class="fx-jaw bot" style="left:${cx}px;top:${cy}px" viewBox="0 0 132 56"><defs><linearGradient id="jawG2_${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3dfae"/><stop offset="100%" stop-color="#fffef9"/></linearGradient></defs><path d="M22,12 Q66,38 110,12 Q66,52 22,12 Z" fill="#fb7185" opacity="0.88"/><path d="M6,6 Q66,70 126,6 L110,11 L98,31 L84,12 L66,36 L48,12 L34,31 L22,11 Z" fill="url(#jawG2_${uid})" stroke="#0b1224" stroke-width="3" stroke-linejoin="round"/></svg>` +
    `<svg class="fx-cutlery" style="left:${cx}px;top:${cy - 24}px" viewBox="0 0 64 64"><g stroke="#0b1224" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 10v16c0 4 3 6 6 6v22h4V32c3 0 6-2 6-6V10h-3v12h-3V10h-4v12h-3V10h-3Z" fill="#ffe08a" transform="rotate(-24 32 32)"/><path d="M44 10c-5 4-7 12-7 22h5v22h5V10h-3Z" fill="#f5c451" transform="rotate(24 32 32)"/></g></svg>`;
  Array.from(jawWrap.children).forEach(el => { document.body.appendChild(el); fxNodes.push(el); });

  // 2. Emerald Satisfaction Shockwave Ring
  const ring = document.createElement("div");
  ring.className = "fx-ring";
  ring.style.left = cx + "px"; ring.style.top = cy + "px";
  document.body.appendChild(ring); fxNodes.push(ring);

  // 3. Flying Golden & White Feathers
  for (let i = 0; i < 10; i++) {
    const f = document.createElement("div");
    f.className = "fx-feather";
    const ang = (Math.PI * 2 * i) / 10 + (Math.random() * 0.45 - 0.22);
    const dist = 54 + Math.random() * 68;
    const col = i % 3 === 0 ? "#fffaf0" : (i % 2 === 0 ? "#ffe08a" : "#f5c451");
    f.style.left = cx + "px"; f.style.top = cy + "px";
    f.style.setProperty("--fx", (Math.cos(ang) * dist).toFixed(1) + "px");
    f.style.setProperty("--fy", (Math.sin(ang) * dist - 18).toFixed(1) + "px");
    f.style.setProperty("--fr", ((Math.random() - 0.5) * 260).toFixed(0) + "deg");
    f.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 4C13 4 7 9 4 20c5-1 11-4 14-9 1.5-2.5 2-5 2-7Z" fill="${col}" stroke="#0b1224" stroke-width="1.4"/><path d="M5 19L17 7" stroke="#b7791f" stroke-width="1.2" stroke-linecap="round"/></svg>`;
    document.body.appendChild(f); fxNodes.push(f);
  }
  setTimeout(() => fxNodes.forEach(el => el.remove()), 860);

  burstParticles(cx, cy, comboLabel(gEmoji("duckyLabel", "CHOMP!")), "#36d6a0", gEmoji("duckyBurst", ["🍽️","✨","💥","😋"]));
  duckEl.classList.remove("chomped"); void duckEl.offsetWidth; duckEl.classList.add("chomped");
  toast(`🍽️ You ate Ducky! (${state.duckEaten} eaten)`);
  clearTimeout(_duckChompTimer);
  _duckChompTimer = setTimeout(() => { duckEl.classList.remove("chomped"); duckX = 60 + Math.random() * Math.max(180, window.innerWidth - 150); duckY = 120 + Math.random() * Math.max(160, window.innerHeight - 240); }, 560);
  render();
});

if (bodEl) bodEl.addEventListener("click", () => {
  const uid = ++_fxUid;
  mutateSilent(() => { state.bodWhips = Number(state.bodWhips || 0) + 1; });
  playSfx("whip");
  if (typeof apiFunHit === "function" && typeof _apiLive !== "undefined" && _apiLive) {
    apiFunHit("bod").then(res => {
      if (res && res.ok && typeof res.count === "number") {
        mutateSilent(() => { state.bodWhips = res.count; });
        render();
      } else {
        toast("⚠️ Couldn't save that tap. " + ((res && res.error) || "Please try again."));
        if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
      }
    }).catch(() => {
      toast("⚠️ Couldn't save that tap. Check your internet connection and try again.");
      if (typeof refreshCloudStateNow === "function") refreshCloudStateNow();
    });
  }
  const r = bodEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const fxNodes = [];

  // 1. Braided Bullwhip Handle + Multi-Layer Cracking Lash + Sonic Tip Star (unique gradient ID per click)
  const whipWrap = document.createElement("div");
  whipWrap.innerHTML =
    `<svg class="fx-whip-svg" style="left:${cx}px;top:${cy}px" viewBox="0 0 290 150">` +
      `<defs><linearGradient id="whipLashG_${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8b4513"/><stop offset="45%" stop-color="#d49a34"/><stop offset="82%" stop-color="#ffe08a"/><stop offset="100%" stop-color="#fb7185"/></linearGradient></defs>` +
      `<g transform="translate(14,104) rotate(-32)"><rect x="0" y="-7" width="46" height="14" rx="5" fill="#4a2511" stroke="#e6b85c" stroke-width="2"/><path d="M10 -7v14M20 -7v14M30 -7v14M39 -7v14" stroke="#b7791f" stroke-width="1.5"/><circle cx="2" cy="0" r="5" fill="#f5c451" stroke="#0b1224" stroke-width="1.5"/></g>` +
      `<path class="fx-whip-path" d="M54,94 C98,18 158,128 214,68 C236,44 252,48 272,56" fill="none" stroke="url(#whipLashG_${uid})" stroke-width="7.5" stroke-linecap="round"/>` +
      `<path class="fx-whip-path" d="M54,94 C98,18 158,128 214,68 C236,44 252,48 272,56" fill="none" stroke="#fff9e6" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>` +
    `</svg>` +
    `<svg class="fx-whip-star" style="left:${cx}px;top:${cy}px" viewBox="0 0 64 64"><path d="M32 2 L38 22 L60 18 L43 33 L58 50 L36 42 L30 62 L25 41 L4 46 L21 31 L8 14 L27 23 Z" fill="#fff7d6" stroke="#fb7185" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  Array.from(whipWrap.children).forEach(el => { document.body.appendChild(el); fxNodes.push(el); });

  // 2. Dual Impact Flash + Crimson-Gold Sonic Shockwave Ring
  const b = document.createElement("div"); b.className = "fx-burst"; b.style.left = cx + "px"; b.style.top = cy + "px";
  const ring = document.createElement("div"); ring.className = "fx-ring whip"; ring.style.left = cx + "px"; ring.style.top = cy + "px";
  document.body.appendChild(b); document.body.appendChild(ring);
  fxNodes.push(b, ring);

  // 3. 12 High-Velocity Whip Crack Sparks
  for (let i = 0; i < 12; i++) {
    const sp = document.createElement("div");
    sp.className = "fx-spark";
    sp.style.left = cx + "px"; sp.style.top = cy + "px";
    sp.style.setProperty("--sa", ((360 / 12) * i + (Math.random() * 16 - 8)).toFixed(1) + "deg");
    sp.style.setProperty("--sd", (46 + Math.random() * 56).toFixed(1) + "px");
    document.body.appendChild(sp); fxNodes.push(sp);
  }

  document.body.classList.remove("fx-shake"); void document.body.offsetWidth; document.body.classList.add("fx-shake");
  clearTimeout(_bodShakeTimer);
  _bodShakeTimer = setTimeout(() => { document.body.classList.remove("fx-shake"); }, 390);
  setTimeout(() => fxNodes.forEach(el => el.remove()), 520);

  burstParticles(cx, cy, comboLabel(gEmoji("bodLabel", "WHACK!")), "#fb7185", gEmoji("bodBurst", ["💥","⭐","⚡","🔥"]));
  bodEl.classList.remove("whipped"); void bodEl.offsetWidth; bodEl.classList.add("whipped");
  toast(`💥 Whipped BOD! (${state.bodWhips} whips)`);
  clearTimeout(_bodWhipTimer);
  _bodWhipTimer = setTimeout(() => { bodEl.classList.remove("whipped"); bodX = -650; }, 520);
  render();
});

let _animRafId = 0;
let _actorWinW = window.innerWidth;
let _actorWinH = window.innerHeight;
const _supportsTranslateProp = typeof CSS !== "undefined" && CSS.supports && CSS.supports("translate", "1px");
window.addEventListener("resize", () => {
  _actorWinW = window.innerWidth;
  _actorWinH = window.innerHeight;
  syncActors();
}, { passive: true });

function _needsActorLoop() {
  if (document.hidden) return false;
  const mobHide = _actorWinW <= 640 && !ui.mobSpritesOn;
  if (mobHide) return false;
  return Boolean((duckEl && !state.duckPaused) || (bodEl && !state.bodPaused));
}

function animLoop() {
  _animRafId = 0;
  if (!_needsActorLoop()) return;
  if (duckEl && !state.duckPaused) {
    const maxX = Math.max(10, _actorWinW - 88);
    const maxY = Math.max(85, _actorWinH - 110);
    duckX += duckVX; duckY += duckVY;
    if (duckX <= 10) { duckX = 10; duckVX = Math.abs(duckVX); }
    else if (duckX >= maxX) { duckX = maxX; duckVX = -Math.abs(duckVX); }
    if (duckY <= 85) { duckY = 85; duckVY = Math.abs(duckVY); }
    else if (duckY >= maxY) { duckY = maxY; duckVY = -Math.abs(duckVY); }
    if (_supportsTranslateProp) duckEl.style.translate = `${duckX.toFixed(1)}px ${duckY.toFixed(1)}px`;
    else { duckEl.style.left = duckX + "px"; duckEl.style.top = duckY + "px"; }
  }
  if (bodEl && !state.bodPaused) {
    bodX += 1.45;
    if (bodX > _actorWinW + 120) bodX = -1100;
    if (_supportsTranslateProp) bodEl.style.translate = `${bodX.toFixed(1)}px 0px`;
    else bodEl.style.left = bodX + "px";
  }
  _animRafId = requestAnimationFrame(animLoop);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !_animRafId && _needsActorLoop()) _animRafId = requestAnimationFrame(animLoop);
});
function syncActors() {
  const mobHide = _actorWinW <= 640 && !ui.mobSpritesOn;
  if (duckEl) duckEl.style.display = (state.duckPaused || mobHide) ? "none" : "block";
  if (bodEl) bodEl.style.display = (state.bodPaused || mobHide) ? "none" : "flex";
  if (_needsActorLoop()) {
    if (!_animRafId) _animRafId = requestAnimationFrame(animLoop);
  } else if (_animRafId) {
    cancelAnimationFrame(_animRafId);
    _animRafId = 0;
  }
}
