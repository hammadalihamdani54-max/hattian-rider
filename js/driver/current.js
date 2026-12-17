// ============================================================
// HATTIAN RIDE — Driver Current Trip
// ============================================================

import { db, functions, auth } from "../auth.js";
import {
  collection, query, where, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { el, toast, formatPKR, formatDate } from "../utils.js";
import { t } from "../i18n.js";

export function renderCurrent(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));
}

export function subscribeCurrent(container, profile) {
  let unsub = () => {};

  const q = query(
    collection(db, "bookings"),
    where("driverId", "==", profile.uid),
    where("status", "in", ["accepted", "arriving", "started"])
  );

  unsub = onSnapshot(q, (snap) => {
    container.innerHTML = "";

    if (snap.empty) {
      container.appendChild(el("div", { class: "empty-state" },
        el("span", { class: "icon", text: "🛣️" }),
        el("p", { text: "No active trip. Go to 'New Requests' to find rides." })
      ));
      return;
    }

    snap.forEach((docSnap) => {
      const b = { id: docSnap.id, ...docSnap.data() };
      container.appendChild(drawTripCard(b));
    });
  }, (err) => {
    console.error("current trip listener error:", err);
  });

  return () => unsub();
}

function drawTripCard(b) {
  const card = el("div", { class: "card" });

  card.appendChild(el("div", { class: "list-item-header" },
    el("span", { class: "list-item-title", text: b.categoryLabel || b.category }),
    el("span", { class: `status-badge status-${b.status}`, text: b.status })
  ));

  card.appendChild(el("div", { class: "card-row" },
    el("span", { class: "label", text: "Customer" }),
    el("span", { class: "value", text: b.customerName || "Customer" })
  ));
  card.appendChild(el("div", { class: "card-row" },
    el("span", { class: "label", text: t("phone") }),
    el("span", { class: "value", text: b.customerPhone || "-" })
  ));
  card.appendChild(el("div", { class: "card-row" },
    el("span", { class: "label", text: t("pickup") }),
    el("span", { class: "value", text: b.pickup })
  ));
  card.appendChild(el("div", { class: "card-row" },
    el("span", { class: "label", text: t("destination") }),
    el("span", { class: "value", text: b.destination })
  ));
  if (b.instructions) {
    card.appendChild(el("div", { class: "card-row" },
      el("span", { class: "label", text: "Instructions" }),
      el("span", { class: "value", text: b.instructions })
    ));
  }
  card.appendChild(el("div", { class: "card-row" },
    el("span", { class: "label", text: t("estimatedFare") }),
    el("span", { class: "value", text: formatPKR(b.estimatedFare) })
  ));

  // Call customer
  if (b.customerPhone) {
    card.appendChild(el("a", {
      class: "btn btn-secondary btn-block mt-1",
      href: `tel:${b.customerPhone}`,
      text: `📞 ${t("callCustomer")}`
    }));
  }

  // Status update button
  const updateBtn = el("button", { class: "btn btn-block mt-1" });
  let nextStatus = null;
  let nextLabel = "";

  if (b.status === "accepted") {
    nextStatus = "arriving";
    nextLabel = "Mark Arriving";
  } else if (b.status === "arriving") {
    nextStatus = "started";
    nextLabel = t("started");
  } else if (b.status === "started") {
    nextStatus = "completed";
    nextLabel = t("completed");
  }

  if (nextStatus) {
    updateBtn.textContent = nextLabel;
    updateBtn.onclick = async () => {
      updateBtn.disabled = true;
      updateBtn.textContent = t("loading");
      try {
        const updateBookingStatus = httpsCallable(functions, "updateBookingStatus");
        await updateBookingStatus({ bookingId: b.id, status: nextStatus });
        toast(`Status updated: ${nextStatus}`, "success");
      } catch (err) {
        toast(err.message || "Failed to update", "error");
        updateBtn.disabled = false;
        updateBtn.textContent = nextLabel;
      }
    };
    card.appendChild(updateBtn);
  }

  return card;
}
