// Cellblock 201 — Core UI State & Client-Side Hash Router
let ui = {
  route: "hub",
  menuOpen: false,
  activeChannel: "announcements",
  activeNewsId: null,
  activeOmarVideoId: null,
  omarCinemaMode: false,
  newsCat: "All",
  newsQ: "",
  rosterQ: "",
  rosterAlliance: "All",
  riddleIdx: Math.floor(Math.random() * 18),
  hubRiddleIdx: Math.floor(Math.random() * 18),
  riddleRandomMode: true,
  showHint: false,
  riddleFeedback: "",
  adminSection: "inbox",
  adminQ: "",
  activeArcadeGame: null
};

function cleanupBeforeRouteChange(nextRoute) {
  if (typeof cancelPendingSearchRender === "function") cancelPendingSearchRender();
  if (typeof stopActiveArcadeGames === "function") stopActiveArcadeGames();
  ui.menuOpen = false;
  document.body.classList.remove("drawer-open");
  if (typeof closeModal === "function") closeModal();
  if (nextRoute && nextRoute !== "news") ui.activeNewsId = null;
  if (nextRoute && nextRoute !== "omar") ui.activeOmarVideoId = null;
  if (nextRoute && nextRoute !== "arcade") ui.activeArcadeGame = null;
  if (nextRoute && nextRoute !== "inbox") ui.inboxLikesPhotoId = null;
  const qb = document.getElementById("article-quick-bar");
  if (qb) qb.remove();
  const rp = document.getElementById("article-read-progress");
  if (rp) rp.remove();
  window._lastScrollY = 0;
}

function navigate(route) {
  let target = route === "events" ? "alliances" : route;
  if (target === "admin" && typeof isSamAdmin === "function" && !isSamAdmin()) {
    toast("🔒 Staff access required.");
    target = "hub";
  }
  cleanupBeforeRouteChange(target);
  if (target === "arcade") ui.activeArcadeGame = null;
  ui.route = target;
  try { window.history.replaceState(null, "", "#/" + target); } catch (e) {}
  render();
  try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
}
