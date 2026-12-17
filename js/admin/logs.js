// ============================================================
// HATTIAN RIDE — Admin: Audit Logs
// ============================================================

import { db } from "../auth.js";
import {
  collection, getDocs, query, orderBy, limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, formatDate, toast } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    const q = query(collection(db, "admin_logs"), orderBy("createdAt", "desc"), limit(100));
    const snap = await getDocs(q);

    container.innerHTML = "";

    if (snap.empty) {
      container.appendChild(el("div", { class: "empty-state" },
        el("span", { class: "icon", text: "📜" }),
        el("p", { text: "No admin actions logged yet." })
      ));
      return;
    }

    const card = el("div", { class: "card" });
    card.appendChild(el("div", { class: "card-title", text: "Recent Admin Actions" }));

    snap.forEach((d) => {
      const log = d.data();
      card.appendChild(el("div", { class: "list-item" },
        el("div", { class: "list-item-header" },
          el("span", { class: "list-item-title", text: log.action || "Action" }),
          el("span", { class: "badge", text: log.targetType || "—" })
        ),
        el("div", { class: "list-item-meta", text: `Target: ${log.targetId || "-"}` }),
        el("div", { class: "list-item-meta", text: `By: ${(log.adminId || "").slice(0, 8)}` }),
        el("div", { class: "list-item-meta", text: formatDate(log.createdAt) })
      ));
    });

    container.appendChild(card);

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load logs." }));
  }
}
