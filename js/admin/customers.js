// ============================================================
// HATTIAN RIDE — Admin: Customer Management
// ============================================================

import { db, functions } from "../auth.js";
import {
  collection, getDocs, query, where, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { el, toast, formatPKR, formatDate, escapeHtml } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    const q = query(collection(db, "users"), where("role", "==", "customer"));
    const snap = await getDocs(q);

    const customers = [];
    snap.forEach((d) => customers.push({ uid: d.id, ...d.data() }));
    customers.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

    container.innerHTML = "";

    if (customers.length === 0) {
      container.appendChild(el("div", { class: "empty-state" },
        el("p", { text: "No customers yet." })
      ));
      return;
    }

    const searchBox = el("input", { class: "search-box", placeholder: "🔍 Search by name or phone..." });
    container.appendChild(searchBox);

    const tableWrap = el("div", { class: "admin-table-wrap" });
    const table = el("table", { class: "admin-table" });
    const thead = el("thead", {},
      el("tr", {},
        el("th", { text: "Name" }),
        el("th", { text: "Phone" }),
        el("th", { text: "Status" }),
        el("th", { text: "Joined" }),
        el("th", { text: "Actions" })
      )
    );
    table.appendChild(thead);
    const tbody = el("tbody", {});
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    container.appendChild(tableWrap);

    function drawRows(filter = "") {
      tbody.innerHTML = "";
      const f = filter.toLowerCase().trim();
      customers.filter((c) => {
        if (!f) return true;
        return (c.name || "").toLowerCase().includes(f) || (c.phone || "").includes(f);
      }).forEach((c) => {
        const tr = el("tr", {});
        tr.appendChild(el("td", { text: c.name || "-" }));
        tr.appendChild(el("td", { text: c.phone || "-" }));
        tr.appendChild(el("td", {},
          el("span", { class: `badge ${c.blocked ? 'badge-danger' : ''}`, text: c.blocked ? "Blocked" : "Active" })
        ));
        tr.appendChild(el("td", { text: formatDate(c.createdAt) }));

        const actionsTd = el("td", {});
        const actionsBox = el("div", { class: "admin-actions" });

        const blockBtn = el("button", {
          class: `btn ${c.blocked ? 'btn-secondary' : 'btn-danger'}`,
          text: c.blocked ? t("unblock") : t("block"),
          onclick: async () => {
            blockBtn.disabled = true;
            try {
              const setUserBlocked = httpsCallable(functions, "setUserBlocked");
              await setUserBlocked({ userId: c.uid, blocked: !c.blocked });
              c.blocked = !c.blocked;
              drawRows(searchBox.value);
              toast("Updated", "success");
            } catch (e) {
              toast(e.message || "Failed", "error");
              blockBtn.disabled = false;
            }
          }
        });

        const histBtn = el("button", {
          class: "btn btn-secondary",
          text: "History",
          onclick: () => showCustomerHistory(c)
        });

        actionsBox.appendChild(blockBtn);
        actionsBox.appendChild(histBtn);
        actionsTd.appendChild(actionsBox);
        tr.appendChild(actionsTd);
        tbody.appendChild(tr);
      });
    }

    drawRows();
    searchBox.oninput = () => drawRows(searchBox.value);

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load customers." }));
  }
}

async function showCustomerHistory(customer) {
  const { openModal, closeModal } = await import("../utils.js");
  const modal = el("div", { class: "modal" },
    el("div", { class: "modal-title", text: `History: ${customer.name}` })
  );

  const listBox = el("div", {}, el("p", { class: "text-muted", text: t("loading") }));
  modal.appendChild(listBox);

  const closeBtn = el("button", { class: "btn btn-secondary btn-block mt-2", text: t("close"), onclick: closeModal });
  modal.appendChild(closeBtn);

  openModal(modal);

  try {
    const q = query(collection(db, "bookings"), where("customerId", "==", customer.uid));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
    items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

    listBox.innerHTML = "";
    if (items.length === 0) {
      listBox.appendChild(el("p", { class: "text-muted", text: t("noBookings") }));
    } else {
      items.slice(0, 20).forEach((b) => {
        listBox.appendChild(el("div", { class: "list-item" },
          el("div", { class: "list-item-header" },
            el("span", { class: "list-item-title", text: `${b.pickup} → ${b.destination}` }),
            el("span", { class: `status-badge status-${b.status}`, text: b.status })
          ),
          el("div", { class: "list-item-meta", text: formatPKR(b.finalFare || b.estimatedFare) + " • " + formatDate(b.createdAt) })
        ));
      });
    }
  } catch (e) {
    listBox.innerHTML = "";
    listBox.appendChild(el("p", { class: "text-muted", text: "Failed to load history." }));
  }
}
