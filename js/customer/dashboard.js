// ============================================================
// HATTIAN RIDE — Customer Dashboard (FIXED - v2)
// ============================================================

import { db } from "../auth.js";
import {
  collection, query, where, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el } from "../utils.js";
import { t } from "../i18n.js";
import * as bookingMod from "./booking.js";
import * as historyMod from "./history.js";
import * as feedbackMod from "./feedback.js";
import * as statusMod from "./status.js";

let activeTab = "book";
let unsubActiveBooking = null;

export async function render(main, profile) {
  window.__customerProfile = profile;

  if (unsubActiveBooking) { unsubActiveBooking(); unsubActiveBooking = null; }

  main.innerHTML = "";

  const q = query(
    collection(db, "bookings"),
    where("customerId", "==", profile.uid),
    where("status", "in", ["searching", "accepted", "arriving", "started"])
  );

  unsubActiveBooking = onSnapshot(q, (snap) => {
    if (!snap.empty) {
      const bdoc = snap.docs[0];
      const booking = { id: bdoc.id, ...bdoc.data() };
      activeTab = "status";
      drawTabs(main, profile, booking);
    } else {
      drawTabs(main, profile, null);
    }
  }, (err) => {
    console.error("dashboard listener error:", err);
    drawTabs(main, profile, null);
  });
}

function drawTabs(main, profile, activeBooking) {
  main.innerHTML = "";

  const headerCard = el("div", { class: "card" },
    el("div", { class: "card-title", text: `${t("welcome")}, ${profile.name || "Customer"}` }),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: t("phone") }),
      el("span", { class: "value", text: profile.phone || "-" })
    )
  );
  main.appendChild(headerCard);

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
    statusMod.render(content, profile, activeBooking);
    return;
  }

  if (activeTab === "book") {
    bookingMod.render(content, profile);
  } else if (activeTab === "history") {
    historyMod.render(content, profile);
  } else if (activeTab === "feedback") {
    feedbackMod.render(content, profile);
  }
}
