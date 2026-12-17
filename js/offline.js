// ============================================================
// HATTIAN RIDE — Offline Handling
// ============================================================

import { getLocal, setLocal, removeLocal, toast } from "./utils.js";
import { t } from "./i18n.js";

const DRAFT_KEY = "hr_booking_draft";

export function initOfflineBanner() {
  const banner = document.getElementById("offline-banner");
  if (!banner) return;

  const update = () => {
    if (navigator.onLine) {
      banner.classList.add("hidden");
    } else {
      banner.classList.remove("hidden");
      banner.querySelector("span").textContent = t("offline");
    }
  };

  window.addEventListener("online", () => {
    update();
    toast(t("youAreOnline") || "Back online", "success");
    retryQueue();
  });

  window.addEventListener("offline", () => {
    update();
    toast(t("offline"), "warning");
  });

  update();
}

export function saveBookingDraft(draft) {
  setLocal(DRAFT_KEY, { ...draft, savedAt: Date.now() });
}

export function getBookingDraft() {
  return getLocal(DRAFT_KEY, null);
}

export function clearBookingDraft() {
  removeLocal(DRAFT_KEY);
}

const QUEUE_KEY = "hr_offline_queue";

export function addToQueue(action) {
  const queue = getLocal(QUEUE_KEY, []);
  queue.push({ ...action, queuedAt: Date.now(), id: Math.random().toString(36).slice(2) });
  setLocal(QUEUE_KEY, queue);
}

export function getQueue() {
  return getLocal(QUEUE_KEY, []);
}

export function clearQueue() {
  removeLocal(QUEUE_KEY);
}

let retryHandler = null;

export function setQueueRetryHandler(fn) {
  retryHandler = fn;
}

export async function retryQueue() {
  if (!navigator.onLine || !retryHandler) return;
  const queue = getQueue();
  if (!queue.length) return;

  const remaining = [];
  for (const item of queue) {
    try {
      await retryHandler(item);
    } catch (e) {
      remaining.push(item);
    }
  }
  setLocal(QUEUE_KEY, remaining);
  if (remaining.length === 0) {
    toast("Pending items synced", "success");
  }
}
