// ============================================================
// HATTIAN RIDE — Driver Earnings
// ============================================================

import { db } from "../auth.js";
import {
  collection, query, where, getDocs, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, formatPKR, formatDate, toast } from "../utils.js";
import { t } from "../i18n.js";

export async function renderEarnings(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    // Get driver profile
    const { getDriverProfile } = await import("../auth.js");
    const drv = await getDriverProfile(profile.uid);
    if (!drv) {
      container.innerHTML = "";
      container.appendChild(el("p", { class: "text-muted", text: "Driver profile not found." }));
      return;
    }

    // Load all completed bookings for this driver
    const q = query(
      collection(db, "bookings"),
      where("driverId", "==", profile.uid),
      where("status", "==", "completed")
    );
    const snap = await getDocs(q);

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let todayEarnings = 0;
    let monthEarnings = 0;
    let todayRides = 0;
    let monthRides = 0;

    snap.forEach((d) => {
      const b = d.data();
      const ts = b.completedAt?.seconds ? b.completedAt.seconds * 1000 : 0;
      const earning = Number(b.driverEarning) || 0;
      if (ts >= startOfDay) { todayEarnings += earning; todayRides++; }
      if (ts >= startOfMonth) { monthEarnings += earning; monthRides++; }
    });

    container.innerHTML = "";

    // Summary cards
    const summary = el("div", { class: "earnings-summary" },
      el("div", { class: "earning-card" },
        el("div", { class: "earning-amount", text: formatPKR(todayEarnings) }),
        el("div", { class: "earning-label", text: `${t("todayEarnings")} (${todayRides} rides)` })
      ),
      el("div", { class: "earning-card" },
        el("div", { class: "earning-amount", text: formatPKR(monthEarnings) }),
        el("div", { class: "earning-label", text: `${t("monthEarnings")} (${monthRides} rides)` })
      ),
      el("div", { class: "earning-card" },
        el("div", { class: "earning-amount", text: formatPKR(drv.earnings || 0) }),
        el("div", { class: "earning-label", text: "Total Earnings" })
      ),
      el("div", { class: "earning-card" },
        el("div", { class: "earning-amount", text: formatPKR(drv.commissionOwed || 0) }),
        el("div", { class: "earning-label", text: t("commissionOwed") })
      )
    );
    container.appendChild(summary);

    // Stats
    const statsCard = el("div", { class: "card" },
      el("div", { class: "card-title", text: "Stats" }),
      el("div", { class: "card-row" },
        el("span", { class: "label", text: t("totalRides") }),
        el("span", { class: "value", text: String(drv.totalRides || 0) })
      ),
      el("div", { class: "card-row" },
        el("span", { class: "label", text: "Rating" }),
        el("span", { class: "value", text: (drv.rating || 0).toFixed(1) + " ⭐" })
      )
    );
    container.appendChild(statsCard);

    // Recent bookings list
    const recentCard = el("div", { class: "card" },
      el("div", { class: "card-title", text: "Recent Completed Rides" })
    );

    const items = [];
    snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
    items.sort((a, b) => (b.completedAt?.seconds || 0) - (a.completedAt?.seconds || 0));

    if (items.length === 0) {
      recentCard.appendChild(el("p", { class: "text-muted", text: "No completed rides yet." }));
    } else {
      items.slice(0, 15).forEach((b) => {
        recentCard.appendChild(el("div", { class: "list-item" },
          el("div", { class: "list-item-header" },
            el("span", { class: "list-item-title", text: `${b.pickup} → ${b.destination}` }),
            el("span", { class: "badge", text: formatPKR(b.driverEarning) })
          ),
          el("div", { class: "list-item-meta", text: `Fare: ${formatPKR(b.finalFare)} | Commission: ${formatPKR(b.commission)}` }),
          el("div", { class: "list-item-meta", text: formatDate(b.completedAt) })
        ));
      });
    }
    container.appendChild(recentCard);

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load earnings." }));
  }
}
