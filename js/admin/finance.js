// ============================================================
// HATTIAN RIDE — Admin: Finance
// ============================================================

import { db } from "../auth.js";
import {
  collection, getDocs, query, orderBy, limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, formatPKR, formatDate, toast } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    const [paySnap, setSnap] = await Promise.all([
      getDocs(query(collection(db, "payments"), orderBy("createdAt", "desc"), limit(200))),
      getDocs(query(collection(db, "settlements"), orderBy("createdAt", "desc"), limit(100)))
    ]);

    const payments = [];
    paySnap.forEach((d) => payments.push({ id: d.id, ...d.data() }));
    const settlements = [];
    setSnap.forEach((d) => settlements.push({ id: d.id, ...d.data() }));

    let totalValue = 0;
    let totalCommission = 0;
    let totalDriverEarnings = 0;
    payments.forEach((p) => {
      totalValue += Number(p.amount) || 0;
      totalCommission += Number(p.commission) || 0;
      totalDriverEarnings += Number(p.driverEarning) || 0;
    });

    let totalSettled = 0;
    settlements.forEach((s) => { totalSettled += Number(s.amount) || 0; });

    container.innerHTML = "";

    container.appendChild(el("div", { class: "stat-grid" },
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: formatPKR(totalValue) }),
        el("div", { class: "stat-label", text: "Total Ride Value" })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: formatPKR(totalCommission) }),
        el("div", { class: "stat-label", text: "Company Commission" })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: formatPKR(totalDriverEarnings) }),
        el("div", { class: "stat-label", text: "Driver Earnings" })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: formatPKR(totalSettled) }),
        el("div", { class: "stat-label", text: "Settlements Recorded" })
      )
    ));

    // Payments table
    const payCard = el("div", { class: "card" });
    payCard.appendChild(el("div", { class: "card-title", text: "Recent Payments" }));
    if (payments.length === 0) {
      payCard.appendChild(el("p", { class: "text-muted", text: "No payments yet." }));
    } else {
      const wrap = el("div", { class: "admin-table-wrap" });
      const table = el("table", { class: "admin-table" });
      table.appendChild(el("thead", {},
        el("tr", {},
          el("th", { text: "Date" }),
          el("th", { text: "Amount" }),
          el("th", { text: "Commission" }),
          el("th", { text: "Driver" }),
          el("th", { text: "Method" }),
          el("th", { text: "Status" })
        )
      ));
      const tbody = el("tbody", {});
      payments.slice(0, 50).forEach((p) => {
        tbody.appendChild(el("tr", {},
          el("td", { text: formatDate(p.createdAt) }),
          el("td", { text: formatPKR(p.amount) }),
          el("td", { text: formatPKR(p.commission) }),
          el("td", { text: formatPKR(p.driverEarning) }),
          el("td", { text: p.method || "cash" }),
          el("td", {},
            el("span", { class: `badge ${p.status === 'recorded' ? '' : 'badge-warning'}`, text: p.status || "-" })
          )
        ));
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      payCard.appendChild(wrap);
    }
    container.appendChild(payCard);

    // Settlements card
    const setCard = el("div", { class: "card" });
    setCard.appendChild(el("div", { class: "card-title", text: "Settlements" }));
    if (settlements.length === 0) {
      setCard.appendChild(el("p", { class: "text-muted", text: "No settlements yet." }));
    } else {
      const wrap = el("div", { class: "admin-table-wrap" });
      const table = el("table", { class: "admin-table" });
      table.appendChild(el("thead", {},
        el("tr", {},
          el("th", { text: "Date" }),
          el("th", { text: "Driver" }),
          el("th", { text: "Amount" }),
          el("th", { text: "Method" }),
          el("th", { text: "Note" })
        )
      ));
      const tbody = el("tbody", {});
      settlements.slice(0, 50).forEach((s) => {
        tbody.appendChild(el("tr", {},
          el("td", { text: formatDate(s.createdAt) }),
          el("td", { text: s.driverId?.slice(0, 8) || "-" }),
          el("td", { text: formatPKR(s.amount) }),
          el("td", { text: s.method || "cash" }),
          el("td", { text: s.note || "-" })
        ));
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      setCard.appendChild(wrap);
    }
    container.appendChild(setCard);

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load finance data." }));
  }
}
