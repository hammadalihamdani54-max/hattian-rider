// ============================================================
// HATTIAN RIDE — Admin: Booking Management
// ============================================================

import { db } from "../auth.js";
import {
  collection, getDocs, query, orderBy, limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, toast, formatPKR, formatDate } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    const q = query(collection(db, "bookings"), orderBy("createdAt", "desc"), limit(200));
    const snap = await getDocs(q);

    const bookings = [];
    snap.forEach((d) => bookings.push({ id: d.id, ...d.data() }));

    container.innerHTML = "";

    if (bookings.length === 0) {
      container.appendChild(el("div", { class: "empty-state" },
        el("p", { text: "No bookings yet." })
      ));
      return;
    }

    const filterRow = el("div", { class: "filter-row" });
    const statusFilter = el("select", {},
      el("option", { value: "", text: "All statuses" }),
      el("option", { value: "searching", text: "Searching" }),
      el("option", { value: "accepted", text: "Accepted" }),
      el("option", { value: "arriving", text: "Arriving" }),
      el("option", { value: "started", text: "Started" }),
      el("option", { value: "completed", text: "Completed" }),
      el("option", { value: "cancelled", text: "Cancelled" })
    );
    const searchBox = el("input", { placeholder: "🔍 Customer, driver, place..." });
    filterRow.appendChild(statusFilter);
    filterRow.appendChild(searchBox);
    container.appendChild(filterRow);

    const tableWrap = el("div", { class: "admin-table-wrap" });
    const table = el("table", { class: "admin-table" });
    table.appendChild(el("thead", {},
      el("tr", {},
        el("th", { text: "Date" }),
        el("th", { text: "Customer" }),
        el("th", { text: "Driver" }),
        el("th", { text: "Route" }),
        el("th", { text: "Fare" }),
        el("th", { text: "Status" })
      )
    ));
    const tbody = el("tbody", {});
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    container.appendChild(tableWrap);

    function drawRows() {
      tbody.innerHTML = "";
      const st = statusFilter.value;
      const f = searchBox.value.toLowerCase().trim();

      bookings.filter((b) => {
        if (st && b.status !== st) return false;
        if (f) {
          const hay = `${b.customerName || ""} ${b.driverName || ""} ${b.pickup || ""} ${b.destination || ""}`.toLowerCase();
          if (!hay.includes(f)) return false;
        }
        return true;
      }).forEach((b) => {
        const tr = el("tr", {});
        tr.appendChild(el("td", { text: formatDate(b.createdAt) }));
        tr.appendChild(el("td", { text: b.customerName || "-" }));
        tr.appendChild(el("td", { text: b.driverName || "-" }));
        tr.appendChild(el("td", { text: `${b.pickup || ""} → ${b.destination || ""}` }));
        tr.appendChild(el("td", { text: formatPKR(b.finalFare || b.estimatedFare) }));
        tr.appendChild(el("td", {},
          el("span", { class: `status-badge status-${b.status}`, text: b.status })
        ));
        tbody.appendChild(tr);
      });
    }

    drawRows();
    statusFilter.onchange = drawRows;
    searchBox.oninput = drawRows;

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load bookings." }));
  }
}
