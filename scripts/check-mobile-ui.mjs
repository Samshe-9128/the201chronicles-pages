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

const PHONES = [
  { name: "Compact Android", width: 360, height: 800, dpr: 2 },
  { name: "iPhone SE", width: 375, height: 667, dpr: 2 },
  { name: "iPhone 14/15", width: 390, height: 844, dpr: 3 },
  { name: "OnePlus / Pixel", width: 412, height: 915, dpr: 2.625 },
  { name: "iPhone Pro Max", width: 430, height: 932, dpr: 3 }
];

const ROUTES = [
  "#/",
  "#/board",
  "#/news",
  "#/events",
  "#/alliances",
  "#/omar",
  "#/gallery",
  "#/arcade",
  "#/migrate",
  "#/vip",
  "#/admin"
];

const LANGS = ["en", "hi", "ar", "fa"];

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
      const addr = server.address();
      resolve({ server, port: addr.port });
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
  throw new Error("No Chromium/Chrome/Edge executable found.");
}

async function launchChrome(browserPath) {
  const userDataDir = path.join(process.env.TEMP || "/tmp", `cb201-mob-qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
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
    const timer = setTimeout(() => reject(new Error("Timed out waiting for Chrome DevTools endpoint.\n" + stderr)), 15000);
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

class CDPClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else resolve(msg.result);
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method) || [];
        for (const fn of handlers) fn(msg.params);
      }
    });
  }
  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    return new CDPClient(ws);
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  send(method, params = {}, sessionId = undefined) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const AUDIT_EXPR = `(() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const sw = document.documentElement.scrollWidth;
  const overflowPx = Math.max(0, Math.round(sw - vw));

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function inScrollContainer(el) {
    let p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const cs = getComputedStyle(p);
      if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && p.scrollWidth > p.clientWidth + 2) {
        return true;
      }
      p = p.parentElement;
    }
    return false;
  }

  const clipped = [];
  const smallTargets = [];
  const interactiveSel = "button, .btn, .nav-btn, .mbn-btn, .kebab-btn, .channel-btn, .news-pill, select.lang-select";
  for (const el of document.querySelectorAll(interactiveSel)) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    const label = (el.getAttribute("aria-label") || el.textContent || el.className || "").trim().replace(/\\s+/g, " ").slice(0, 36);
    if (!inScrollContainer(el)) {
      if (r.left < -1.5 || r.right > vw + 1.5) {
        clipped.push({ label, left: Math.round(r.left), right: Math.round(r.right), vw });
      }
    }
    const isCritical = el.matches(".mbn-btn, .top-actions .btn, .nav-btn, .kebab-btn, .modal-card button, .back-top-btn, .mob-admin-fab, .btn, .channel-btn, .news-pill, select.lang-select-mob");
    const isExemptTiny = el.classList.contains("tr-orig-btn") || el.closest(".edit-banner") || el.closest("footer");
    if (isCritical && !isExemptTiny) {
      if (r.height < 43.5 || r.width < 43.5) {
        smallTargets.push({ label, cls: el.className.slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) });
      }
    }
  }

  const overlaps = [];
  const bnav = document.querySelector(".mobile-bottom-nav");
  const bnavRect = bnav && isVisible(bnav) ? bnav.getBoundingClientRect() : null;
  const rectOverlap = (a, b) => a && b && !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);

  if (bnavRect) {
    for (const sel of [".mob-admin-fab", "#back-top-btn.show", "#toast", "#article-quick-bar"]) {
      const el = document.querySelector(sel);
      if (el && isVisible(el)) {
        const er = el.getBoundingClientRect();
        if (rectOverlap(bnavRect, er)) {
          overlaps.push({ a: ".mobile-bottom-nav", b: sel, aTop: Math.round(bnavRect.top), bBottom: Math.round(er.bottom) });
        }
      }
    }
    const modalOpen = Boolean(document.querySelector(".modal-bg"));
    const drawerOpen = document.body.classList.contains("drawer-open");
    if (!modalOpen && !drawerOpen) {
      const mainEl = document.querySelector("main");
      if (mainEl) {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
        window.scrollTo({ top: maxScroll, behavior: "instant" });
        const btBtn = document.getElementById("back-top-btn");
        if (btBtn && maxScroll > 420) btBtn.classList.add("show");
        if (btBtn && isVisible(btBtn)) {
          const er = btBtn.getBoundingClientRect();
          if (rectOverlap(bnavRect, er)) {
            overlaps.push({ a: ".mobile-bottom-nav", b: "#back-top-btn.show", aTop: Math.round(bnavRect.top), bBottom: Math.round(er.bottom) });
          }
        }
        const cards = [...mainEl.querySelectorAll(".card, .news-card, form, table")].filter(isVisible);
        const lastCard = cards[cards.length - 1];
        if (lastCard) {
          const lr = lastCard.getBoundingClientRect();
          if (lr.bottom > bnavRect.top + 2) {
            overlaps.push({ a: "last-card", b: ".mobile-bottom-nav", cardBottom: Math.round(lr.bottom), navTop: Math.round(bnavRect.top) });
          }
        }
        if (btBtn) btBtn.classList.remove("show");
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }
  } else {
    overlaps.push({ a: ".mobile-bottom-nav", b: "MISSING_OR_HIDDEN" });
  }

  const brokenImgs = [];
  for (const img of document.querySelectorAll("img")) {
    if (!isVisible(img)) continue;
    const src = img.getAttribute("src") || "";
    if (src.startsWith("./") || src.startsWith("assets/")) {
      if (img.complete && img.naturalWidth === 0) {
        brokenImgs.push(src);
      }
    }
  }

  return {
    vw,
    vh,
    sw,
    screensTall: Math.round((document.documentElement.scrollHeight / vh) * 10) / 10,
    overflowPx,
    dir: document.documentElement.dir || "ltr",
    lang: document.documentElement.lang || "en",
    clipped: clipped.slice(0, 8),
    smallTargets: smallTargets.slice(0, 10),
    overlaps,
    brokenImgs
  };
})()`;

async function main() {
  const { server, port } = await startStaticServer();
  const baseUrl = ["http:", "", `127.0.0.1:${port}`].join("/");
  const browserPath = findBrowser();
  const { proc, wsUrl, userDataDir } = await launchChrome(browserPath);
  const cdp = await CDPClient.connect(wsUrl);

  const matrix = [];
  let totalFailures = 0;

  try {
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });

    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Network.enable", {}, sessionId);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }, sessionId);

    const consoleErrors = [];
    cdp.on("Runtime.exceptionThrown", (p) => {
      const txt = p?.exceptionDetails?.exception?.description || p?.exceptionDetails?.text || "Unknown exception";
      consoleErrors.push(txt.slice(0, 160));
    });
    cdp.on("Runtime.consoleAPICalled", (p) => {
      if (p.type === "error") {
        const txt = (p.args || []).map((a) => a.value || a.description || "").join(" ");
        if (!txt.includes("/api/") && !txt.includes("404") && !txt.includes("Failed to load resource")) {
          consoleErrors.push(txt.slice(0, 160));
        }
      }
    });

    const evalJs = async (expression) => {
      const res = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
      }
      return res.result?.value;
    };

    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390, height: 844, deviceScaleFactor: 3, mobile: true
    }, sessionId);
    // Simulate post-unlock date (26 Dec 2026) inside the QA runner only without modifying production Launch Lock
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `(() => {
        const QA_NOW = Date.UTC(2026, 11, 26, 12, 0, 0);
        Date.now = () => QA_NOW;
      })();`
    }, sessionId);
    await cdp.send("Page.navigate", { url: baseUrl + "/#/hub" }, sessionId);
    await sleep(900);
    await evalJs(`
      localStorage.setItem("cb201_onboard_v1", JSON.stringify({ seen: true }));
      if (typeof closeModal === "function") closeModal();
      window._translateMissingTexts = async () => {};
    `);

    for (const phone of PHONES) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: phone.width,
        height: phone.height,
        deviceScaleFactor: phone.dpr,
        mobile: true
      }, sessionId);
      await sleep(100);

      const phoneSummary = {
        phone: `${phone.name} (${phone.width}x${phone.height})`,
        routesPassed: 0,
        routesTotal: 0,
        maxOverflow: 0,
        issues: []
      };

      for (const lang of LANGS) {
        await evalJs(`(async () => {
          if (typeof setLanguage === "function") await setLanguage(${JSON.stringify(lang)}, { silent: true });
        })()`);
        await sleep(100);

        const routesForLang = lang === "en" ? ROUTES : ["#/", "#/board", "#/news", "#/alliances", "#/migrate", "#/vip", "#/admin"];

        for (const route of routesForLang) {
          phoneSummary.routesTotal++;
          const errBefore = consoleErrors.length;
          await evalJs(`(() => {
            if (typeof closeModal === "function") closeModal();
            if (typeof ui !== "undefined") ui.menuOpen = false;
            location.hash = ${JSON.stringify(route)};
            if (typeof applyHashRoute === "function") applyHashRoute();
            if (typeof render === "function") render();
          })()`);
          await sleep(70);

          const res = await evalJs(AUDIT_EXPR);
          const newErrs = consoleErrors.slice(errBefore);
          phoneSummary.maxOverflow = Math.max(phoneSummary.maxOverflow, res.overflowPx);

          const expectedDir = (lang === "ar" || lang === "fa") ? "rtl" : "ltr";
          const dirBad = res.dir !== expectedDir;
          const ok = res.overflowPx === 0 &&
            res.clipped.length === 0 &&
            res.smallTargets.length === 0 &&
            res.overlaps.length === 0 &&
            res.brokenImgs.length === 0 &&
            !dirBad &&
            newErrs.length === 0;

          if (ok) {
            phoneSummary.routesPassed++;
          } else {
            totalFailures++;
            phoneSummary.issues.push({
              ctx: `${lang} ${route}`,
              overflowPx: res.overflowPx,
              dirBad: dirBad ? `${res.dir}!=${expectedDir}` : undefined,
              clipped: res.clipped.length ? res.clipped : undefined,
              smallTargets: res.smallTargets.length ? res.smallTargets : undefined,
              overlaps: res.overlaps.length ? res.overlaps : undefined,
              brokenImgs: res.brokenImgs.length ? res.brokenImgs : undefined,
              consoleErrors: newErrs.length ? newErrs : undefined
            });
          }
        }

        const interactiveChecks = [
          {
            name: `${lang} drawer`,
            setup: `(() => {
              if (typeof closeModal === "function") closeModal();
              if (typeof toggleMobileDrawer === "function") toggleMobileDrawer(true);
              else { ui.menuOpen = true; render(); }
              if (!document.body.classList.contains("drawer-open")) throw new Error("Missing drawer-open body scroll lock");
            })()`,
            teardown: `(() => {
              if (typeof toggleMobileDrawer === "function") toggleMobileDrawer(false);
              else { ui.menuOpen = false; render(); }
              if (document.body.classList.contains("drawer-open")) throw new Error("Stale drawer-open body scroll lock");
            })()`
          },
          {
            name: `${lang} modal:QuickSearch`,
            setup: `(() => {
              ui.menuOpen = false;
              openQuickSearch();
              if (!document.body.classList.contains("modal-open")) throw new Error("Missing modal-open body scroll lock");
            })()`,
            teardown: `(() => {
              closeModal();
              if (document.body.classList.contains("modal-open")) throw new Error("Stale modal-open body scroll lock");
            })()`
          },
          {
            name: `${lang} modal:AllianceQuiz`,
            setup: `(() => {
              ui.menuOpen = false;
              openAllianceQuizModal(false);
              if (typeof toast === "function") toast("Mobile QA Toast");
            })()`,
            teardown: `(() => { closeModal(); })()`
          },
          {
            name: `${lang} sheet:SpotlightHAV`,
            setup: `(() => {
              ui.menuOpen = false;
              openSpotlightSheet("alliance", "HAV");
            })()`,
            teardown: `(() => { closeModal(); })()`
          },
          {
            name: `${lang} tab:AlliancesSchedule`,
            setup: `(() => {
              ui.route = "alliances"; ui.alliancesTab = "schedule"; render();
            })()`,
            teardown: `(() => { ui.alliancesTab = "upcoming"; })()`
          },
          {
            name: `${lang} tab:GalleryPosters`,
            setup: `(() => {
              ui.route = "gallery"; ui.galleryTab = "posters"; render();
            })()`,
            teardown: `(() => { ui.galleryTab = "wardens"; })()`
          },
          {
            name: `${lang} news:ArticleReader`,
            setup: `(() => {
              const first = (typeof getNewsArticles === "function" && getNewsArticles()[0]) || null;
              if (first) openNewsArticle(first.id);
            })()`,
            teardown: `(() => { ui.activeNewsId = null; })()`
          }
        ];

        for (const ic of interactiveChecks) {
          phoneSummary.routesTotal++;
          const errBefore = consoleErrors.length;
          await evalJs(ic.setup);
          await sleep(90);
          const res = await evalJs(AUDIT_EXPR);
          await evalJs(ic.teardown);
          const newErrs = consoleErrors.slice(errBefore);
          phoneSummary.maxOverflow = Math.max(phoneSummary.maxOverflow, res.overflowPx);
          const ok = res.overflowPx === 0 &&
            res.clipped.length === 0 &&
            res.smallTargets.length === 0 &&
            res.overlaps.length === 0 &&
            res.brokenImgs.length === 0 &&
            newErrs.length === 0;
          if (ok) {
            phoneSummary.routesPassed++;
          } else {
            totalFailures++;
            phoneSummary.issues.push({
              ctx: ic.name,
              overflowPx: res.overflowPx,
              clipped: res.clipped.length ? res.clipped : undefined,
              smallTargets: res.smallTargets.length ? res.smallTargets : undefined,
              overlaps: res.overlaps.length ? res.overlaps : undefined,
              brokenImgs: res.brokenImgs.length ? res.brokenImgs : undefined,
              consoleErrors: newErrs.length ? newErrs : undefined
            });
          }
        }
      }

      matrix.push(phoneSummary);
    }
  } finally {
    cdp.close();
    try { proc.kill(); } catch {}
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }

  console.log("\n=== 5-PHONE MOBILE UI VERIFICATION MATRIX ===");
  for (const row of matrix) {
    const status = row.issues.length === 0 ? "PASS" : "FAIL";
    console.log(`[${status}] ${row.phone}: ${row.routesPassed}/${row.routesTotal} checks passed | maxOverflow=${row.maxOverflow}px`);
    if (row.issues.length) {
      for (const iss of row.issues.slice(0, 6)) {
        console.log("   -", JSON.stringify(iss));
      }
      if (row.issues.length > 6) {
        console.log(`   ... and ${row.issues.length - 6} more issues on this phone.`);
      }
    }
  }
  console.log(`\nTotal failing checks: ${totalFailures}`);
  process.exit(totalFailures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("Mobile QA harness failed:", err);
  process.exit(2);
});
