// ============================================================
// HATTIAN RIDE — Admin: Driver Management
// ============================================================

import { db, functions } from "../auth.js";
import {
  collection, getDocs, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { el, toast, formatPKR, formatDate, openModal, closeModal } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    const snap = await getDocs(collection(db, "drivers"));
    const drivers = [];
    snap.forEach((d) => drivers.push({ uid: d.id, ...d.data() }));

    // Sort: pending first, then by createdAt desc
    drivers.sort((a, b) => {
      if (a.approved !== b.approved) return a.approved ? 1 : -1;
      return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
    });

    container.innerHTML = "";

    // Stats
    const pending = drivers.filter((d) => !d.approved).length;
    const approved = drivers.filter((d) => d.approved && !d.suspended).length;
    const online = drivers.filter((d) => d.online).length;

    container.appendChild(el("div", { class: "stat-grid" },
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(pending) }),
        el("div", { class: "stat-label", text: t("pendingDrivers") })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(approved) }),
        el("div", { class: "stat-label", text: "Approved" })
      ),
      el("div", { class: "stat-card" },
        el("div", { class: "stat-value", text: String(online) }),
        el("div", { class: "stat-label", text: t("onlineDrivers") })
      )
    ));

    const searchBox = el("input", { class: "search-box", placeholder: "🔍 Search by name, phone, vehicle..." });
    container.appendChild(searchBox);

    const listBox = el("div", {});
    container.appendChild(listBox);

    function drawList(filter = "") {
      listBox.innerHTML = "";
      const f = filter.toLowerCase().trim();

      const filtered = drivers.filter((d) => {
        if (!f) return true;
        return (d.fullName || "").toLowerCase().includes(f)
          || (d.phone || "").includes(f)
          || (d.vehicleNumber || "").toLowerCase().includes(f);
      });

      if (filtered.length === 0) {
        listBox.appendChild(el("div", { class: "empty-state" },
          el("p", { text: "No drivers found." })
        ));
        return;
      }

      filtered.forEach((d) => {
        const card = el("div", { class: "card" });
        const header = el("div", { class: "list-item-header" },
          el("span", { class: "list-item-title", text: d.fullName || "Driver" }),
          el("span", {
            class: `badge ${d.approved ? (d.suspended ? 'badge-danger' : '') : 'badge-warning'}`,
            text: d.approved ? (d.suspended ? "Suspended" : "Approved") : "Pending"
          })
        );
        card.appendChild(header);

        card.appendChild(el("div", { class: "card-row" },
          el("span", { class: "label", text: t("phone") }),
          el("span", { class: "value", text: d.phone || "-" })
        ));
        card.appendChild(el("div", { class: "card-row" },
          el("span", { class: "label", text: t("vehicle") }),
          el("span", { class: "value", text: `${d.vehicleCategory || ""} • ${d.vehicleNumber || ""}` })
        ));
        card.appendChild(el("div", { class: "card-row" },
          el("span", { class: "label", text: "Details" }),
          el("span", { class: "value", text: d.vehicleDetails || "-" })
        ));
        card.appendChild(el("div", { class: "card-row" },
          el("span", { class: "label", text: "License" }),
          el("span", { class: "value", text: d.license || "-" })
        ));
        card.appendChild(el("div", { class: "card-row" },
          el("span", { class: "label", text: "Rides" }),
          el("span", { class: "value", text: String(d.totalRides || 0) })
        ));
        card.appendChild(el("div", { class: "card-row" },
          el("span", { class: "label", text: "Earnings" }),
          el("span", { class: "value", text: formatPKR(d.earnings || 0) })
        ));
        card.appendChild(el("div", { class: "card-row" },
          el("span", { class: "label", text: "Commission Owed" }),
          el("span", { class: "value", text: formatPKR(d.commissionOwed || 0) })
        ));

        const actions = el("div", { class: "btn-row mt-2" });

        if (!d.approved) {
          const approveBtn = el("button", { class: "btn btn-small", text: t("approve") });
          approveBtn.onclick = async () => {
            approveBtn.disabled = true;
            try {
              const setDriverApproval = httpsCallable(functions, "setDriverApproval");
              await setDriverApproval({ driverId: d.uid, approved: true });
              d.approved = true;
              drawList(searchBox.value);
              toast("Driver approved", "success");
            } catch (e) {
              toast(e.message || "Failed", "error");
              approveBtn.disabled = false;
            }
          };
          actions.appendChild(approveBtn);
        } else {
          const suspendBtn = el("button", {
            class: `btn btn-small ${d.suspended ? 'btn-secondary' : 'btn-danger'}`,
            text: d.suspended ? t("unsuspend") : t("suspend")
          });
          suspendBtn.onclick = async () => {
            suspendBtn.disabled = true;
            try {
              const setDriverSuspended = httpsCallable(functions, "setDriverSuspended");
              await setDriverSuspended({ driverId: d.uid, suspended: !d.suspended, reason: "" });
              d.suspended = !d.suspended;
              d.online = false;
              drawList(searchBox.value);
              toast("Updated", "success");
            } catch (e) {
              toast(e.message || "Failed", "error");
              suspendBtn.disabled = false;
            }
          };
          actions.appendChild(suspendBtn);
        }

        card.appendChild(actions);
        listBox.appendChild(card);
      });
    }

    drawList();
    searchBox.oninput = () => drawList(searchBox.value);

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load drivers." }));
  }
}
