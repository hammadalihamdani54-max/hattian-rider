// ============================================================
// HATTIAN RIDE — Customer Dashboard
// ============================================================

import { db, auth } from "../auth.js";
import {
  collection, query, where, onSnapshot, doc, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, toast, formatPKR, escapeHtml } from "../utils.js";
import { t } from "../i18n.js";
import { renderBook } from "./booking.js";
import { renderHistory } from "./history.js";
import { renderFeedback } from "./feedback.js";
import { renderStatus } from "./status.js";

let activeTab = "book";
let unsubActiveBooking = null;

export async function render(main, profile) {
  if (unsubActiveBooking) { unsubActiveBooking(); unsubActiveBooking = null; }

  main.innerHTML = "";

  // Check if there is an active booking
  const q = query(
    collection(db, "bookings"),
    where("customerId", "==", profile.uid),
    where("status", "in", ["searching", "accepted", "arriving", "started"])
  );

  unsubActiveBooking = onSnapshot(q, (snap) => {
    if (!snap.empty) {
      const booking = { id: snap.docs[0].id, ...snap.docs[0].data() };
      activeTab = "status";
      drawTabs(main, profile, booking);
    } else {
      drawTabs(main, profile, null);
    }
  }, (err) => {
    console.error(err);
  });
}

function drawTabs(main, profile, activeBooking) {
  main.innerHTML = "";

  // Header card
  const headerCard = el("div", { class: "card" },
    el("div", { class: "card-title", text: `${t("welcome")}, ${profile.name || "Customer"}` }),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: t("phone") }),
      el("span", { class: "value", text: profile.phone || "-" })
    )
  );
  main.appendChild(headerCard);

  // Tabs
  const tabs = el("div", { class: "tabs" });
  const tabDefs = [
    { id: "book", label: t("bookRide") },
    { id: "history", label: t("bookingHistory") },
    { id: "feedback", label: t("complain") }
  ];
  tabDefs.forEach((td) => {
    const btn = el("button", {
      class: `tab ${activeTab === td.id ? "active" : ""}`,
      text: td.label,
      onclick: () => { activeTab = td.id; drawTabs(main, profile, activeBooking); }
    });
    tabs.appendChild(btn);
  });
  main.appendChild(tabs);

  const content = el("div", { id: "customer-content" });
  main.appendChild(content);

  if (activeBooking) {
    renderStatus(content, profile, activeBooking);
    return;
  }

  if (activeTab === "book") {
    renderBook(content, profile);
  } else if (activeTab === "history") {
    renderHistory(content, profile);
  } else if (activeTab === "feedback") {
    renderFeedback(content, profile);
  }
}

// Helper to refresh after booking is created
export function refreshCustomerView() {
  const main = document.getElementById("main-content");
  if (main && window.__customerProfile) {
    render(main, window.__customerProfile);
  }
}
