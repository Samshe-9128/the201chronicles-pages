// Cellblock 201 — Shared Content & Game Token Helpers
function eText(key, fallback) {
  return (state.liveText && state.liveText[key] !== undefined && state.liveText[key] !== "") ? state.liveText[key] : fallback;
}
function eImg(key, fallback) {
  return (state.liveImages && state.liveImages[key]) ? state.liveImages[key] : fallback;
}
function gEmoji(key, fallback) {
  return (state.gameEmojis && state.gameEmojis[key] !== undefined) ? state.gameEmojis[key] : fallback;
}
function isImgToken(v) {
  return typeof isSafeImageUrl === "function" ? isSafeImageUrl(v) : /^https?:\/\//i.test(String(v || "").trim());
}
function renderGameToken(v) {
  return isImgToken(v)
    ? `<img loading="lazy" decoding="async" src="${esc(v)}" alt="" style="width:74%;height:74%;object-fit:contain;border-radius:8px;pointer-events:none;">`
    : esc(v);
}
