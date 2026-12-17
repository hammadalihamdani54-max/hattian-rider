// ============================================================
// HATTIAN RIDE — Admin Dashboard (Shell + Overview)
// ============================================================

import { db } from "../auth.js";
import {
  collection, getDocs, query, where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, formatPKR, toast } from "../utils.js";
import { t } from "../i18n.js";

let activeSection = "overview";

export async function render(main, profile) {
  main.innerHTML = "";

  const nav = el("div", { class: "admin-nav" });
  const navItems = [
    { id: "overview", emoji: "📊", label: t("overview") },
    { id: "customers", emoji: "👥", label: t("customers") },
    { id: "drivers", emoji: "🚗", label: t("drivers") },
    { id: "bookings", emoji: "📋", label: t("bookings") },
    { id: "fares", emoji: "💰", label: t("fares") },
    { id: "finance", emoji: "🏦", label: t("finance") },
    { id: "settings", emoji: "⚙️", label: t("settings") },
    { id: "logs", emoji: "📜", label: t("logs") }
  ];

  navItems.forEach((n) => {
    const btn = el("button", {
      class: `admin-nav-btn ${activeSection === n.id ? "active" : ""}`,
      onclick: () => { activeSection = n.id; render(main, profile); }
    },
      el("span", { class: "emoji", text: n.emoji }),
      el("span", { text: n.label })
    );
    nav.appendChild(btn);
  });

  main.appendChild(nav);

  const content = el("div", { id: "admin-content" });
  main.appendChild(content);

  // Lazy load each section
  try {
    if (activeSection === "overview") {
      await renderOverview(content, profile);
    } else if (activeSection === "customers") {
      const mod = await import("./customers.js");
      await mod.render(content, profile);
    } else if (activeSection === "drivers") {
      const mod = await import("./drivers.js");
      await mod.render(content, profile);
    } else if (activeSection === "bookings") {
      const mod = await import("./bookings.js");
      await mod.render(content, profile);
    } else if (activeSection === "fares") {
      const mod = await import("./fares.js");
      await mod.render(content, profile);
    } else if (activeSection === "finance") {
      const mod = await import("./finance.js");
      await mod.render(content, profile);
    } else if (activeSection === "settings") {
      const mod = await import("./settings.js");
      await mod.render(content, profile);
    } else if (activeSection === "logs") {
      const mod = await import("./logs.js");
      await mod.render(content, profile);
    }
  } catch (err) {
    console.error(err);
    content.appendChild(el("p", { class: "text-muted", text: "Failed to load section." }));
  }
}

async function renderOverview(container, profile) {
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    const [usersSnap, driversSnap, bookingsSnap] = await Promise.all([
      getDocs(collection(db, "users")),
      getDocs(collection(db, "drivers")),
      getDocs(collection(db, "bookings"))
    ]);

    let totalCustomers = 0;
    let totalDrivers = 0;
    let approvedDrivers = 0;
    let pendingDrivers = 0;
    let onlineDrivers = 0;

    usersSnap.forEach((d) => {
      const u = d.data();
      if (u.role === "customer") totalCustomers++;
    });

    driversSnap.forEach((d) => {
      const dr = d.data();
      totalDrivers++;
      if (dr.approved) approvedDrivers++;
      else pendingDrivers++;
      if (dr.online) onlineDrivers++;
    });

    let totalBookings = 0;
    let activeRides = 0;
    let completedRides = 0;
    let cancelledRides = 0;
    let totalRevenue = 0;
    let totalCommission = 0;

    bookingsSnap.forEach((d) => {
      const b = d.data();
      totalBookings++;
      if (["searching", "accepted", "arriving", "started"].includes(b.status)) activeRides++;
      if (b.status === "completed") {
        completedRides++;
        totalRevenue += Number(b.finalFare) || 0;
        totalCommission += Number(b.commission) || 0;
      }
      if (b.status === "cancelled") cancelledRides++;
    });

    container.innerHTML = "";

    const grid = el("div", { class: "stat-grid" },
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(totalCustomers) }),
        el("div", { class: "stat-label", text: t("totalCustomers") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(totalDrivers) }),
        el("div", { class: "stat-label", text: t("totalDrivers") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(approvedDrivers) }),
        el("div", { class: "stat-label", text: "Approved Drivers" })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(pendingDrivers) }),
        el("div", { class: "stat-label", text: t("pendingDrivers") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(onlineDrivers) }),
        el("div", { class: "stat-label", text: t("onlineDrivers") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(totalBookings) }),
        el("div", { class: "stat-label", text: "Total Bookings" })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(activeRides) }),
        el("div", { class: "stat-label", text: t("activeRides") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(completedRides) }),
        el("div", { class: "stat-label", text: t("completedRides") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(cancelledRides) }),
        el("div", { class: "stat-label", text: t("cancelledRides") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: formatPKR(totalRevenue) }),
        el("div", { class: "stat-label", text: "Total Ride Value" })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: formatPKR(totalCommission) }),
        el("div", { class: "stat-label", text: "Company Commission" })
      )
    );
    container.appendChild(grid);

    container.appendChild(el("div", { class: "card" },
      el("div", { class: "card-title", text: "Quick Tips" }),
      el("p", { class: "text-muted", text: "Use the navigation above to manage customers, approve drivers, review bookings, configure fares, track payments, and view audit logs." })
    ));

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load overview." }));
  }
}
