// ============================================================
// HATTIAN RIDE — Driver Ride Requests
// ============================================================

import { db, functions, getDriverProfile } from "../auth.js";
import {
  collection, query, where, onSnapshot, doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { el, toast, formatPKR, formatDate } from "../utils.js";
import { t } from "../i18n.js";

let localRejected = new Set();

export function renderRequests(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));
}

export function subscribeRequests(container, profile) {
  let unsub = () => {};

  (async () => {
    const drv = await getDriverProfile(profile.uid);
    if (!drv || !drv.approved) return;

    const q = query(
      collection(db, "bookings"),
      where("status", "==", "searching"),
      where("category", "==", drv.vehicleCategory)
    );

    unsub = onSnapshot(q, (snap) => {
      container.innerHTML = "";

      const items = [];
      snap.forEach((d) => {
        const b = { id: d.id, ...d.data() };
        if (!localRejected.has(b.id)) items.push(b);
      });

      if (items.length === 0) {
        container.appendChild(el("div", { class: "empty-state" },
          el("span", { class: "icon", text: "🚫" }),
          el("p", { text: t("noRequests") })
        ));
        return;
      }

      items.forEach((b) => {
        const card = el("div", { class: "ride-request-card" },
          el("div", { class: "list-item-header" },
            el("span", { class: "list-item-title", text: b.categoryLabel || b.category }),
            el("span", { class: "badge badge-warning", text: t("searching") })
          ),
          el("div", { class: "ride-request-route" },
            el("div", { class: "route-item" },
              el("span", { class: "route-icon", text: "📍" }),
              el("span", { text: b.pickup })
            ),
            el("div", { class: "route-item" },
              el("span", { class: "route-icon", text: "🏁" }),
              el("span", { text: b.destination })
            )
          ),
          b.instructions ? el("div", { class: "list-item-meta", text: `📝 ${b.instructions}` }) : null,
          el("div", { class: "ride-request-fare", text: formatPKR(b.estimatedFare) }),
          el("div", { class: "list-item-meta text-center", text: formatDate(b.createdAt) })
        );

        const acceptBtn = el("button", { class: "btn btn-block mt-1", text: t("accept") });
        const rejectBtn = el("button", { class: "btn btn-secondary btn-block mt-1", text: t("reject") });

        acceptBtn.onclick = async () => {
          acceptBtn.disabled = true;
          acceptBtn.textContent = t("loading");
          try {
            const acceptRide = httpsCallable(functions, "acceptRide");
            await acceptRide({ bookingId: b.id });
            toast("Ride accepted!", "success");
          } catch (err) {
            toast(err.message || "Could not accept", "error");
            acceptBtn.disabled = false;
            acceptBtn.textContent = t("accept");
          }
        };

        rejectBtn.onclick = () => {
          localRejected.add(b.id);
          card.remove();
        };

        const btnRow = el("div", { class: "btn-row mt-1" }, acceptBtn, rejectBtn);
        card.appendChild(btnRow);
        container.appendChild(card);
      });
    }, (err) => {
      console.error("requests listener error:", err);
    });
  })();

  return () => unsub();
}
