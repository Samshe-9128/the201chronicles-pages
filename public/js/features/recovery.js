// Shared Event Archiving & Audit Type Inference (remaining from features/recovery.js — Phase 6B)
function inferAuditType(action) {
  const s = String(action || "").toLowerCase();
  if (/delet|remov|dismiss|declin|clear/.test(s)) return "delete";
  if (/edit|updat|sav|chang|reset/.test(s)) return "edit";
  if (/approv|add|creat|publish/.test(s)) return "add";
  return "info";
}

function isPastDatedEvent(ev) {
  if (!ev || ev.date === "daily" || Number(ev.repeatDays || 0) > 1) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ev.date || ""))) return false;
  const [Y, M, D] = ev.date.split("-").map(Number);
  const [eh, em] = String(ev.time || "00:00").split(":").map(Number);
  const evMs = Date.UTC(Y, M - 1, D, (isNaN(eh) ? 0 : eh) + 2, isNaN(em) ? 0 : em, 0);
  const nowMs = typeof cb201Now === "function" ? cb201Now() : Date.now();
  return evMs < nowMs - 3600 * 1000;
}

function getPastDatedEvents() {
  const out = [];
  (state.events || []).forEach((ev, idx) => {
    if (isPastDatedEvent(ev)) out.push({ ev, idx });
  });
  return out;
}

async function archivePastEvents() {
  if (!isOwner()) { toast("⛔ Owner access required."); return; }
  const past = getPastDatedEvents();
  if (!past.length) { toast("No past one-time events to clear."); return; }
  const confirmed = await uiConfirmModal({
    title: "Clear Past Events?",
    message: `Remove ${past.length} finished one-time event${past.length === 1 ? "" : "s"} from the schedule?`,
    confirmText: "Clear Past Events",
    cancelText: "Cancel",
    danger: true
  });
  if (!confirmed) return;
  const pastIds = new Set(past.map(p => p.ev));
  state.events = (state.events || []).filter(ev => !pastIds.has(ev));
  saveState();
  if (typeof syncKV === "function") syncKV("events");
  toast(`🧹 Cleared ${past.length} past event${past.length === 1 ? "" : "s"}!`);
  render();
}
