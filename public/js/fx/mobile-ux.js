// ---------------------------------------------------------------------------
// CELLBLOCK 201 · MOBILE-NATIVE INTERACTION & ICON ENGINE (<= 768px ONLY)
// Custom SVG icons, sliding dock indicator, scroll-condensing header,
// and 60fps pointer/touch swipe-to-dismiss gestures for sheets & drawer.
// Desktop (>= 1024px) is completely untouched.
// ---------------------------------------------------------------------------

/** Strip leading/trailing emojis and dingbats from translated labels on mobile. */
function mobStripEmoji(str) {
  return String(str || "")
    .replace(/^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\u2600-\u27BF\s]+/gu, "")
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\u2600-\u27BF\s]+$/gu, "")
    .trim() || String(str || "").trim();
}

/** Cohesive 20–22px custom SVG icon library (uniform 1.85/2.15 stroke, resting outline vs active duotone). */
function mobIconSvg(name, active, cls) {
  const sw = active ? "2.15" : "1.85";
  const op = active ? "0.22" : "0";
  const c = cls || "mbn-svg";
  const attrs = `class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (name) {
    case "hub":
      return `<svg ${attrs}><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "board":
      return `<svg ${attrs}><rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" fill-opacity="${op}"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>`;
    case "news":
      return `<svg ${attrs}><path d="M4.5 5A1.5 1.5 0 0 1 6 3.5h10A1.5 1.5 0 0 1 17.5 5v14a1.5 1.5 0 0 1-1.5 1.5H6.5A2 2 0 0 1 4.5 18.5V5Z" fill="currentColor" fill-opacity="${op}"/><path d="M17.5 8.5h1.5a1 1 0 0 1 1 1V18a2.5 2.5 0 0 1-2.5 2.5H16"/><path d="M8.5 8.5h5M8.5 12.5h5M8.5 16.5h3"/></svg>`;
    case "arcade":
      return `<svg ${attrs}><rect x="2.5" y="6.5" width="19" height="11.5" rx="5" fill="currentColor" fill-opacity="${op}"/><path d="M8 10v4.5M5.75 12.25h4.5M15.5 11.25h.01M18 13.25h.01"/></svg>`;
    case "more":
      return `<svg ${attrs}><path d="M4 7h16M4 12h16M4 17h11"/></svg>`;
    case "close":
      return `<svg ${attrs}><path d="M18 6 6 18M6 6l12 12"/></svg>`;
    case "search":
      return `<svg ${attrs}><circle cx="11" cy="11" r="6.8"/><path d="m20 20-3.6-3.6"/></svg>`;
    case "vip":
      return `<svg ${attrs}><path d="M3.5 17.5 5 8l4.5 3.5L12 5.5l2.5 6L19 8l1.5 9.5H3.5Z" fill="currentColor" fill-opacity="${op}"/><path d="M4.5 20.5h15"/></svg>`;
    case "whoami":
      return `<svg ${attrs}><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="${op}"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.1 1c0 1.8-2.5 2.2-2.5 3.7"/><path d="M12 17.5h.01"/></svg>`;
    case "omar":
    case "tv":
      return `<svg ${attrs}><rect x="3" y="6" width="18" height="13" rx="2.5" fill="currentColor" fill-opacity="${op}"/><path d="m10 10 5 2.5-5 2.5V10Z"/><path d="m8.5 3.5 3.5 2.5 3.5-2.5"/></svg>`;
    case "alliances":
    case "swords":
      return `<svg ${attrs}><path d="m14.5 17.5 5 5M19.5 4.5 14 10l-4 4-5.5 5.5"/><path d="m4.5 4.5 5.5 5.5 4 4 5.5 5.5"/><path d="M14.5 4.5h5v5M9.5 4.5h-5v5"/></svg>`;
    case "gallery":
    case "crown":
      return `<svg ${attrs}><path d="M3.5 17.5 5 8l4.5 3.5L12 5.5l2.5 6L19 8l1.5 9.5H3.5Z" fill="currentColor" fill-opacity="${op}"/><path d="M4.5 20.5h15"/></svg>`;
    case "recent":
      return `<svg ${attrs}><rect x="3.5" y="5" width="17" height="14" rx="3" fill="currentColor" fill-opacity="${op}"/><circle cx="9" cy="10" r="1.5"/><path d="m5.5 17 4.5-4.5 3 3 2.5-2.5 3 4"/></svg>`;
    case "migrate":
      return `<svg ${attrs}><path d="M12 3c4.2 1.8 6.5 5.8 6.5 10.2l-3.2 2.3H8.7l-3.2-2.3C5.5 8.8 7.8 4.8 12 3Z" fill="currentColor" fill-opacity="${op}"/><circle cx="12" cy="10" r="2"/><path d="M8.5 15.5 6.5 19l3.5-1M15.5 15.5 17.5 19l-3.5-1"/></svg>`;
    case "admin":
    case "shield":
      return `<svg ${attrs}><path d="M12 3 4.5 6.2v5.3c0 4.6 3.1 8.1 7.5 9.5 4.4-1.4 7.5-4.9 7.5-9.5V6.2L12 3Z" fill="currentColor" fill-opacity="${op}"/><path d="M12 8v8M8.5 12h7"/></svg>`;
    case "clock":
      return `<svg ${attrs}><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="${op}"/><path d="M12 7.5V12l3 1.8"/></svg>`;
    case "calendar":
      return `<svg ${attrs}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="currentColor" fill-opacity="${op}"/><path d="M8 3.5v3M16 3.5v3M3.5 9.5h17"/></svg>`;
    case "image":
      return `<svg ${attrs}><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="currentColor" fill-opacity="${op}"/><circle cx="9" cy="9.5" r="1.5"/><path d="m20.5 15.5-4.5-4.5-6.5 6.5"/></svg>`;
    case "megaphone":
      return `<svg ${attrs}><path d="M4 11.5v1a2 2 0 0 0 2 2h1.5l5.5 4v-13l-5.5 4H6a2 2 0 0 0-2 2Z" fill="currentColor" fill-opacity="${op}"/><path d="M16.5 9.5a3.5 3.5 0 0 1 0 5M19 7.5a6.5 6.5 0 0 1 0 9"/></svg>`;
    case "book":
      return `<svg ${attrs}><path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16.5H7a2.5 2.5 0 0 0-2.5 2.5V5.5Z" fill="currentColor" fill-opacity="${op}"/><path d="M4.5 19.5A2.5 2.5 0 0 1 7 17h12.5"/></svg>`;
    case "globe":
      return `<svg ${attrs}><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="${op}"/><path d="M3.5 12h17M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17"/></svg>`;
    case "flame":
      return `<svg ${attrs}><path d="M12.5 3.5c.8 3.2-2.2 4.8-2.2 7.2 0 1.4 1 2.3 2.2 2.3 1.5 0 2.5-1.3 2.3-3 2.4 1.6 3.7 4 3.7 6.3a6.5 6.5 0 0 1-13 0c0-3.8 2.8-6.8 7-12.8Z" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "message":
      return `<svg ${attrs}><path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16H10l-4.5 3.5V16A2 2 0 0 1 4.5 14v-7.5Z" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "share":
      return `<svg ${attrs}><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.9 7.6-4.3M8.2 13.1l7.6 4.3"/></svg>`;
    case "arrow-left":
      return `<svg ${attrs}><path d="M19 12H5M11.5 5.5 5 12l6.5 6.5"/></svg>`;
    case "copy":
      return `<svg ${attrs}><rect x="9" y="9" width="11" height="11" rx="2" fill="currentColor" fill-opacity="${op}"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/></svg>`;
    case "check":
      return `<svg ${attrs}><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;
    case "gift":
      return `<svg ${attrs}><rect x="3.5" y="8.5" width="17" height="4" rx="1" fill="currentColor" fill-opacity="${op}"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5M12 8.5v12"/><path d="M12 8.5H8.5a2 2 0 1 1 0-4c2.2 0 3.5 4 3.5 4Zm0 0h3.5a2 2 0 1 0 0-4c-2.2 0-3.5 4-3.5 4Z"/></svg>`;
    case "quiz":
      return `<svg ${attrs}><path d="M4 19.5h16M5.5 16h13M6.5 10.5v5.5M10.2 10.5v5.5M13.8 10.5v5.5M17.5 10.5v5.5M3.5 10.5 12 4.5l8.5 6H3.5Z" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "puzzle":
      return `<svg ${attrs}><path d="M19.5 13.5v4a2 2 0 0 1-2 2h-4a2 2 0 1 1-3 0h-4a2 2 0 0 1-2-2v-4a2 2 0 1 1 0-3v-4a2 2 0 0 1 2-2h4a2 2 0 1 1 3 0h4a2 2 0 0 1 2 2v4a2 2 0 1 1 0 3Z" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "sound-on":
      return `<svg ${attrs}><path d="M4.5 9.5H8l5-4v13l-5-4H4.5v-5Z" fill="currentColor" fill-opacity="${op}"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg>`;
    case "sound-off":
      return `<svg ${attrs}><path d="M4.5 9.5H8l5-4v13l-5-4H4.5v-5Z" fill="currentColor" fill-opacity="${op}"/><path d="m16.5 9.5 4 4M20.5 9.5l-4 4"/></svg>`;
    case "duck":
      return `<svg ${attrs}><path d="M6.5 17.5h10.5a3.5 3.5 0 0 0 3-5.2c-.8-1.4-2.8-1.3-4.2-.8-.6-2.8-2.3-6-5.5-6-2.5 0-4.3 1.7-4.3 4 0 .7.2 1.4.5 2L4 12.8l2.5 1.2v3.5Z" fill="currentColor" fill-opacity="${op}"/><circle cx="10.2" cy="8.5" r=".7" fill="currentColor"/></svg>`;
    case "bolt":
      return `<svg ${attrs}><path d="M13 3 5.5 13h5.5l-1 8 8.5-10H13V3Z" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "sparkles":
      return `<svg ${attrs}><path d="m12 3 1.6 4.8L18.5 9.5l-4.9 1.6L12 16l-1.6-4.9L5.5 9.5l4.9-1.7L12 3Z" fill="currentColor" fill-opacity="${op}"/><path d="M18.5 15.5 19.3 18l2.2.7-2.2.8-.8 2.2-.7-2.2-2.3-.8 2.3-.7.7-2.5Z"/></svg>`;
    case "edit":
      return `<svg ${attrs}><path d="M12 20h8"/><path d="m16.5 3.5 4 4L8 20H4v-4L16.5 3.5Z" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "trash":
      return `<svg ${attrs}><path d="M4.5 6.5h15M9.5 6.5V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2"/><path d="M6.5 6.5 7.5 19a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5l1-12.5" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "undo":
      return `<svg ${attrs}><path d="M9 7 4 12l5 5"/><path d="M4 12h10.5a5 5 0 0 1 0 10H12"/></svg>`;
    case "all":
      return `<svg ${attrs}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" fill="currentColor" fill-opacity="${op}"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" fill-opacity="${op}"/></svg>`;
    case "users":
      return `<svg ${attrs}><circle cx="9.5" cy="8.5" r="3" fill="currentColor" fill-opacity="${op}"/><path d="M3.5 19a6 6 0 0 1 12 0"/><circle cx="16.5" cy="9.5" r="2.2"/><path d="M16.5 14a4.5 4.5 0 0 1 4 4.5"/></svg>`;
    case "smile":
      return `<svg ${attrs}><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="${op}"/><path d="M8.5 14.5a4 4 0 0 0 7 0"/><path d="M9.2 10h.01M14.8 10h.01"/></svg>`;
    case "inbox":
      return `<svg ${attrs}><path d="M4 13.5V6.5A2 2 0 0 1 6 4.5h12a2 2 0 0 1 2 2v7l-2.5 5.5a1.5 1.5 0 0 1-1.4 1H7.9a1.5 1.5 0 0 1-1.4-1L4 13.5Z" fill="currentColor" fill-opacity="${op}"/><path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20"/></svg>`;
    case "file-text":
      return `<svg ${attrs}><path d="M6 3.5h8.5L19 8v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5A1.5 1.5 0 0 1 6 3.5Z" fill="currentColor" fill-opacity="${op}"/><path d="M14 3.5V8h5M8.5 12h7M8.5 16h5"/></svg>`;
    case "chevron-right":
      return `<svg ${attrs}><path d="m9.5 6 6 6-6 6"/></svg>`;
    default:
      return "";
  }
}

/** Position the sliding active indicator pill under the current mobile bottom dock tab (LTR + RTL safe). */
function syncMobileDockIndicator() {
  if (window.innerWidth > 768) return;
  const nav = document.querySelector(".mobile-bottom-nav");
  if (!nav) return;
  const pill = nav.querySelector(".mbn-active-pill");
  const activeBtn = nav.querySelector(".mbn-btn.active");
  if (!pill || !activeBtn) return;
  const navRect = nav.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  if (!btnRect.width) return;
  const x = btnRect.left - navRect.left - (nav.clientLeft || 0);
  const y = btnRect.top - navRect.top - (nav.clientTop || 0);
  const prevX = typeof window._mobDockPillX === "number" ? window._mobDockPillX : null;
  pill.style.width = `${btnRect.width}px`;
  pill.style.height = `${btnRect.height}px`;
  pill.style.top = `${y}px`;
  if (prevX === null || Math.abs(prevX - x) < 1) {
    pill.style.transition = "none";
    pill.style.transform = `translate3d(${x}px, 0, 0)`;
    pill.classList.add("ready");
    void pill.offsetWidth;
    pill.style.transition = "";
  } else {
    pill.style.transition = "none";
    pill.style.transform = `translate3d(${prevX}px, 0, 0)`;
    pill.classList.add("ready");
    void pill.offsetWidth;
    pill.style.transition = "";
    pill.style.transform = `translate3d(${x}px, 0, 0)`;
  }
  window._mobDockPillX = x;
}

/** Condense the mobile header subtly on downward scroll for extra reading space. */
function syncMobileHeaderCondense() {
  const tb = document.querySelector(".topbar");
  if (!tb) return;
  if (window.innerWidth > 768) {
    tb.classList.remove("mob-condensed");
    return;
  }
  tb.classList.toggle("mob-condensed", (window.scrollY || 0) > 28);
}

/** Attach 60fps swipe-down-to-dismiss physics to the active bottom sheet modal on mobile. */
function attachActiveModalSwipe() {
  if (window.innerWidth > 768) return;
  const card = document.querySelector("#modal-root .modal-card");
  if (!card || card.dataset.mobSwipeBound) return;
  card.dataset.mobSwipeBound = "1";

  let startY = 0, startTime = 0, dy = 0, tracking = false;

  card.addEventListener("touchstart", (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    if (e.target && e.target.closest && e.target.closest("#dh-grid, #mem-g, #rs-launch-btn, .dh-wrap")) return;
    const t = e.touches[0];
    const rect = card.getBoundingClientRect();
    const nearTopHandle = (t.clientY - rect.top) <= 68;
    if (!nearTopHandle && card.scrollTop > 2) return;
    tracking = true;
    startY = t.clientY;
    startTime = Date.now();
    dy = 0;
  }, { passive: true });

  card.addEventListener("touchmove", (e) => {
    if (!tracking || !e.touches || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - startY;
    if (delta <= 12) {
      if (dy > 0) {
        dy = 0;
        card.style.transform = "";
      }
      return;
    }
    if (card.scrollTop > 2) {
      tracking = false;
      card.classList.remove("mob-dragging");
      card.style.transform = "";
      return;
    }
    dy = delta;
    card.classList.add("mob-dragging");
    card.style.transform = `translate3d(0, ${Math.min(delta, 360)}px, 0)`;
  }, { passive: true });

  const finish = () => {
    if (!tracking) return;
    tracking = false;
    card.classList.remove("mob-dragging");
    const elapsed = Math.max(1, Date.now() - startTime);
    const velocity = dy / elapsed;
    if (dy > 84 || (dy > 38 && velocity > 0.45)) {
      card.style.transform = "translate3d(0, 110%, 0)";
      setTimeout(() => { if (typeof closeModal === "function") closeModal(); }, 160);
    } else {
      card.style.transform = "";
    }
    dy = 0;
  };
  card.addEventListener("touchend", finish, { passive: true });
  card.addEventListener("touchcancel", finish, { passive: true });
}

/** Attach horizontal swipe-to-close gesture on the open mobile slide-out drawer. */
function attachMobileDrawerSwipe() {
  if (window.innerWidth > 768) return;
  const drawer = document.querySelector(".nav-strip.open");
  if (!drawer || drawer.dataset.mobSwipeBound) return;
  drawer.dataset.mobSwipeBound = "1";

  let startX = 0, dx = 0, tracking = false;
  const isRtl = document.documentElement.dir === "rtl";

  drawer.addEventListener("touchstart", (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    tracking = true;
    startX = e.touches[0].clientX;
    dx = 0;
  }, { passive: true });

  drawer.addEventListener("touchmove", (e) => {
    if (!tracking || !e.touches || e.touches.length !== 1) return;
    const raw = e.touches[0].clientX - startX;
    // Drawer slides in from right in LTR (swipe right to close), from left in RTL (swipe left to close)
    const directional = isRtl ? -raw : raw;
    if (directional <= 12) return;
    dx = directional;
    drawer.classList.add("mob-dragging");
    const tx = isRtl ? -directional : directional;
    drawer.style.transform = `translate3d(${tx}px, 0, 0)`;
  }, { passive: true });

  const finish = () => {
    if (!tracking) return;
    tracking = false;
    drawer.classList.remove("mob-dragging");
    if (dx > 72) {
      if (typeof toggleMobileDrawer === "function") toggleMobileDrawer(false);
    } else {
      drawer.style.transform = "";
    }
    dx = 0;
  };
  drawer.addEventListener("touchend", finish, { passive: true });
  drawer.addEventListener("touchcancel", finish, { passive: true });
}

/** Called after each app render() to keep mobile dock pill, header, and drawer gestures synced. */
function syncMobileUxAfterRender() {
  if (window.innerWidth > 768) return;
  requestAnimationFrame(() => {
    syncMobileDockIndicator();
    syncMobileHeaderCondense();
    attachMobileDrawerSwipe();
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("scroll", syncMobileHeaderCondense, { passive: true });
  window.addEventListener("resize", () => {
    syncMobileDockIndicator();
    syncMobileHeaderCondense();
  }, { passive: true });
}
