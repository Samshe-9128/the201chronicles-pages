// ---------------------------------------------------------------------------
// CELLBLOCK 201 · DESKTOP 3D GRAPHICS, VOLUMETRIC STAGE & TILT ENGINE (>= 1024px)
// Pure zero-dependency 3D perspective engine:
//   - Interactive 3D perspective cyber-citadel grid floor with energy waves
//   - Floating depth-sorted 3D wireframe & faceted polyhedra + gyro rings
//   - Multi-depth starfield, nebula aurora clouds & rising golden embers
//   - Real-time cursor-tracked 3D card tilt + holographic specular glare
// Strictly disabled on viewports < 1024px — mobile UI is 100% untouched.
// ---------------------------------------------------------------------------

(function initDesktop3DModule() {
  if (typeof window === "undefined") return;

  const MIN_DESKTOP_W = 1024;
  let canvas = null;
  let ctx = null;
  let curCanvas = null;
  let curCtx = null;
  let curRing = null;
  let rafId = 0;
  let active = false;
  let W = 0, H = 0, DPR = 1, CUR_DPR = 1;
  let mouseX = 0, mouseY = 0; // normalized -1..1
  let targetX = 0, targetY = 0;
  let curX = -200, curY = -200, ringX = -200, ringY = -200;
  let curVisible = false;
  let curCanvasDirty = false;
  const curTrail = [];
  const curClicks = [];
  let scrollY = 0;
  let lastTime = 0;
  let lastBgTime = 0;
  const BG_FRAME_MS = 33; // Silky 30fps background stage while cursor stays 60fps
  let auroraSprite = null;
  let emberSprites = null;
  let bokehSprites = null;

  // 3D Geometry Primitives (Icosahedron + Octahedron + Gyro Rings)
  const PHI = (1 + Math.sqrt(5)) / 2;
  const ICO_VERTS = [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
  ].map(v => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  });
  const ICO_EDGES = [
    [0,1],[0,5],[0,7],[0,10],[0,11],[1,5],[1,7],[1,8],[1,9],
    [2,3],[2,4],[2,6],[2,10],[2,11],[3,4],[3,6],[3,8],[3,9],
    [4,5],[4,9],[4,11],[5,9],[5,11],[6,7],[6,8],[6,10],[7,8],[7,10],[8,9],[10,11]
  ];
  const OCT_VERTS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const OCT_EDGES = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
  const OCT_FACES = [
    [0,2,4],[0,4,3],[0,3,5],[0,5,2],[1,4,2],[1,3,4],[1,5,3],[1,2,5]
  ];

  // Scene objects (Obsidian Gold Citadel)
  let polyhedra = [];
  let embers = [];
  let bokeh = [];
  let stars = [];
  let rings = [];

  function isDesktopEligible() {
    if (window.__CB201_LOCKED__) return false;
    if (window.innerWidth < MIN_DESKTOP_W) return false;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return false;
    return true;
  }

  function buildScene() {
    // Unified Obsidian & Royal Gold architectural crystals (far-flung, balanced framing)
    polyhedra = [
      { kind: "ico", x: -490, y: -155, z: 580, size: 112, rx: 0.4, ry: 0.2, rz: 0.1, vx: 0.14, vy: 0.22, vz: 0.08, color: "245, 204, 108", phase: 0.0 },
      { kind: "oct", x: 495, y: -135, z: 520, size: 92, rx: 0.8, ry: 0.5, rz: 0.3, vx: -0.18, vy: 0.26, vz: 0.11, color: "255, 226, 153", phase: 1.7 },
      { kind: "ico", x: 540, y: 225, z: 760, size: 128, rx: 0.2, ry: 1.1, rz: 0.4, vx: 0.11, vy: -0.17, vz: 0.08, color: "116, 162, 238", phase: 3.1 },
      { kind: "oct", x: -520, y: 245, z: 680, size: 84, rx: 1.2, ry: 0.3, rz: 0.7, vx: 0.21, vy: 0.15, vz: -0.12, color: "228, 174, 78", phase: 4.4 }
    ];

    // Paired royal astrolabe rings framing the main hero crystals
    rings = [
      { x: -490, y: -155, z: 580, r: 158, tiltX: 1.15, tiltY: 0.3, speed: 0.22, color: "245, 204, 108", dashed: false },
      { x: -490, y: -155, z: 580, r: 186, tiltX: 0.65, tiltY: -0.4, speed: -0.14, color: "255, 226, 153", dashed: true },
      { x: 495, y: -135, z: 520, r: 134, tiltX: 0.85, tiltY: -0.5, speed: -0.26, color: "116, 162, 238", dashed: false },
      { x: 495, y: -135, z: 520, r: 160, tiltX: 1.25, tiltY: 0.35, speed: 0.16, color: "245, 204, 108", dashed: true }
    ];

    stars = Array.from({ length: 84 }, (_, i) => ({
      x: (Math.random() - 0.5) * 2500,
      y: (Math.random() - 0.5) * 1450,
      z: 240 + Math.random() * 1450,
      size: 0.8 + Math.random() * 1.7,
      twinkle: Math.random() * Math.PI * 2,
      color: i % 4 === 0 ? "255, 226, 153" : (i % 7 === 0 ? "138, 180, 248" : "232, 238, 250")
    }));

    // Mid-ground rising gold-leaf embers
    embers = Array.from({ length: 38 }, (_, i) => ({
      x: (Math.random() - 0.5) * 1850,
      y: (Math.random() - 0.5) * 1150,
      z: 200 + Math.random() * 900,
      vy: 20 + Math.random() * 38,
      drift: Math.random() * Math.PI * 2,
      r: 1.3 + Math.random() * 2.4,
      color: i % 5 === 0 ? "116, 162, 238" : (i % 6 === 0 ? "54, 214, 160" : "245, 204, 108")
    }));

    // Near-camera soft-focus depth-of-field golden bokeh motes
    bokeh = Array.from({ length: 10 }, (_, i) => ({
      x: (Math.random() - 0.5) * 1400,
      y: (Math.random() - 0.5) * 900,
      z: 140 + Math.random() * 220,
      vy: 8 + Math.random() * 14,
      drift: Math.random() * Math.PI * 2,
      r: 16 + Math.random() * 22,
      color: i % 3 === 0 ? "116, 162, 238" : "245, 204, 108"
    }));

    buildCachedSprites();
  }

  function buildCachedSprites() {
    // Pre-bake 32x32 crisp ember sprites
    emberSprites = {};
    ["245, 204, 108", "54, 214, 160", "116, 162, 238"].forEach((col) => {
      const c = document.createElement("canvas");
      c.width = 32; c.height = 32;
      const g = c.getContext("2d");
      const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grd.addColorStop(0, `rgba(${col}, 0.84)`);
      grd.addColorStop(0.35, `rgba(${col}, 0.28)`);
      grd.addColorStop(1, `rgba(${col}, 0)`);
      g.fillStyle = grd;
      g.fillRect(0, 0, 32, 32);
      emberSprites[col] = c;
    });

    // Pre-bake 64x64 soft-focus bokeh orbs for foreground depth-of-field
    bokehSprites = {};
    ["245, 204, 108", "116, 162, 238"].forEach((col) => {
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const g = c.getContext("2d");
      const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
      grd.addColorStop(0, `rgba(${col}, 0.14)`);
      grd.addColorStop(0.55, `rgba(${col}, 0.06)`);
      grd.addColorStop(0.82, `rgba(${col}, 0.09)`);
      grd.addColorStop(1, `rgba(${col}, 0)`);
      g.fillStyle = grd;
      g.fillRect(0, 0, 64, 64);
      bokehSprites[col] = c;
    });

    // Pre-bake volumetric Obsidian Gold & Midnight Sapphire aurora ribbons
    const aw = 320, ah = 180;
    auroraSprite = document.createElement("canvas");
    auroraSprite.width = aw; auroraSprite.height = ah;
    const ag = auroraSprite.getContext("2d");
    const g1 = ag.createRadialGradient(aw * 0.24, ah * 0.18, 0, aw * 0.24, ah * 0.18, aw * 0.56);
    g1.addColorStop(0, "rgba(245, 204, 108, 0.17)");
    g1.addColorStop(0.45, "rgba(228, 162, 74, 0.055)");
    g1.addColorStop(1, "rgba(6, 8, 14, 0)");
    ag.fillStyle = g1; ag.fillRect(0, 0, aw, ah);
    const g2 = ag.createRadialGradient(aw * 0.82, ah * 0.24, 0, aw * 0.82, ah * 0.24, aw * 0.52);
    g2.addColorStop(0, "rgba(76, 126, 224, 0.15)");
    g2.addColorStop(0.5, "rgba(52, 211, 153, 0.045)");
    g2.addColorStop(1, "rgba(6, 8, 14, 0)");
    ag.fillStyle = g2; ag.fillRect(0, 0, aw, ah);
    const g3 = ag.createRadialGradient(aw * 0.5, ah * 0.92, 0, aw * 0.5, ah * 0.92, aw * 0.54);
    g3.addColorStop(0, "rgba(245, 196, 81, 0.11)");
    g3.addColorStop(0.55, "rgba(78, 118, 206, 0.05)");
    g3.addColorStop(1, "rgba(6, 8, 14, 0)");
    ag.fillStyle = g3; ag.fillRect(0, 0, aw, ah);
  }

  function rot3D(v, rx, ry, rz) {
    let [x, y, z] = v;
    // Rotate X
    const cx = Math.cos(rx), sx = Math.sin(rx);
    let y1 = y * cx - z * sx, z1 = y * sx + z * cx;
    y = y1; z = z1;
    // Rotate Y
    const cy = Math.cos(ry), sy = Math.sin(ry);
    let x2 = x * cy + z * sy, z2 = -x * sy + z * cy;
    x = x2; z = z2;
    // Rotate Z
    const cz = Math.cos(rz), sz = Math.sin(rz);
    return [x * cz - y * sz, x * sz + y * cz, z];
  }

  function project(x, y, z) {
    const fov = 760;
    const camZ = Math.max(80, z);
    const scale = fov / camZ;
    return {
      x: W * 0.5 + (x - mouseX * 85) * scale,
      y: H * 0.5 + (y - mouseY * 52 - scrollY * 0.14) * scale,
      scale,
      z: camZ
    };
  }

  function resizeCanvas() {
    if (!canvas) return;
    DPR = Math.min(window.devicePixelRatio || 1, 1.25);
    CUR_DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (curCanvas && curCtx) {
      curCanvas.width = Math.round(W * CUR_DPR);
      curCanvas.height = Math.round(H * CUR_DPR);
      curCtx.setTransform(CUR_DPR, 0, 0, CUR_DPR, 0, 0);
      curCanvasDirty = false;
    }
  }

  function drawAurora(t) {
    if (!auroraSprite) return;
    const ox = Math.sin(t * 0.2) * 28 - mouseX * 26;
    const oy = Math.cos(t * 0.18) * 18 - mouseY * 18;
    ctx.drawImage(auroraSprite, ox - 40, oy - 28, W + 80, H + 56);
  }

  function drawPerspectiveGrid(t) {
    // Ultra-fine misty Obsidian Gold Citadel floor plane with soft horizon glow
    const floorY = 410;
    const speed = (t * 42) % 140;
    const waveZ = 220 + ((t * 190) % 1400);

    ctx.save();
    ctx.lineWidth = 0.85;

    // Soft golden horizon mist ribbon
    const pHoriz = project(0, floorY, 1480);
    const mistGrad = ctx.createRadialGradient(W * 0.5, pHoriz.y, 10, W * 0.5, pHoriz.y, W * 0.52);
    mistGrad.addColorStop(0, "rgba(245, 204, 108, 0.09)");
    mistGrad.addColorStop(0.55, "rgba(76, 126, 224, 0.04)");
    mistGrad.addColorStop(1, "rgba(6, 8, 14, 0)");
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, pHoriz.y - 120, W, 240);

    // Delicate horizontal architectural lines
    for (let z = 160; z <= 1620; z += 140) {
      const zz = z - speed;
      if (zz < 120) continue;
      const pL = project(-1650, floorY, zz);
      const pR = project(1650, floorY, zz);
      const fade = Math.max(0, 1 - (zz - 120) / 1480);
      const pulse = Math.max(0, 1 - Math.abs(zz - waveZ) / 190);
      const alpha = fade * (0.055 + pulse * 0.13);
      ctx.strokeStyle = `rgba(245, 204, 108, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
    }

    // Subtle longitudinal perspective spokes
    const pRefNear = project(0, floorY, 140);
    const pRefFar = project(0, floorY, 1620);
    const spokeGrad = ctx.createLinearGradient(0, pRefNear.y, 0, pRefFar.y);
    spokeGrad.addColorStop(0, "rgba(245, 204, 108, 0.10)");
    spokeGrad.addColorStop(0.55, "rgba(116, 162, 238, 0.045)");
    spokeGrad.addColorStop(1, "rgba(245, 204, 108, 0)");
    ctx.strokeStyle = spokeGrad;
    ctx.beginPath();
    for (let x = -1440; x <= 1440; x += 220) {
      const pNear = project(x, floorY, 140);
      const pFar = project(x, floorY, 1620);
      ctx.moveTo(pNear.x, pNear.y);
      ctx.lineTo(pFar.x, pFar.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawStars(t) {
    for (const s of stars) {
      const p = project(s.x, s.y, s.z);
      if (p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) continue;
      const tw = 0.45 + 0.55 * Math.sin(t * 1.6 + s.twinkle);
      const rad = Math.max(0.6, s.size * p.scale * 0.85);
      ctx.fillStyle = `rgba(${s.color}, ${(tw * 0.58).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGyroRings(t) {
    ctx.save();
    for (const rg of rings) {
      const segs = 52;
      const rot = t * rg.speed;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const v = rot3D([Math.cos(a) * rg.r, Math.sin(a) * rg.r, 0], rg.tiltX + Math.sin(t * 0.35) * 0.14, rg.tiltY + rot, rot * 0.4);
        pts.push(project(rg.x + v[0], rg.y + v[1] + Math.sin(t * 0.6) * 12, rg.z + v[2]));
      }
      ctx.setLineDash(rg.dashed ? [4, 7] : []);
      ctx.strokeStyle = `rgba(${rg.color}, ${rg.dashed ? 0.15 : 0.24})`;
      ctx.lineWidth = rg.dashed ? 0.9 : 1.15;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawPolyhedra(t, dt) {
    // Depth sort far -> near for obsidian-and-gold architectural crystals
    const sorted = [...polyhedra].sort((a, b) => b.z - a.z);
    for (const obj of sorted) {
      obj.rx += obj.vx * dt;
      obj.ry += obj.vy * dt;
      obj.rz += obj.vz * dt;
      const bobY = obj.y + Math.sin(t * 0.72 + obj.phase) * 15;
      const verts = obj.kind === "ico" ? ICO_VERTS : OCT_VERTS;
      const edges = obj.kind === "ico" ? ICO_EDGES : OCT_EDGES;

      const projVerts = verts.map(v => {
        const rv = rot3D(v, obj.rx + mouseY * 0.28, obj.ry + mouseX * 0.38, obj.rz);
        return project(obj.x + rv[0] * obj.size, bobY + rv[1] * obj.size, obj.z + rv[2] * obj.size);
      });

      // Smoked obsidian glass facets with subtle specular tint
      if (obj.kind === "oct") {
        for (let fi = 0; fi < OCT_FACES.length; fi++) {
          const f = OCT_FACES[fi];
          const p0 = projVerts[f[0]], p1 = projVerts[f[1]], p2 = projVerts[f[2]];
          const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
          if (cross < 0) continue;
          const sheen = 0.04 + (fi % 3) * 0.02;
          ctx.fillStyle = `rgba(${obj.color}, ${sheen.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Crisp gold filigree edges
      ctx.strokeStyle = `rgba(${obj.color}, 0.26)`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      for (const [i, j] of edges) {
        ctx.moveTo(projVerts[i].x, projVerts[i].y);
        ctx.lineTo(projVerts[j].x, projVerts[j].y);
      }
      ctx.stroke();

      // Delicate starlight vertex pins
      ctx.fillStyle = `rgba(${obj.color}, 0.62)`;
      for (const pv of projVerts) {
        ctx.beginPath();
        ctx.arc(pv.x, pv.y, Math.max(1.2, 2.0 * pv.scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawEmbers(t, dt) {
    if (!emberSprites) return;
    for (const e of embers) {
      e.y -= e.vy * dt;
      e.x += Math.sin(t * 1.1 + e.drift) * 14 * dt;
      if (e.y < -620) {
        e.y = 620;
        e.x = (Math.random() - 0.5) * 1800;
      }
      const p = project(e.x, e.y, e.z);
      if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue;
      const r = Math.max(1, e.r * p.scale * 1.15) * 3.4;
      const sp = emberSprites[e.color];
      if (sp) ctx.drawImage(sp, p.x - r, p.y - r, r * 2, r * 2);
    }
  }

  function drawBokeh(t, dt) {
    if (!bokehSprites) return;
    for (const b of bokeh) {
      b.y -= b.vy * dt;
      b.x += Math.sin(t * 0.55 + b.drift) * 9 * dt;
      if (b.y < -560) {
        b.y = 560;
        b.x = (Math.random() - 0.5) * 1400;
      }
      const p = project(b.x, b.y, b.z);
      if (p.x < -80 || p.x > W + 80 || p.y < -80 || p.y > H + 80) continue;
      const rad = Math.min(68, Math.max(18, b.r * p.scale * 0.72));
      const sp = bokehSprites[b.color];
      if (sp) ctx.drawImage(sp, p.x - rad, p.y - rad, rad * 2, rad * 2);
    }
  }

  function frame(now) {
    if (!active || document.hidden) { rafId = 0; return; }
    const dt = Math.min(0.05, Math.max(0.008, (now - (lastTime || now)) / 1000));
    lastTime = now;
    const t = now * 0.001;

    // Cursor FX stays ultra-responsive at 60fps (skips canvas clear when idle)
    drawCursorFX(dt);

    // Background 3D stage renders at silky 30fps & pauses while modals/games or Christmas sky are active
    const modalOpen = document.body && document.body.classList.contains("modal-open");
    const xmasSkyActive = document.body && document.body.classList.contains("theme-christmas");
    if (xmasSkyActive) {
      if (lastBgTime !== -1) { ctx.clearRect(0, 0, W, H); lastBgTime = -1; }
    } else if (!modalOpen && (now - lastBgTime >= BG_FRAME_MS)) {
      const bgDt = Math.min(0.08, Math.max(0.016, (now - (lastBgTime > 0 ? lastBgTime : now)) / 1000));
      lastBgTime = now;
      mouseX += (targetX - mouseX) * Math.min(1, bgDt * 5.5);
      mouseY += (targetY - mouseY) * Math.min(1, bgDt * 5.5);
      ctx.clearRect(0, 0, W, H);
      drawAurora(t);
      drawStars(t);
      drawPerspectiveGrid(t);
      drawGyroRings(t);
      drawPolyhedra(t, bgDt);
      drawEmbers(t, bgDt);
      drawBokeh(t, bgDt);
    }

    rafId = requestAnimationFrame(frame);
  }

  function drawCursorFX(dt) {
    if (curRing && curVisible) {
      const dx = curX - ringX, dy = curY - ringY;
      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        ringX += dx * Math.min(1, dt * 24);
        ringY += dy * Math.min(1, dt * 24);
        curRing.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
      }
    }
    if (!curCtx) return;
    if (!curTrail.length && !curClicks.length) {
      if (curCanvasDirty) { curCtx.clearRect(0, 0, W, H); curCanvasDirty = false; }
      return;
    }
    curCanvasDirty = true;
    curCtx.clearRect(0, 0, W, H);

    for (let i = curTrail.length - 1; i >= 0; i--) {
      const pt = curTrail[i];
      pt.life -= dt * 7.8;
      if (pt.life <= 0) { curTrail.splice(i, 1); continue; }
    }
    if (curTrail.length > 1) {
      for (let i = 1; i < curTrail.length; i++) {
        const p0 = curTrail[i - 1], p1 = curTrail[i];
        const a = Math.max(0, Math.min(1, p1.life));
        curCtx.strokeStyle = i % 2 === 0
          ? `rgba(245, 196, 81, ${(a * 0.36).toFixed(3)})`
          : `rgba(54, 214, 160, ${(a * 0.30).toFixed(3)})`;
        curCtx.lineWidth = Math.max(0.6, a * 1.9);
        curCtx.lineCap = "round";
        curCtx.beginPath();
        curCtx.moveTo(p0.x, p0.y);
        curCtx.lineTo(p1.x, p1.y);
        curCtx.stroke();
      }
    }

    for (let i = curClicks.length - 1; i >= 0; i--) {
      const c = curClicks[i];
      c.life -= dt * 3.8;
      if (c.life <= 0) { curClicks.splice(i, 1); continue; }
      const prog = 1 - c.life;
      const rad = 5 + prog * 19;
      curCtx.strokeStyle = `rgba(${c.color}, ${(c.life * 0.65).toFixed(3)})`;
      curCtx.lineWidth = Math.max(0.8, c.life * 1.8);
      curCtx.beginPath();
      curCtx.arc(c.x, c.y, rad, 0, Math.PI * 2);
      curCtx.stroke();
      for (const sp of c.sparks) {
        const sx = c.x + Math.cos(sp.a) * (6 + prog * sp.d);
        const sy = c.y + Math.sin(sp.a) * (6 + prog * sp.d);
        curCtx.fillStyle = `rgba(${c.color}, ${(c.life * 0.75).toFixed(3)})`;
        curCtx.beginPath();
        curCtx.arc(sx, sy, Math.max(0.6, c.life * 1.5), 0, Math.PI * 2);
        curCtx.fill();
      }
    }
  }

  function startCanvas() {
    if (active) return;
    if (!isDesktopEligible()) return;
    canvas = document.getElementById("desktop-3d-canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "desktop-3d-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.insertBefore(canvas, document.body.firstChild);
    }
    ctx = canvas.getContext("2d");
    if (!ctx) return;
    curCanvas = document.getElementById("d3d-cursor-canvas");
    if (!curCanvas) {
      curCanvas = document.createElement("canvas");
      curCanvas.id = "d3d-cursor-canvas";
      curCanvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(curCanvas);
    }
    curCtx = curCanvas.getContext("2d");
    curRing = document.getElementById("d3d-cursor-ring");
    if (!curRing) {
      curRing = document.createElement("div");
      curRing.id = "d3d-cursor-ring";
      curRing.setAttribute("aria-hidden", "true");
      document.body.appendChild(curRing);
    }
    if (!polyhedra.length) buildScene();
    resizeCanvas();
    active = true;
    lastTime = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stopCanvas() {
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (canvas && canvas.parentNode) { canvas.parentNode.removeChild(canvas); canvas = null; ctx = null; }
    if (curCanvas && curCanvas.parentNode) { curCanvas.parentNode.removeChild(curCanvas); curCanvas = null; curCtx = null; }
    if (curRing && curRing.parentNode) { curRing.parentNode.removeChild(curRing); curRing = null; }
  }

  // --- Interactive Cursor-Tracked 3D Tilt & Holographic Glare ---
  function bindTiltToElements() {
    if (!isDesktopEligible()) return;

    const targets = document.querySelectorAll(".hero, .leader-card, .game-card, .news-card");
    targets.forEach((el) => {
      if (el.dataset.d3dBound) return;
      el.dataset.d3dBound = "1";
      el.classList.add("d3d-tilt");

      const isHero = el.classList.contains("hero");
      const maxTilt = isHero ? 2.8 : 4.8;
      let pending = false;
      let lx = 0, ly = 0;

      el.addEventListener("pointermove", (e) => {
        if (window.innerWidth < MIN_DESKTOP_W) return;
        // Don't tilt while interacting with form inputs/textareas inside a card
        const tag = (e.target && e.target.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        lx = e.clientX;
        ly = e.clientY;
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const px = Math.max(0, Math.min(1, (lx - r.left) / r.width));
          const py = Math.max(0, Math.min(1, (ly - r.top) / r.height));
          const rx = (0.5 - py) * maxTilt * 2;
          const ry = (px - 0.5) * maxTilt * 2;
          el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
          el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
          el.style.setProperty("--glare", "1");
          el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
        });
      }, { passive: true });

      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--glare", "0");
        el.style.transform = "";
      }, { passive: true });
    });
  }

  function syncDesktop3D() {
    if (isDesktopEligible()) {
      if (!active) requestAnimationFrame(startCanvas);
      requestAnimationFrame(bindTiltToElements);
    } else {
      stopCanvas();
    }
  }

  window.syncDesktop3DAfterRender = syncDesktop3D;

  let _lastPtrTarget = null;
  let _cachedOnForm = false;
  let _cachedIsBod = false;
  let _cachedIsDuck = false;
  let _cachedIsHover = false;

  window.addEventListener("pointermove", (e) => {
    if (!active || !W || !H) return;
    targetX = ((e.clientX / W) - 0.5) * 2;
    targetY = ((e.clientY / H) - 0.5) * 2;
    curX = e.clientX;
    curY = e.clientY;
    if (!curVisible) {
      curVisible = true;
      ringX = curX;
      ringY = curY;
      if (curRing) curRing.classList.add("is-visible");
    }
    const tgt = e.target;
    if (tgt !== _lastPtrTarget) {
      _lastPtrTarget = tgt;
      if (tgt && tgt.closest) {
        _cachedOnForm = Boolean(tgt.closest("input, textarea, select, [contenteditable='true']"));
        _cachedIsBod = Boolean(tgt.closest("#bod-flyby"));
        _cachedIsDuck = Boolean(tgt.closest("#roaming-duck"));
        _cachedIsHover = !_cachedIsBod && !_cachedIsDuck && !_cachedOnForm && Boolean(tgt.closest("a, button, .btn, .nav-btn, .game-card, .news-card, .leader-card, [role='button']"));
      } else {
        _cachedOnForm = _cachedIsBod = _cachedIsDuck = _cachedIsHover = false;
      }
      if (curRing) {
        curRing.classList.toggle("is-bod", _cachedIsBod);
        curRing.classList.toggle("is-duck", _cachedIsDuck);
        curRing.classList.toggle("is-hover", _cachedIsHover);
      }
    }
    if (curRing) curRing.classList.toggle("is-hidden", _cachedOnForm);
    if (!_cachedOnForm) {
      const lastPt = curTrail[curTrail.length - 1];
      if (!lastPt || Math.hypot(curX - lastPt.x, curY - lastPt.y) > 5) {
        curTrail.push({ x: curX, y: curY, life: 1 });
        if (curTrail.length > 7) curTrail.shift();
      }
    }
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    if (!active) return;
    const onForm = Boolean(e.target && e.target.closest && e.target.closest("input, textarea, select, [contenteditable='true']"));
    if (onForm) return;
    if (curRing) curRing.classList.add("is-down");
    const isBod = Boolean(e.target && e.target.closest && e.target.closest("#bod-flyby"));
    const isDuck = Boolean(e.target && e.target.closest && e.target.closest("#roaming-duck"));
    const color = isBod ? "251, 113, 133" : (isDuck ? "54, 214, 160" : "245, 196, 81");
    curClicks.push({
      x: e.clientX, y: e.clientY, life: 1, color,
      sparks: Array.from({ length: 4 }, (_, i) => ({ a: (Math.PI * 2 * i) / 4 + Math.random() * 0.4, d: 11 + Math.random() * 11 }))
    });
  }, { passive: true });

  window.addEventListener("pointerup", () => {
    if (curRing) curRing.classList.remove("is-down");
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => {
    curVisible = false;
    if (curRing) curRing.classList.remove("is-visible", "is-down");
  }, { passive: true });

  window.addEventListener("scroll", () => {
    scrollY = window.scrollY || 0;
  }, { passive: true });

  let resizeT = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      if (isDesktopEligible()) {
        if (!active) startCanvas();
        else resizeCanvas();
        bindTiltToElements();
      } else {
        stopCanvas();
      }
    }, 150);
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && active && !rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(frame);
    }
  });

  // --- Desktop-Only Cinematic Gatehouse Preloader (>= 1024px) ---
  // Christmas Launch preloader runs on Christmas Day (Dec 25, or ?xmas=1 preview) once per visitor.
  // All normal days run the Royal Citadel Cellblock 201 preloader on EVERY visit:
  // interactive Welcome Gate -> 6 balanced beats (20s) -> Enter or Replay options.
  const PRELOADER_KEY_REGULAR = "cb201_desk_intro_seen_regular_v1";
  const PRELOADER_KEY_XMAS = "cb201_desk_intro_seen_xmas_2026";
  let preloaderStarted = false;

  const XMAS_THANK_YOU_QUOTE = "This Christmas, my biggest thank you goes to everyone who stood by me and helped bring Cellblock 201 to life — couldn't have done it without you.";
  const REGULAR_THANK_YOU_QUOTE = "To everyone who stood by me, lent a hand, and helped bring this place to life — thank you from the bottom of my heart.";

  const XMAS_QUOTE_POOL = [
    "Four alliances. One winter cellblock. A Christmas launch to remember.",
    "The best gift on Server 201 isn't in a box — it's the squad waiting inside.",
    "Where winter rivalries turn into legends, and strangers become family.",
    "One server, four banners, endless midnight Christmas magic.",
    "Step inside 201 this Christmas — where every alliance leaves a mark.",
    "Built by the players who refused to let Server 201 stay quiet.",
    "Under the snow and sirens, true legends stand shoulder to shoulder.",
    "New stories, new battles, and unforgettable friends await behind these gates."
  ];

  const REGULAR_QUOTE_POOL = [
    "Hold tight — we're taking you straight into the heart of Cellblock 201.",
    "Wait a moment while we unlock the gates — your squad on Server 201 awaits.",
    "Four alliances. One cellblock. A world built by legends.",
    "Behind these gates, rivalries forge stories and squads become family.",
    "One server, four banners — every voice leaves a mark in 201.",
    "Built by the players who refused to let Server 201 stay quiet.",
    "From midnight raids to arcade crowns, history lives inside these walls.",
    "Different banners, one home — welcome to the heartbeat of Server 201.",
    "Step inside the archives where every alliance, battle, and legend is remembered.",
    "New stories, fierce games, and unforgettable friends await behind these gates."
  ];

  function isChristmasDayIntro() {
    if (typeof isChristmasWindowOpen === "function") return isChristmasWindowOpen();
    const nowMs = typeof window.cb201Now === "function" ? window.cb201Now() : Date.now();
    const stNow = new Date(nowMs - 2 * 3600 * 1000);
    return stNow.getUTCMonth() === 11 && stNow.getUTCDate() === 25;
  }

  function getPreloaderStorageKey(isXmas) {
    return isXmas ? PRELOADER_KEY_XMAS : PRELOADER_KEY_REGULAR;
  }

  function shouldRunDesktopPreloader(isXmas) {
    if (preloaderStarted) return false;
    if (window.__CB201_LOCKED__) return false;
    if (navigator.webdriver) return false;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    // Skip on direct shared deep links (e.g. #/omar/<videoId>, #/news/<articleId>)
    const h = String(window.location.hash || "").toLowerCase();
    if (/^#\/(omar|news)\/[^/?#]+/.test(h)) return false;
    // Show the Cellblock 201 loading screen on both desktop and phone visits
    return true;
  }

  function pickQuotes(poolSrc, count) {
    const pool = poolSrc.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, count);
  }

  function buildGarlandHtml(offset) {
    const colors = ["ruby", "gold", "emerald", "ice"];
    return Array.from({ length: 10 }, (_, i) => {
      const c = colors[(i + offset) % colors.length];
      const drop = (i % 2 === 0 ? 3 : 7) + "px";
      const d = ((i * 0.27) % 2.1).toFixed(2) + "s";
      return `<span class="d3d-xmas-bulb ${c}" style="--drop:${drop};--d:${d}"></span>`;
    }).join("");
  }

  function buildSnowHtml() {
    const flakeCols = [
      "rgba(255, 255, 255, 0.94)",
      "rgba(253, 224, 71, 0.86)",
      "rgba(186, 230, 253, 0.90)",
      "rgba(255, 143, 163, 0.78)",
      "rgba(110, 231, 183, 0.82)"
    ];
    return Array.from({ length: 24 }, (_, i) => {
      const x = ((i * 4.3 + (i % 3) * 1.9) % 98 + 1).toFixed(1) + "%";
      const sz = (2.6 + (i % 4) * 1.2).toFixed(1) + "px";
      const op = (0.38 + (i % 5) * 0.11).toFixed(2);
      const dur = (6.5 + (i % 6) * 1.2).toFixed(2) + "s";
      const del = (-((i * 0.85) % 8.5)).toFixed(2) + "s";
      const col = flakeCols[i % flakeCols.length];
      return `<span class="d3d-flake" style="--x:${x};--sz:${sz};--op:${op};--dur:${dur};--del:${del};--col:${col}"></span>`;
    }).join("");
  }

  function buildEmbersHtml() {
    const emberCols = [
      "rgba(245, 196, 81, 0.92)",
      "rgba(52, 211, 153, 0.85)",
      "rgba(104, 181, 255, 0.86)",
      "rgba(254, 240, 138, 0.88)"
    ];
    return Array.from({ length: 24 }, (_, i) => {
      const x = ((i * 4.3 + (i % 3) * 1.9) % 98 + 1).toFixed(1) + "%";
      const sz = (2.4 + (i % 4) * 1.15).toFixed(1) + "px";
      const op = (0.36 + (i % 5) * 0.11).toFixed(2);
      const dur = (7.2 + (i % 6) * 1.3).toFixed(2) + "s";
      const del = (-((i * 0.9) % 9.0)).toFixed(2) + "s";
      const col = emberCols[i % emberCols.length];
      return `<span class="d3d-ember" style="--x:${x};--sz:${sz};--op:${op};--dur:${dur};--del:${del};--col:${col}"></span>`;
    }).join("");
  }

  // Studio-blended Royalty-Free Loading Music (Christmas Day & Regular Days)
  // Credits (Pro Tunes / StreamWaves No-Copyright Playlist):
  //   1. Peaceful Corporate by Stock-Waves (youtu.be/I34bTKW8ud0)
  //   2. Corporate Business Motivation by ElevateMusica (youtu.be/ldFiSOFQsSs)
  //   3. Inspiring by Wavecont (youtu.be/0G9mVfWG9_w)
  function createPreloaderSoundscape() {
    const src = "./assets/preloader-bgm.mp3?v=2026.12.25.25";
    let audio = null;
    let fadeTimer = 0;

    function clearFade() {
      if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = 0; }
    }

    function fadeTo(targetVol, durationMs, onDone) {
      clearFade();
      if (!audio) { if (onDone) onDone(); return; }
      const startVol = audio.volume;
      const steps = Math.max(1, Math.round(durationMs / 40));
      let step = 0;
      fadeTimer = setInterval(() => {
        step++;
        if (!audio) { clearFade(); return; }
        const t = Math.min(1, step / steps);
        audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
        if (t >= 1) {
          clearFade();
          if (onDone) onDone();
        }
      }, 40);
    }

    function ensureAudio() {
      if (!audio) {
        audio = new Audio(src);
        audio.loop = true;
        audio.preload = "auto";
        audio.volume = 0.01;
      }
      return audio;
    }

    // Warm up audio buffer while user views Welcome Gate
    try { ensureAudio().load(); } catch {}

    function pauseMainAnthem() {
      try {
        const bg = document.getElementById("bg-anthem");
        if (bg && !bg.paused) bg.pause();
      } catch {}
    }

    function start() {
      clearFade();
      pauseMainAnthem();
      try {
        const a = ensureAudio();
        a.currentTime = 0;
        a.volume = 0.02;
        const p = a.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
        fadeTo(0.58, 700);
      } catch {}
    }

    function chime() {
      pauseMainAnthem();
    }

    function softFinish() {
      fadeTo(0.36, 800);
    }

    function finale() {
      fadeTo(0, 1100, stop);
    }

    function stop() {
      clearFade();
      if (audio) {
        try { audio.pause(); audio.currentTime = 0; } catch {}
      }
    }

    return { start, chime, softFinish, finale, stop };
  }

  function buildPreloaderBeats(isXmas) {
    const [q1, q2, q3, q4, q5, q6, q7] = pickQuotes(isXmas ? XMAS_QUOTE_POOL : REGULAR_QUOTE_POOL, 7);
    const thankYou = isXmas ? XMAS_THANK_YOU_QUOTE : REGULAR_THANK_YOU_QUOTE;
    if (isXmas) {
      return [
        {
          eyebrow: "★ CHRISTMAS LAUNCH · SERVER 201 ★",
          text: "Are you ready for a completely different world — and to meet awesome people this Christmas?",
          isQuote: false,
          alliance: "HAV",
          phase: "leaders"
        },
        {
          eyebrow: "THE 201 CHRONICLES · HOLIDAY EDITION",
          text: `“${q1}”`,
          isQuote: true,
          alliance: "SoA",
          phase: "leaders"
        },
        {
          eyebrow: "FOUR BANNERS · ONE WINTER CITADEL",
          text: `“${q2}”`,
          isQuote: true,
          alliance: "ROF",
          phase: "leaders"
        },
        {
          eyebrow: "LEGENDS OF CELLBLOCK 201",
          text: `“${q3}”`,
          isQuote: true,
          alliance: "NBD",
          phase: "leaders"
        },
        {
          eyebrow: "SONS OF ANARCHY · R4 GIRLS",
          text: `“${q4}”`,
          isQuote: true,
          alliance: "SoA",
          phase: "squad",
          bgKey: "soa-girls"
        },
        {
          eyebrow: "SONS OF ANARCHY · R4 BOYS",
          text: `“${q5}”`,
          isQuote: true,
          alliance: "SoA",
          phase: "squad",
          bgKey: "soa-boys"
        },
        {
          eyebrow: "201 HAVEN · R4 GIRLS",
          text: `“${q6}”`,
          isQuote: true,
          alliance: "HAV",
          phase: "squad",
          bgKey: "hav-girls"
        },
        {
          eyebrow: "201 HAVEN · R4 BOYS",
          text: `“${q7}”`,
          isQuote: true,
          alliance: "HAV",
          phase: "squad",
          bgKey: "hav-boys"
        },
        {
          eyebrow: "★ WE MAKE 201 · WITH GRATITUDE ★",
          text: `“${thankYou}”`,
          isQuote: true,
          alliance: "ALL",
          phase: "finale",
          bgKey: "we-make-201"
        }
      ];
    }
    return [
      {
        eyebrow: "★ TAKING YOU TO CELLBLOCK 201 ★",
        text: "Wait a moment — we're taking you inside Cellblock 201. Ready to meet the legends of Server 201?",
        isQuote: false,
        alliance: "HAV",
        phase: "leaders"
      },
      {
        eyebrow: "THE 201 CHRONICLES · OFFICIAL HUB",
        text: `“${q1}”`,
        isQuote: true,
        alliance: "SoA",
        phase: "leaders"
      },
      {
        eyebrow: "FOUR BANNERS · ONE CITADEL",
        text: `“${q2}”`,
        isQuote: true,
        alliance: "ROF",
        phase: "leaders"
      },
      {
        eyebrow: "LEGENDS OF SERVER 201",
        text: `“${q3}”`,
        isQuote: true,
        alliance: "NBD",
        phase: "leaders"
      },
      {
        eyebrow: "SONS OF ANARCHY · R4 GIRLS",
        text: `“${q4}”`,
        isQuote: true,
        alliance: "SoA",
        phase: "squad",
        bgKey: "soa-girls"
      },
      {
        eyebrow: "SONS OF ANARCHY · R4 BOYS",
        text: `“${q5}”`,
        isQuote: true,
        alliance: "SoA",
        phase: "squad",
        bgKey: "soa-boys"
      },
      {
        eyebrow: "201 HAVEN · R4 GIRLS",
        text: `“${q6}”`,
        isQuote: true,
        alliance: "HAV",
        phase: "squad",
        bgKey: "hav-girls"
      },
      {
        eyebrow: "201 HAVEN · R4 BOYS",
        text: `“${q7}”`,
        isQuote: true,
        alliance: "HAV",
        phase: "squad",
        bgKey: "hav-boys"
      },
      {
        eyebrow: "★ WE MAKE 201 · WITH GRATITUDE ★",
        text: `“${thankYou}”`,
        isQuote: true,
        alliance: "ALL",
        phase: "finale",
        bgKey: "we-make-201"
      }
    ];
  }

  function startDesktopPreloader() {
    const isXmas = isChristmasDayIntro();
    if (!shouldRunDesktopPreloader(isXmas)) return;
    preloaderStarted = true;

    const seenKey = getPreloaderStorageKey(isXmas);
    let beats = buildPreloaderBeats(isXmas);

    function markIntroSeen() {
      if (!isXmas) return;
      try {
        if (window.localStorage) window.localStorage.setItem(seenKey, "1");
      } catch {}
    }

    const isPhoneView = window.innerWidth < MIN_DESKTOP_W;
    const root = document.createElement("div");
    root.id = "desktop-preloader";
    if (!isXmas) root.classList.add("d3d-mode-regular");
    if (isPhoneView) root.classList.add("d3d-mobile");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", isXmas ? "Welcome to Cellblock 201 Christmas Launch" : "Welcome to Cellblock 201");

    const leftDecor = isXmas
      ? `<div class="d3d-xmas-garland">${buildGarlandHtml(0)}</div>
         <div class="d3d-xmas-ornaments is-left">
           <div class="d3d-xmas-hang" style="--len:36px;--d:0s"><div class="d3d-xmas-string"></div><div class="d3d-xmas-bauble ruby"></div></div>
           <div class="d3d-xmas-hang" style="--len:56px;--d:-1.5s"><div class="d3d-xmas-string"></div><div class="d3d-xmas-bauble gold"></div></div>
         </div>`
      : "";
    const rightDecor = isXmas
      ? `<div class="d3d-xmas-garland">${buildGarlandHtml(2)}</div>
         <div class="d3d-xmas-ornaments is-right">
           <div class="d3d-xmas-hang" style="--len:56px;--d:-0.9s"><div class="d3d-xmas-string"></div><div class="d3d-xmas-bauble emerald"></div></div>
           <div class="d3d-xmas-hang" style="--len:36px;--d:-2.2s"><div class="d3d-xmas-string"></div><div class="d3d-xmas-bauble ruby"></div></div>
         </div>`
      : "";
    const particleLayer = isXmas
      ? `<div class="d3d-xmas-snow" aria-hidden="true">${buildSnowHtml()}</div>`
      : `<div class="d3d-ember-field" aria-hidden="true">${buildEmbersHtml()}</div>`;

    const orbitalGradStops = isXmas
      ? `<stop offset="0%" stop-color="#ff5c7a"/><stop offset="48%" stop-color="#fde047"/><stop offset="100%" stop-color="#34d399"/>`
      : `<stop offset="0%" stop-color="#f5c451"/><stop offset="50%" stop-color="#34d399"/><stop offset="100%" stop-color="#68b5ff"/>`;

    root.innerHTML = `
      <div class="d3d-loader-door d3d-loader-door-left" aria-hidden="true">
        ${leftDecor}
        <div class="d3d-door-ghosts d3d-leaders-grid">
          <div class="d3d-leader-ghost" data-alliance="HAV"><img src="./assets/bloomin-poster.jpg" alt="" loading="eager" decoding="async"></div>
          <div class="d3d-leader-ghost" data-alliance="SoA"><img src="./assets/omar-poster.jpg" alt="" loading="eager" decoding="async"></div>
        </div>
        <div class="d3d-door-ghosts d3d-squads-grid d3d-squads-soa">
          <div class="d3d-squad-ghost" data-squad-pair="soa" data-squad-idx="0" data-bg="soa-girls"><img src="./assets/soa-r4-girls-flames.jpg" alt="" loading="eager" decoding="async"></div>
        </div>
        <div class="d3d-door-ghosts d3d-squads-grid d3d-squads-hav">
          <div class="d3d-squad-ghost" data-squad-pair="hav" data-squad-idx="2" data-bg="hav-girls"><img src="./assets/hav-r4-girls.jpg" onerror="this.onerror=null;this.src='./assets/hav-r4-squad.jpg'" alt="" loading="eager" decoding="async"></div>
        </div>
        <div class="d3d-door-tag d3d-door-tag-tl">${isXmas ? "CHRISTMAS LAUNCH · DEC 25" : "CELLBLOCK 201 · CITADEL"}</div>
        <div class="d3d-door-tag d3d-door-tag-bl">${isXmas ? "HAV · SOA · WINTER CITADEL" : "HAV · SOA · ROYAL HUB"}</div>
      </div>
      <div class="d3d-loader-door d3d-loader-door-right" aria-hidden="true">
        ${rightDecor}
        <div class="d3d-door-ghosts d3d-leaders-grid">
          <div class="d3d-leader-ghost" data-alliance="ROF"><img src="./assets/sam-poster.jpg" alt="" loading="eager" decoding="async"></div>
          <div class="d3d-leader-ghost" data-alliance="NBD"><img src="./assets/squeak-poster.jpg" alt="" loading="eager" decoding="async"></div>
        </div>
        <div class="d3d-door-ghosts d3d-squads-grid d3d-squads-soa">
          <div class="d3d-squad-ghost" data-squad-pair="soa" data-squad-idx="1" data-bg="soa-boys"><img src="./assets/soa-r4-boys-flames.jpg" alt="" loading="eager" decoding="async"></div>
        </div>
        <div class="d3d-door-ghosts d3d-squads-grid d3d-squads-hav">
          <div class="d3d-squad-ghost" data-squad-pair="hav" data-squad-idx="3" data-bg="hav-boys"><img src="./assets/hav-r4-boys.jpg" alt="" loading="eager" decoding="async"></div>
        </div>
        <div class="d3d-door-tag d3d-door-tag-tr">SERVER 201 · UTC-02:00</div>
        <div class="d3d-door-tag d3d-door-tag-br">${isXmas ? "ROF · NBD · ROYAL WONDERLAND" : "ROF · NBD · ARCHIVES"}</div>
      </div>
      <div class="d3d-bg-showcase" aria-hidden="true">
        <div class="d3d-bg-slide is-finale-slide" data-bg="we-make-201">
          <img class="d3d-bg-sharp is-finale-img" src="./assets/we-make-201-desktop.jpg" alt="" loading="eager" decoding="async">
        </div>
      </div>
      <div class="d3d-mobile-slides" aria-hidden="true">
        <div class="d3d-mob-slide" data-mob-beat="0"><img class="d3d-mob-blur" src="./assets/bloomin-poster.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img is-portrait" src="./assets/bloomin-poster.jpg" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="1"><img class="d3d-mob-blur" src="./assets/omar-poster.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img is-portrait" src="./assets/omar-poster.jpg" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="2"><img class="d3d-mob-blur" src="./assets/sam-poster.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img is-portrait" src="./assets/sam-poster.jpg" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="3"><img class="d3d-mob-blur" src="./assets/squeak-poster.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img is-portrait" src="./assets/squeak-poster.jpg" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="4"><img class="d3d-mob-blur" src="./assets/soa-r4-girls-flames.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img" src="./assets/soa-r4-girls-flames.jpg" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="5"><img class="d3d-mob-blur" src="./assets/soa-r4-boys-flames.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img" src="./assets/soa-r4-boys-flames.jpg" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="6"><img class="d3d-mob-blur" src="./assets/hav-r4-girls.jpg" onerror="this.onerror=null;this.src='./assets/hav-r4-squad.jpg'" alt="" loading="eager" decoding="async"><img class="d3d-mob-img" src="./assets/hav-r4-girls.jpg" onerror="this.onerror=null;this.src='./assets/hav-r4-squad.jpg'" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="7"><img class="d3d-mob-blur" src="./assets/hav-r4-boys.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img" src="./assets/hav-r4-boys.jpg" alt="" loading="eager" decoding="async"></div>
        <div class="d3d-mob-slide" data-mob-beat="8"><img class="d3d-mob-blur" src="./assets/we-make-201-desktop.jpg" alt="" loading="eager" decoding="async"><img class="d3d-mob-img" src="./assets/we-make-201-desktop.jpg" alt="" loading="eager" decoding="async"></div>
      </div>
      ${particleLayer}
      <div class="d3d-loader-seam" aria-hidden="true"></div>
      <div class="d3d-portal-flash" aria-hidden="true"></div>
      <button type="button" class="d3d-skip-fab" id="d3d-preloader-skip-btn">Skip loading →</button>
      <div class="d3d-loader-center">
        <div class="d3d-orbital-wrap" aria-hidden="true">
          ${isXmas ? `<svg class="d3d-xmas-star" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5l2.6 7.4L22 12l-7.4 3.1L12 22.5l-2.6-7.4L2 12l7.4-3.1L12 1.5z"/></svg>` : ""}
          <div class="d3d-orbital-aura"></div>
          <svg class="d3d-orbital-svg" viewBox="0 0 124 124">
            <defs>
              <linearGradient id="d3dOrbitalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                ${orbitalGradStops}
              </linearGradient>
            </defs>
            <circle class="d3d-orbital-track" cx="62" cy="62" r="56"></circle>
            <circle class="d3d-orbital-comet" cx="62" cy="62" r="56"></circle>
            <circle class="d3d-orbital-orb" cx="118" cy="62" r="3.6"></circle>
          </svg>
          <div class="d3d-orbital-spin"></div>
          <div class="d3d-orbital-inner"></div>
          <div class="d3d-orbital-core">
            <span class="d3d-orbital-num">201</span>
            <span class="d3d-orbital-date">${isXmas ? "★ DEC 25 ★" : "SERVER 201"}</span>
          </div>
        </div>
        <div class="d3d-welcome-gate" id="d3d-welcome-gate">
          <div class="d3d-welcome-eyebrow">${isXmas ? "★ CHRISTMAS LAUNCH EDITION · SERVER 201 ★" : "★ TAKING YOU TO CELLBLOCK 201 ★"}</div>
          <div class="d3d-welcome-title">Hi! Welcome to Cellblock 201</div>
          <div class="d3d-welcome-sub">${isXmas ? (isPhoneView ? "Step inside our Royal Winter Wonderland — tap Next to light the gates with festive music." : "Step inside our Royal Winter Wonderland — click Next to light the gates with festive music.") : (isPhoneView ? "Wait a moment — we're taking you into Cellblock 201. Tap Next to open the gates with sound." : "Wait a moment — we're taking you into Cellblock 201. Click Next to open the gates with sound.")}</div>
          <button type="button" class="d3d-next-btn" id="d3d-preloader-next-btn">Next →</button>
          <div class="d3d-welcome-audio-note">♪ Best experienced with sound on</div>
        </div>
        <div class="d3d-sequence-wrap" id="d3d-sequence-wrap" aria-live="polite">
          <div class="d3d-beat-stage" id="d3d-beat-stage">
            ${beats.map((b, i) => `
              <div class="d3d-beat-slide" data-beat="${i}">
                <div class="d3d-beat-eyebrow">${b.eyebrow}</div>
                <div class="d3d-beat-text${b.isQuote ? " is-quote" : ""}">${b.text}</div>
              </div>
            `).join("")}
          </div>
          <div class="d3d-loader-wave-wrap">
            <div class="d3d-aurora-ribbon" aria-hidden="true">
              <div class="d3d-aurora-beam"></div>
            </div>
          </div>

          <div class="d3d-alliance-strip" aria-hidden="true">
            ${["HAV", "SoA", "ROF", "NBD"].map(tag => `
              <span class="d3d-alliance-chip" data-alliance="${tag}"><span class="d3d-chip-dot"></span>${tag}</span>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    document.body.classList.add("d3d-preloading");
    document.body.appendChild(root);

    const nextBtn = root.querySelector("#d3d-preloader-next-btn");
    const enterBtn = root.querySelector("#d3d-preloader-enter-btn");
    const replayBtn = root.querySelector("#d3d-preloader-replay-btn");
    const slides = [...root.querySelectorAll(".d3d-beat-slide")];
    const chips = [...root.querySelectorAll(".d3d-alliance-chip")];
    const ghosts = [...root.querySelectorAll(".d3d-leader-ghost")];
    const squadGhosts = [...root.querySelectorAll(".d3d-squad-ghost")];
    const bgSlides = [...root.querySelectorAll(".d3d-bg-slide")];
    const mobSlides = [...root.querySelectorAll(".d3d-mob-slide")];
    const sound = createPreloaderSoundscape(isXmas);

    let curBeat = -1;
    let startedSeq = false;
    let enteringSite = false;
    let timers = [];

    function clearSeqTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function activateBeat(idx) {
      if (enteringSite || idx === curBeat || idx < 0 || idx >= beats.length) return;
      if (curBeat >= 0 && slides[curBeat]) {
        slides[curBeat].classList.remove("is-active");
        slides[curBeat].classList.add("is-exit");
      }
      curBeat = idx;
      const b = beats[idx];
      const isSquadPhase = b.phase === "squad";
      const isSquadSoa = isSquadPhase && (idx === 4 || idx === 5);
      const isSquadHav = isSquadPhase && (idx === 6 || idx === 7);
      const isFinale = b.phase === "finale";
      root.classList.toggle("is-squad-phase", isSquadPhase);
      root.classList.toggle("is-squad-soa", isSquadSoa);
      root.classList.toggle("is-squad-hav", isSquadHav);
      root.classList.toggle("is-finale-phase", isFinale);

      if (slides[idx]) {
        slides[idx].classList.remove("is-exit");
        slides[idx].classList.add("is-active");
      }
      const allLit = b.alliance === "ALL";
      chips.forEach((chip, ci) => {
        const chipTag = chip.getAttribute("data-alliance");
        if (isSquadPhase || isFinale) {
          chip.classList.toggle("is-done", allLit || chipTag !== b.alliance);
          chip.classList.toggle("is-active", !allLit && chipTag === b.alliance);
        } else {
          chip.classList.toggle("is-done", allLit || ci < idx);
          chip.classList.toggle("is-active", !allLit && ci === idx);
        }
      });
      ghosts.forEach((g, gi) => {
        if (isSquadPhase || isFinale) {
          g.classList.remove("is-lit", "is-done");
        } else {
          g.classList.toggle("is-done", gi < idx);
          g.classList.toggle("is-lit", gi === idx);
        }
      });
      const squadIdx = isSquadPhase ? idx - 4 : -1;
      squadGhosts.forEach((sg) => {
        const si = Number(sg.getAttribute("data-squad-idx"));
        if (!isSquadPhase) {
          sg.classList.remove("is-lit", "is-done");
        } else {
          sg.classList.toggle("is-done", si < squadIdx);
          sg.classList.toggle("is-lit", si === squadIdx);
        }
      });
      bgSlides.forEach(sl => {
        sl.classList.toggle("is-active", isFinale && sl.getAttribute("data-bg") === b.bgKey);
      });
      mobSlides.forEach((ms, mi) => {
        ms.classList.toggle("is-active", mi === idx);
      });
      if (idx > 0) sound.chime(idx);
    }

    function runSequence(isReplay) {
      if (enteringSite) return;
      clearSeqTimers();
      if (isReplay) {
        beats = buildPreloaderBeats(isXmas);
        slides.forEach((sl, i) => {
          sl.classList.remove("is-active", "is-exit");
          const ey = sl.querySelector(".d3d-beat-eyebrow");
          const tx = sl.querySelector(".d3d-beat-text");
          if (ey) ey.textContent = beats[i].eyebrow;
          if (tx) tx.textContent = beats[i].text;
        });
        chips.forEach(c => c.classList.remove("is-active", "is-done"));
        ghosts.forEach(g => g.classList.remove("is-lit", "is-done"));
        squadGhosts.forEach(sg => sg.classList.remove("is-lit", "is-done"));
        bgSlides.forEach(sl => sl.classList.remove("is-active"));
        mobSlides.forEach(ms => ms.classList.remove("is-active"));
        root.classList.remove("is-ready", "is-squad-phase", "is-squad-soa", "is-squad-hav", "is-finale-phase");
        curBeat = -1;
      }
      startedSeq = true;
      sound.start();
      root.classList.add("is-playing");
      requestAnimationFrame(() => activateBeat(0));
      // Preload main website anthem in background while loading sequence plays
      timers.push(setTimeout(() => {
        if (typeof window.preloadBgAnthem === "function") window.preloadBgAnthem();
      }, 1200));

      const phoneNow = window.innerWidth < MIN_DESKTOP_W;
      const LEADER_MS = phoneNow ? 2200 : (isXmas ? 2650 : 2400);
      const SQUAD_MS = phoneNow ? 2250 : 2600;
      const ALL_LIT_HOLD_MS = 2100;
      const FINAL_HOLD_MS = phoneNow ? 2900 : 3200;
      let elapsed = 0;
      for (let bi = 1; bi < beats.length; bi++) {
        const prev = beats[bi - 1];
        const curr = beats[bi];
        elapsed += prev.phase === "squad" ? SQUAD_MS : LEADER_MS;

        // Desktop 4-panel doors: light up all 4 Leaders together for ~2s before 4 R4 Squads
        if (!phoneNow && prev.phase === "leaders" && curr.phase === "squad") {
          const allLeadersAt = elapsed;
          timers.push(setTimeout(() => {
            if (enteringSite) return;
            ghosts.forEach(g => { g.classList.remove("is-done"); g.classList.add("is-lit"); });
            chips.forEach(c => { c.classList.remove("is-active"); c.classList.add("is-done"); });
          }, allLeadersAt));
          elapsed += ALL_LIT_HOLD_MS;
        }

        // Desktop 2-by-2 doors: light up BOTH SoA cards together for ~2s before switching to HAV pair
        if (!phoneNow && bi === 6) {
          const bothSoaAt = elapsed;
          timers.push(setTimeout(() => {
            if (enteringSite) return;
            squadGhosts.forEach(sg => {
              if (sg.getAttribute("data-squad-pair") === "soa") {
                sg.classList.remove("is-done");
                sg.classList.add("is-lit");
              }
            });
          }, bothSoaAt));
          elapsed += ALL_LIT_HOLD_MS;
        }

        // Desktop 2-by-2 doors: light up BOTH HAV cards together for ~2s before WE MAKE 201 Finale
        if (!phoneNow && prev.phase === "squad" && curr.phase === "finale") {
          const bothHavAt = elapsed;
          timers.push(setTimeout(() => {
            if (enteringSite) return;
            squadGhosts.forEach(sg => {
              if (sg.getAttribute("data-squad-pair") === "hav") {
                sg.classList.remove("is-done");
                sg.classList.add("is-lit");
              }
            });
            chips.forEach(c => { c.classList.remove("is-active"); c.classList.add("is-done"); });
          }, bothHavAt));
          elapsed += ALL_LIT_HOLD_MS;
        }

        const targetIdx = bi;
        timers.push(setTimeout(() => activateBeat(targetIdx), elapsed));
      }
      timers.push(
        setTimeout(() => {
          if (enteringSite) return;
          enterCellblock();
        }, elapsed + FINAL_HOLD_MS)
      );
    }

    function enterCellblock() {
      if (enteringSite) return;
      enteringSite = true;
      clearSeqTimers();
      markIntroSeen();
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("resize", onResizeGuard);
      chips.forEach(c => { c.classList.remove("is-active"); c.classList.add("is-done"); });
      ghosts.forEach(g => { g.classList.remove("is-lit"); g.classList.add("is-done"); });
      sound.finale();
      // Smoothly crossfade into main website audio inside this click gesture (respects saved mute preference)
      if (typeof window.startBgAnthemFromPreloader === "function") window.startBgAnthemFromPreloader(1100);
      root.classList.remove("is-ready");
      root.classList.add("is-burst");
      setTimeout(() => {
        root.classList.add("is-open");
        document.body.classList.remove("d3d-preloading");
      }, 360);
      setTimeout(() => {
        sound.stop();
        if (root.parentNode) root.parentNode.removeChild(root);
      }, 1350);
    }

    const skipBtn = root.querySelector("#d3d-preloader-skip-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => runSequence(false), { once: true });
    }
    if (skipBtn) {
      skipBtn.addEventListener("click", enterCellblock, { once: true });
    }
    if (enterBtn) {
      enterBtn.addEventListener("click", enterCellblock, { once: true });
    }
    if (replayBtn) {
      replayBtn.addEventListener("click", () => runSequence(true));
    }

    // Mark seen if user leaves after starting their first-visit sequence
    const onPageHide = () => {
      if (startedSeq) markIntroSeen();
    };
    window.addEventListener("pagehide", onPageHide);

    const onResizeGuard = () => {
      root.classList.toggle("d3d-mobile", window.innerWidth < MIN_DESKTOP_W);
    };
    window.addEventListener("resize", onResizeGuard, { passive: true });
  }

  function bootDesktopExperience() {
    syncDesktop3D();
    startDesktopPreloader();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootDesktopExperience, { once: true });
  } else {
    bootDesktopExperience();
  }
})();
