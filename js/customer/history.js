// ============================================================
// HATTIAN RIDE — Customer Booking History
// ============================================================

import { db } from "../auth.js";
import {
  collection, query, where, orderBy, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, formatPKR, formatDate, toast } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";

  const loading = el("div", { class: "text-center text-muted", text: t("loading") });
  container.appendChild(loading);

  try {
    const q = query(
      collection(db, "bookings"),
      where("customerId", "==", profile.uid),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    container.innerHTML = "";

    if (snap.empty) {
      container.appendChild(el("div", { class: "empty-state" },
        el("span", { class: "icon", text: "📋" }),
        el("p", { text: t("noBookings") })
      ));
      return;
    }

    snap.forEach((d) => {
      const b = { id: d.id, ...d.data() };
      const item = el("div", { class: "list-item" },
        el("div", { class: "list-item-header" },
          el("span", { class: "list-item-title", text: `${b.categoryLabel || b.category}` }),
          el("span", { class: `status-badge status-${b.status}`, text: b.status })
        ),
        el("div", { class: "list-item-meta", text: `📍 ${b.pickup} → ${b.destination}` }),
        el("div", { class: "list-item-meta mt-1", text: `💰 ${formatPKR(b.finalFare || b.estimatedFare)}` }),
        el("div", { class: "list-item-meta", text: `🕒 ${formatDate(b.createdAt)}` })
      );
      container.appendChild(item);
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("div", { class: "empty-state" },
      el("p", { text: "Could not load history. Try again." })
    ));
  }
}
