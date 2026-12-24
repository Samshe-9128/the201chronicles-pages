import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg"
};

const PROFILES = [
  { name: "Mobile 360x800", width: 360, height: 800, dpr: 2, mobile: true },
  { name: "Mobile 375x667 (Short)", width: 375, height: 667, dpr: 2, mobile: true },
  { name: "Mobile 390x844", width: 390, height: 844, dpr: 3, mobile: true },
  { name: "Desktop 1280x800", width: 1280, height: 800, dpr: 1, mobile: false }
];

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      if (cleanUrl === "/api/health" && (req.url || "").includes("_lockchk=")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: true, serverNow: Date.UTC(2026, 11, 26, 12, 0, 0) }));
      }
      if (cleanUrl.startsWith("/api/")) {
        res.writeHead(404, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: false, error: "local preview" }));
      }
      const relPath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
      const filePath = path.join(PUBLIC_DIR, path.normalize(relPath));
      if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("Not found");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser"
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chrome/Chromium/Edge binary found.");
}

async function launchChrome(browserPath) {
  const userDataDir = path.join(process.env.TEMP || "/tmp", `cb201-e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(userDataDir, { recursive: true });
  const proc = spawn(browserPath, [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-extensions",
    "--mute-audio",
    "--remote-debugging-port=0",
    `--user-data-dir=${userDataDir}`,
    "about:blank"
  ], { stdio: ["ignore", "pipe", "pipe"] });

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    const timer = setTimeout(() => reject(new Error("Timed out waiting for DevTools.\n" + stderr)), 15000);
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on (\S+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}).\n${stderr}`));
    });
  });
  return { proc, wsUrl, userDataDir };
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        const list = this.listeners.get(msg.method) || [];
        for (const fn of list) fn(msg.params, msg.sessionId);
      }
    });
  }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", (e) => reject(new Error(e.message || "WebSocket error")), { once: true });
    });
    return new CDP(ws);
  }
  send(method, params = {}, sessionId = undefined) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function evalJS(cdp, sessionId, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true
  }, sessionId);
  if (res.exceptionDetails) {
    const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text || "JS evaluation exception";
    throw new Error(desc);
  }
  return res.result ? res.result.value : undefined;
}

async function runProfile(cdp, baseUrl, profile) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  await cdp.send("Log.enable", {}, sessionId);
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: profile.width,
    height: profile.height,
    deviceScaleFactor: profile.dpr,
    mobile: profile.mobile
  }, sessionId);
  if (profile.mobile) {
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }, sessionId);
  }

  const runtimeErrors = [];
  cdp.on("Runtime.exceptionThrown", (params, sid) => {
    if (sid !== sessionId) return;
    const msg = params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || "Uncaught exception";
    runtimeErrors.push(msg);
  });
  cdp.on("Runtime.consoleAPICalled", (params, sid) => {
    if (sid !== sessionId) return;
    if (params.type === "error") {
      const txt = (params.args || []).map(a => a.value || a.description || "").join(" ");
      if (!/404|Failed to load resource/i.test(txt)) {
        runtimeErrors.push("console.error: " + txt);
      }
    }
  });

  const results = [];
  const check = (name, ok, detail = "") => {
    results.push({ name, ok: Boolean(ok), detail });
  };

  // Simulate post-unlock date (26 Dec 2026) inside the QA runner only without modifying production Launch Lock
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `(() => {
      const QA_NOW = Date.UTC(2026, 11, 26, 12, 0, 0);
      Date.now = () => QA_NOW;
    })();`
  }, sessionId);
  await cdp.send("Page.navigate", { url: `${baseUrl}/#/hub` }, sessionId);
  await sleep(900);

  await evalJS(cdp, sessionId, `(() => {
    if (typeof markOnboardSeen === "function") markOnboardSeen({ seen: true });
    if (typeof closeModal === "function") closeModal();
    return true;
  })()`);
  await sleep(150);

  // 1. BOTTOM NAV & SLIDE-OUT DRAWER (Mobile) OR TOP NAV (Desktop)
  if (profile.mobile) {
    const mbnRes = await evalJS(cdp, sessionId, `(() => {
      const tabs = ["hub", "recent", "news", "alliances"];
      const btns = [...document.querySelectorAll(".mobile-bottom-nav .mbn-btn")];
      if (btns.length !== 5) return { ok: false, reason: "Expected 5 bottom nav buttons, got " + btns.length };
      for (let i = 0; i < tabs.length; i++) {
        const curBtns = [...document.querySelectorAll(".mobile-bottom-nav .mbn-btn")];
        curBtns[i].click();
        if (ui.route !== tabs[i]) return { ok: false, reason: "Bottom nav tab " + tabs[i] + " failed; ui.route=" + ui.route };
        if (document.body.classList.contains("drawer-open")) return { ok: false, reason: "Drawer stayed open on " + tabs[i] };
        const ov = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        if (ov > 0) return { ok: false, reason: "Overflow " + ov + "px on " + tabs[i] };
      }
      return { ok: true };
    })()`);
    check("Bottom Nav tabs (Home/Posts/News/Events)", mbnRes.ok, mbnRes.reason || "All 4 tabs switch cleanly, 0px overflow");

    const drawerScrollRes = await evalJS(cdp, sessionId, `(() => {
      const moreBtn = [...document.querySelectorAll(".mobile-bottom-nav .mbn-btn")][4];
      moreBtn.click();
      if (!document.body.classList.contains("drawer-open")) return { ok: false, reason: "drawer-open class not set" };
      const strip = document.querySelector(".nav-strip.open");
      const list = document.querySelector(".nav-strip.open .nav-list");
      if (!strip || !list) return { ok: false, reason: "Drawer or .nav-list missing" };
      const stripCs = getComputedStyle(strip);
      const listCs = getComputedStyle(list);
      const sr = strip.getBoundingClientRect();
      if (sr.height < window.innerHeight - 10) return { ok: false, reason: "Drawer height trapped: " + sr.height + " vs vh " + window.innerHeight };
      list.scrollTop = list.scrollHeight;
      const lastEl = list.querySelector(".mob-drawer-extras select, .mob-drawer-extras button:last-of-type");
      if (!lastEl) return { ok: false, reason: "No bottom element in drawer" };
      const lr = lastEl.getBoundingClientRect();
      const cx = lr.left + lr.width / 2;
      const cy = lr.top + lr.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      const covered = !hit || (!lastEl.contains(hit) && !hit.contains(lastEl) && !strip.contains(hit));
      return {
        ok: !covered && lr.bottom <= window.innerHeight + 2 && listCs.overflowY === "auto",
        reason: covered ? ("Bottom drawer item covered by " + (hit ? hit.className : "null")) : ("scrollTop=" + Math.round(list.scrollTop) + ", bottom=" + Math.round(lr.bottom) + "/" + window.innerHeight + ", overflowY=" + listCs.overflowY + ", stripFlex=" + stripCs.flexDirection)
      };
    })()`);
    check("Mobile Drawer flex-column scroll & unobstructed bottom item", drawerScrollRes.ok, drawerScrollRes.reason);

    const drawerRoutes = ["hub", "news", "omar", "vip", "board", "alliances", "gallery", "recent", "arcade", "migrate"];
    const drawerNavRes = await evalJS(cdp, sessionId, `(() => {
      if (ui.menuOpen) toggleMobileDrawer(false);
      const routes = ${JSON.stringify(drawerRoutes)};
      for (const r of routes) {
        const moreBtn = [...document.querySelectorAll(".mobile-bottom-nav .mbn-btn")][4];
        moreBtn.click();
        const btn = document.querySelector(".nav-strip.open .nav-btn[onclick*=\\"'" + r + "'\\"]");
        if (!btn) return { ok: false, reason: "Drawer button missing for " + r };
        btn.click();
        if (ui.route !== r) return { ok: false, reason: "Drawer route " + r + " failed; got " + ui.route };
        if (document.body.classList.contains("drawer-open")) return { ok: false, reason: "Drawer stayed open after clicking " + r };
        if (document.getElementById("article-quick-bar") || document.getElementById("article-read-progress")) {
          return { ok: false, reason: "Article overlay bled into " + r };
        }
        const ov = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        if (ov > 0) return { ok: false, reason: "Overflow " + ov + "px on " + r };
      }
      return { ok: true, count: routes.length };
    })()`);
    check("Drawer all 10 routes click, auto-close & zero bleed", drawerNavRes.ok, drawerNavRes.reason || `${drawerNavRes.count}/10 routes verified`);
  } else {
    const deskNavRes = await evalJS(cdp, sessionId, `(() => {
      const routes = ["hub", "news", "omar", "vip", "board", "alliances", "gallery", "recent", "arcade", "migrate"];
      for (const r of routes) {
        const btn = document.querySelector(".nav-strip .nav-btn[onclick*=\\"'" + r + "'\\"]");
        if (!btn) return { ok: false, reason: "Top nav button missing for " + r };
        btn.click();
        if (ui.route !== r) return { ok: false, reason: "Route " + r + " failed" };
        if (!document.querySelector(".nav-strip .nav-btn.active")) return { ok: false, reason: "No active nav highlight on " + r };
        const mobOnlyVis = [...document.querySelectorAll(".mob-only, .mob-seg-tabs")].some(el => getComputedStyle(el).display !== "none");
        if (mobOnlyVis) return { ok: false, reason: "Mobile-only element leaked on desktop route " + r };
        const ov = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        if (ov > 0) return { ok: false, reason: "Desktop overflow " + ov + "px on " + r };
      }
      return { ok: true, count: routes.length };
    })()`);
    check("Desktop Top Nav all 10 routes & zero mobile bleed", deskNavRes.ok, deskNavRes.reason || `${deskNavRes.count}/10 routes verified`);
  }

  // 2. HUB INTERACTIONS
  await evalJS(cdp, sessionId, `navigate('hub')`);
  await sleep(120);
  if (profile.mobile) {
    const hubSpotRes = await evalJS(cdp, sessionId, `(() => {
      const bubbles = [...document.querySelectorAll(".mob-story-ring .mob-story-bubble")];
      if (bubbles.length < 7) return { ok: false, reason: "Expected >=7 spotlight bubbles, got " + bubbles.length };
      for (let i = 0; i < bubbles.length; i++) {
        const cur = document.querySelectorAll(".mob-story-ring .mob-story-bubble")[i];
        const targetRoute = cur.getAttribute("data-story-route");
        cur.click();
        if (targetRoute) {
          if (ui.route !== targetRoute) return { ok: false, reason: "Story bubble route failed for " + targetRoute };
          navigate("hub");
          continue;
        }
        if (!document.querySelector("#modal-root .modal-card")) return { ok: false, reason: "Spotlight sheet failed for bubble #" + i };
        const closeBtn = document.querySelector("#modal-root .modal-close-btn");
        if (!closeBtn) return { ok: false, reason: "Modal close btn missing for bubble #" + i };
        closeBtn.click();
        if (document.querySelector("#modal-root .modal-card")) return { ok: false, reason: "Spotlight sheet failed to close for bubble #" + i };
      }
      const chip = document.querySelector(".mob-gift-chip");
      if (!chip) return { ok: false, reason: "No gift code chip found" };
      chip.click();
      if (!chip.classList.contains("copied")) return { ok: false, reason: "Gift chip did not show .copied state" };
      const nextEv = document.getElementById("mob-next-event-pill");
      if (!nextEv) return { ok: false, reason: "Next event pill missing" };
      return { ok: true, count: bubbles.length };
    })()`);
    check("Hub Spotlight Story Ring (all 6 bubbles) & Gift Code copy", hubSpotRes.ok, hubSpotRes.reason || `${hubSpotRes.count} sheets opened/closed + gift copied`);
  }

  const hubPollAndCtaRes = await evalJS(cdp, sessionId, `(() => {
    navigate('hub');
    const pollBtn = document.querySelector("button[onclick^='votePoll(']");
    if (!pollBtn) return { ok: false, reason: "No poll option button found" };
    pollBtn.click();
    const voted = Object.keys(state.votedPolls || {}).length > 0;
    if (!voted) return { ok: false, reason: "Poll vote did not record" };
    const ctaSel = window.innerWidth <= 768 ? ".mob-cta-grid button" : ".hero button";
    const ctas = [...document.querySelectorAll(ctaSel)];
    if (ctas.length < 4) return { ok: false, reason: "Expected 4 hero CTAs, got " + ctas.length };
    ctas[1].click();
    if (ui.route !== "arcade") return { ok: false, reason: "Arcade CTA did not navigate" };
    navigate('hub');
    document.querySelectorAll(ctaSel)[2].click();
    if (ui.route !== "vip") return { ok: false, reason: "VIP CTA did not navigate" };
    navigate('hub');
    document.querySelectorAll(ctaSel)[3].click();
    if (ui.route !== "board") return { ok: false, reason: "Board CTA did not navigate" };
    return { ok: true };
  })()`);
  check("Hub Poll voting & Hero CTAs", hubPollAndCtaRes.ok, hubPollAndCtaRes.reason || "Vote counted + all CTAs navigate cleanly");

  // 3. EVENTS/ALLIANCES & GALLERY SEGMENTED TABS
  const alliancesRes = await evalJS(cdp, sessionId, `(() => {
    navigate('alliances');
    if (window.innerWidth <= 768) {
      const tabOrder = ["upcoming", "schedule", "alliances"];
      for (const tb of tabOrder) {
        const btn = document.querySelector(".mob-seg-tabs .mob-seg-btn[data-tab='" + tb + "']");
        if (!btn) return { ok: false, reason: "Alliances segmented tab missing: " + tb };
        btn.click();
        const visPanels = [...document.querySelectorAll(".mob-tab-wrap > .mob-tab-panel")].filter(p => getComputedStyle(p).display !== "none");
        if (visPanels.length !== 1 || visPanels[0].dataset.panel !== tb) {
          return { ok: false, reason: "Cross-tab bleed on alliances/" + tb + ": visible=" + visPanels.map(p => p.dataset.panel).join(",") };
        }
        if (tb === "schedule") {
          const acc = document.querySelectorAll(".mob-acc summary")[1];
          if (acc) acc.click();
          if (!document.querySelectorAll(".mob-acc")[1]?.open) return { ok: false, reason: "Schedule accordion failed to expand" };
        }
        if (tb === "alliances") {
          const det = document.querySelector(".mob-blurb-acc summary");
          if (det) det.click();
          if (!document.querySelector(".mob-blurb-acc")?.open) return { ok: false, reason: "Alliance blurb failed to expand" };
        }
      }
      return { ok: true, detail: "Upcoming/Schedule/Alliances isolated (1 panel visible), accordion & blurb expand" };
    } else {
      const visPanels = [...document.querySelectorAll(".mob-tab-wrap > .mob-tab-panel")].filter(p => getComputedStyle(p).display !== "none");
      return { ok: visPanels.length === 3, detail: "Desktop shows all " + visPanels.length + " sections" };
    }
  })()`);
  check("Events/Alliances Segmented Tabs & Accordions", alliancesRes.ok, alliancesRes.reason || alliancesRes.detail);

  const galleryRes = await evalJS(cdp, sessionId, `(() => {
    navigate('gallery');
    if (window.innerWidth <= 768) {
      const wBtn = document.querySelector(".mob-seg-tabs .mob-seg-btn[data-tab='wardens']");
      const pBtn = document.querySelector(".mob-seg-tabs .mob-seg-btn[data-tab='posters']");
      if (!wBtn || !pBtn) return { ok: false, reason: "Gallery segmented tabs missing" };
      wBtn.click();
      let vis = [...document.querySelectorAll(".mob-tab-wrap > .mob-tab-panel")].filter(p => getComputedStyle(p).display !== "none");
      if (vis.length !== 1 || vis[0].dataset.panel !== "wardens") return { ok: false, reason: "Gallery wardens bleed" };
      const wCard = document.querySelector(".mob-tab-panel[data-panel='wardens'] .mob-gal-card");
      if (!wCard) return { ok: false, reason: "Warden card missing" };
      wCard.click();
      if (ui.route !== "profile" || !document.querySelector(".ig-profile-page")) return { ok: false, reason: "Warden profile page failed to open" };
      const backBtn = document.querySelector(".ig-back-btn");
      if (!backBtn) return { ok: false, reason: "Profile back button missing" };
      backBtn.click();
      if (ui.route !== "gallery") return { ok: false, reason: "Profile back button failed to return to gallery" };

      document.querySelector(".mob-seg-tabs .mob-seg-btn[data-tab='posters']").click();
      vis = [...document.querySelectorAll(".mob-tab-wrap > .mob-tab-panel")].filter(p => getComputedStyle(p).display !== "none");
      if (vis.length !== 1 || vis[0].dataset.panel !== "posters") return { ok: false, reason: "Gallery posters bleed" };
      const pCard = document.querySelector(".mob-tab-panel[data-panel='posters'] .mob-gal-card");
      if (!pCard) return { ok: false, reason: "Poster card missing" };
      pCard.click();
      if (!document.querySelector("#modal-root .modal-card")) return { ok: false, reason: "Poster detail sheet failed" };
      document.querySelector("#modal-root .modal-close-btn").click();
      return { ok: true, detail: "Wardens full profile page + Posters detail sheet open/close" };
    } else {
      const pImg = document.querySelector(".mob-tab-panel[data-panel='posters'] img[onclick]");
      if (!pImg) return { ok: false, reason: "Desktop poster click image missing" };
      pImg.click();
      const opened = Boolean(document.querySelector("#modal-root .modal-card"));
      closeModal();
      return { ok: opened, detail: "Desktop wardens & posters rendered + poster modal works" };
    }
  })()`);
  check("Gallery Segmented Tabs & Detail Sheets", galleryRes.ok, galleryRes.reason || galleryRes.detail);

  // 4. BOARD CHANNELS & HORIZONTAL STRIP
  const boardRes = await evalJS(cdp, sessionId, `(() => {
    navigate('board');
    const strip = document.querySelector(".channel-list");
    if (!strip) return { ok: false, reason: "Board channel-list missing" };
    const wrapVal = getComputedStyle(strip).flexWrap;
    if (window.innerWidth <= 860 && wrapVal !== "nowrap") return { ok: false, reason: "channel-list flexWrap=" + wrapVal };
    const count = document.querySelectorAll(".channel-list .channel-btn").length;
    if (count < 3) return { ok: false, reason: "Too few board channels: " + count };
    for (let i = 0; i < count; i++) {
      const b = document.querySelectorAll(".channel-list .channel-btn")[i];
      b.click();
      const act = document.querySelector(".channel-list .channel-btn.active");
      if (!act) return { ok: false, reason: "No active channel after click #" + i };
    }
    return { ok: true, detail: count + " channels clicked, flexWrap=" + wrapVal };
  })()`);
  check("Board channel strip & switching", boardRes.ok, boardRes.reason || boardRes.detail);

  // 5. NEWSROOM FILTERS, ARTICLE READER, SCROLL BARS & CROSS-TAB TEARDOWN
  const newsRes = await evalJS(cdp, sessionId, `(() => {
    navigate('news');
    const pillBar = document.querySelector(".news-cat-pills");
    if (!pillBar) return { ok: false, reason: "news-cat-pills missing" };
    const cs = getComputedStyle(pillBar);
    if (window.innerWidth <= 860 && cs.flexWrap !== "nowrap") return { ok: false, reason: "news-cat-pills wrapped: " + cs.flexWrap };
    const pillCount = document.querySelectorAll(".news-cat-pills .news-pill").length;
    for (let i = 0; i < pillCount; i++) {
      document.querySelectorAll(".news-cat-pills .news-pill")[i].click();
    }
    document.querySelectorAll(".news-cat-pills .news-pill")[0].click();
    const searchInp = document.getElementById("news-search-inp");
    if (!searchInp) return { ok: false, reason: "news-search-inp missing" };
    searchInp.value = "201";
    searchInp.dispatchEvent(new Event("input", { bubbles: true }));
    ui.newsQ = "";
    render();

    const artEl = window.innerWidth <= 768
      ? document.querySelector(".mob-news-cover, .mob-news-row")
      : document.querySelector(".news-card-title");
    if (!artEl) return { ok: false, reason: "No article card found to open" };
    artEl.click();
    if (!ui.activeNewsId) return { ok: false, reason: "Article did not open" };
    if (!document.getElementById("article-read-progress") || !document.getElementById("article-quick-bar")) {
      return { ok: false, reason: "Article progress or quick bar missing" };
    }
    window.scrollTo({ top: 320, behavior: "instant" });
    window.dispatchEvent(new Event("scroll"));
    const fillW = document.querySelector("#article-read-progress .mob-read-progress-fill")?.style.width || "0%";
    const hidDown = document.getElementById("article-quick-bar").classList.contains("hide-on-scroll");
    window.scrollTo({ top: 40, behavior: "instant" });
    window.dispatchEvent(new Event("scroll"));
    const shownUp = !document.getElementById("article-quick-bar").classList.contains("hide-on-scroll");

    const reactBtn = window.innerWidth <= 768
      ? document.querySelector("#article-quick-bar button[aria-label='React']")
      : document.querySelector(".news-react-btn");
    if (!reactBtn) return { ok: false, reason: "React button missing" };
    reactBtn.click();
    const backBtn = window.innerWidth <= 768
      ? document.querySelector("#article-quick-bar button[aria-label='Back']")
      : document.querySelector("main button[onclick*='activeNewsId=null']");
    if (!backBtn) return { ok: false, reason: "Back button missing" };
    backBtn.click();
    if (ui.activeNewsId !== null) return { ok: false, reason: "Back button did not exit article" };

    (window.innerWidth <= 768 ? document.querySelector(".mob-news-cover") : document.querySelector(".news-card-title")).click();
    if (!ui.activeNewsId) return { ok: false, reason: "Article reopen failed" };
    if (window.innerWidth <= 768) {
      document.querySelectorAll(".mobile-bottom-nav .mbn-btn")[3].click();
    } else {
      document.querySelector(".nav-strip .nav-btn[onclick*=\\"'arcade'\\"]").click();
    }
    const leaked = Boolean(document.getElementById("article-quick-bar") || document.getElementById("article-read-progress") || ui.activeNewsId);
    if (leaked) return { ok: false, reason: "Article overlay or activeNewsId leaked into Arcade!" };
    return { ok: true, detail: pillCount + " filter pills, progress=" + fillW + ", autoHide=" + (hidDown && shownUp) + ", clean Arcade jump" };
  })()`);
  check("Newsroom filters, Article Reader, scroll bar & clean teardown", newsRes.ok, newsRes.reason || newsRes.detail);

  // 6. ARCADE ALL 5 GAMES (DEDICATED PAGES + IN-PAGE START, RALLY SYNC REMOVED)
  const arcadeRes = await evalJS(cdp, sessionId, `(() => {
    navigate('arcade');
    const btns = [...document.querySelectorAll(".arcade-play-btn")];
    if (btns.length !== 5) return { ok: false, reason: "Expected 5 arcade play buttons, got " + btns.length };
    if (document.body.textContent.includes("Rally Sync")) return { ok: false, reason: "Rally Sync still visible on Arcade hub" };
    btns[0].click();
    if (ui.route !== "whoami") return { ok: false, reason: "Arcade WhoAmI button did not navigate" };
    const whoBack = document.querySelector(".arcade-back-btn");
    if (!whoBack) return { ok: false, reason: "WhoAmI page missing Back to Arcade button" };
    whoBack.click();
    if (ui.route !== "arcade") return { ok: false, reason: "WhoAmI Back to Arcade button did not return to Arcade" };
    for (let i = 1; i < 5; i++) {
      document.querySelectorAll(".arcade-play-btn")[i].click();
      if (ui.route !== "arcade" || !ui.activeArcadeGame) return { ok: false, reason: "Arcade game #" + i + " did not open its dedicated page" };
      const startBtn = document.getElementById("arcade-start-btn");
      if (!startBtn) return { ok: false, reason: "Arcade game #" + i + " page missing #arcade-start-btn" };
      startBtn.click();
      if (!document.getElementById("arcade-stage")) return { ok: false, reason: "Arcade game #" + i + " stage missing after start" };
      closeArcadeGame();
      if (ui.activeArcadeGame !== null) return { ok: false, reason: "Arcade game #" + i + " failed to return to Arcade hub" };
    }
    return { ok: true, detail: "All 5 arcade games open dedicated pages, start in-page, and return cleanly (Rally Sync removed)" };
  })()`);
  check("Arcade all 5 games dedicated pages & in-page start", arcadeRes.ok, arcadeRes.reason || arcadeRes.detail);

  // 7. QUICK SEARCH & ALLIANCE QUIZ
  const qsQuizRes = await evalJS(cdp, sessionId, `(() => {
    navigate('hub');
    const qsBtn = document.querySelector(".top-actions button[title*='Quick Search']");
    if (!qsBtn) return { ok: false, reason: "Quick Search button missing" };
    qsBtn.click();
    const inp = document.getElementById("qs-input");
    if (!inp) return { ok: false, reason: "Quick Search input missing" };
    runQuickSearch("HAV");
    const hit = document.querySelector("#qs-results button");
    if (!hit) return { ok: false, reason: "Quick Search returned 0 results for HAV" };
    hit.click();
    if (document.querySelector("#modal-root .modal-card")) return { ok: false, reason: "Quick Search modal did not close on result click" };

    openAllianceQuizModal(true);
    document.querySelector("#modal-root button[onclick='aqSetOrigin(true)']").click();
    for (let q = 0; q < 6; q++) {
      const opt = document.querySelector("#modal-root button[onclick^='aqPickOption(']");
      if (!opt) return { ok: false, reason: "Quiz option missing at Q" + (q + 1) };
      opt.click();
    }
    const copyResBtn = document.querySelector("#modal-root button[onclick^='copyTextValue(']");
    if (!copyResBtn) return { ok: false, reason: "Quiz result screen did not render" };
    closeModal();
    return { ok: true, detail: "Quick Search + 6-question Alliance Quiz full flow passed" };
  })()`);
  check("Quick Search & 6-Question Alliance Quiz", qsQuizRes.ok, qsQuizRes.reason || qsQuizRes.detail);

  // 8. LANGUAGE SWITCHER (en -> hi -> ar RTL -> en)
  const langRes = await evalJS(cdp, sessionId, `(async () => {
    navigate('hub');
    const seq = [["hi", "ltr"], ["ar", "rtl"], ["en", "ltr"]];
    for (const [code, dir] of seq) {
      await setLanguage(code, { closeDrawer: true, silent: true });
      if (document.documentElement.dir !== dir) return { ok: false, reason: "Lang " + code + " dir=" + document.documentElement.dir };
      const ov = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      if (ov > 0) return { ok: false, reason: "Overflow " + ov + "px in lang " + code };
    }
    return { ok: true, detail: "en -> hi -> ar (RTL, 0px overflow) -> en" };
  })()`);
  check("Language Switcher (en -> hi -> ar RTL -> en)", langRes.ok, langRes.reason || langRes.detail);

  // 9. OWNER HUB / ADMIN HUB — VISIBILITY, NAV PLACEMENT, 16 SECTIONS & 2-TIER RBAC
  const adminRes = await evalJS(cdp, sessionId, `(async () => {
    // 9a. Guest cannot see Admin/Owner Hub in nav and is redirected from /admin
    state.vipUser = null;
    navigate('hub');
    const guestLinks = Array.from(document.querySelectorAll(".nav-list > button.nav-btn")).map(b => b.getAttribute("onclick") || "");
    if (guestLinks.some(s => s.includes("'admin'"))) return { ok: false, reason: "Admin link visible to guest" };
    navigate('admin');
    if (ui.route !== "hub") return { ok: false, reason: "Guest was not redirected from /admin (route=" + ui.route + ")" };

    // 9b. Owner sees Owner Hub as LAST nav option + all 16 sections with 0px overflow
    const ownerAcc = (state.admins || []).find(a => a.isOwner) || (state.admins || [])[0];
    if (!ownerAcc) return { ok: false, reason: "No owner account in state.admins" };
    state.vipUser = { name: ownerAcc.label || ownerAcc.username, adminUsername: ownerAcc.username, alliance: "ROF", isAdmin: true, isOwner: true, roleTier: "owner", rank: 100 };
    navigate('admin');
    const ownerNavBtns = Array.from(document.querySelectorAll(".nav-list > button.nav-btn"));
    const lastOwnerNav = ownerNavBtns[ownerNavBtns.length - 1];
    if (!lastOwnerNav || !(lastOwnerNav.getAttribute("onclick") || "").includes("'admin'")) {
      return { ok: false, reason: "Owner Hub is not the last item in .nav-list" };
    }
    const isMob = window.innerWidth <= 860;
    const secSel = isMob ? ".hub-mobile-pills .hub-pill" : ".hub-sidebar .hub-nav-btn";
    const ownerSecs = document.querySelectorAll(secSel);
    if (ownerSecs.length !== 16) return { ok: false, reason: "Expected 16 Owner Hub sections, got " + ownerSecs.length };
    for (let i = 0; i < ownerSecs.length; i++) {
      const btn = document.querySelectorAll(secSel)[i];
      btn.click();
      const ov = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      if (ov > 0) return { ok: false, reason: "Owner Hub section #" + i + " overflow " + ov + "px" };
    }
    selectHubSection('site');
    if (!document.body.textContent.includes("Breaking Announcement Banner")) {
      return { ok: false, reason: "Breaking Announcement Banner missing from Owner Site & Banner" };
    }
    selectHubSection('news');
    if (!document.querySelector(".hub-row-actions .btn.danger")) {
      return { ok: false, reason: "Owner missing Delete button in News section" };
    }

    // 9c. Regular Admin sees Admin Hub as LAST nav option, only 12 sections, no Owner sections, no Delete buttons
    const tmpAdmin = { username: "__e2e_admin__", pass: "", label: "E2E Admin", isOwner: false, roleTier: "admin", rank: 50, perms: {} };
    state.admins.push(tmpAdmin);
    state.vipUser = { name: tmpAdmin.label, adminUsername: tmpAdmin.username, alliance: "HAV", isAdmin: true, isOwner: false, roleTier: "admin", rank: 50 };
    navigate('admin');
    const admNavBtns = Array.from(document.querySelectorAll(".nav-list > button.nav-btn"));
    const lastAdmNav = admNavBtns[admNavBtns.length - 1];
    if (!lastAdmNav || !(lastAdmNav.getAttribute("onclick") || "").includes("'admin'")) {
      return { ok: false, reason: "Admin Hub is not the last item in .nav-list" };
    }
    const admSecs = document.querySelectorAll(secSel);
    if (admSecs.length !== 12) return { ok: false, reason: "Expected 12 Admin Hub sections, got " + admSecs.length };
    selectHubSection('site');
    if (ui.adminSection !== "inbox") return { ok: false, reason: "Admin was able to open Owner-only section 'site'" };
    selectHubSection('news');
    if (document.querySelector(".hub-row-actions .btn.danger")) {
      return { ok: false, reason: "Delete button leaked to non-Owner Admin in News section" };
    }

    // Cleanup
    state.admins = state.admins.filter(a => a.username !== "__e2e_admin__");
    state.vipUser = null;
    navigate('hub');
    return { ok: true, detail: "Guest blocked + Owner (16 sections, last nav) + Admin (12 sections, no deletes, Owner sections blocked)" };
  })()`);
  check("Owner Hub / Admin Hub visibility, nav placement & 2-tier RBAC", adminRes.ok, adminRes.reason || adminRes.detail);

  // 10. ZERO CONSOLE/RUNTIME ERRORS
  check("Zero JS/Console runtime errors", runtimeErrors.length === 0, runtimeErrors.length ? runtimeErrors.join(" | ") : "0 uncaught exceptions, 0 console errors");

  await cdp.send("Target.closeTarget", { targetId });
  return results;
}

async function main() {
  const { server, port } = await startStaticServer();
  const baseUrl = ["http:", "", `127.0.0.1:${port}`].join("/");
  const browserPath = findBrowser();
  const { proc, wsUrl, userDataDir } = await launchChrome(browserPath);
  const cdp = await CDP.connect(wsUrl);
  let totalPass = 0, totalFail = 0;

  try {
    for (const profile of PROFILES) {
      console.log(`\n=== ${profile.name} ===`);
      const res = await runProfile(cdp, baseUrl, profile);
      for (const r of res) {
        if (r.ok) totalPass++;
        else totalFail++;
        console.log(`  [${r.ok ? "PASS" : "FAIL"}] ${r.name}${r.detail ? " — " + r.detail : ""}`);
      }
    }
  } finally {
    cdp.close();
    proc.kill();
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }

  console.log(`\nE2E Click & Function Summary: ${totalPass} passed, ${totalFail} failed`);
  process.exit(totalFail > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("E2E test runner error:", err);
  process.exit(1);
});
