// ============================================================
// HATTIAN RIDE — Customer Feedback & Complaints
// ============================================================

import { db, auth } from "../auth.js";
import {
  collection, addDoc, serverTimestamp, query, where, getDocs, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, toast, formatDate } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";

  // Complaint Form
  const formCard = el("div", { class: "card" });
  formCard.appendChild(el("div", { class: "card-title", text: t("complain") }));

  const msgInput = el("textarea", { placeholder: "Describe your issue..." });
  const submitBtn = el("button", { class: "btn btn-block mt-1", text: t("submit") });

  submitBtn.onclick = async () => {
    const msg = msgInput.value.trim();
    if (!msg) return toast(t("required"), "error");

    submitBtn.disabled = true;
    submitBtn.textContent = t("loading");
    try {
      await addDoc(collection(db, "complaints"), {
        fromUserId: profile.uid,
        fromRole: "customer",
        aboutUserId: null,
        bookingId: null,
        message: msg,
        status: "open",
        createdAt: serverTimestamp()
      });
      msgInput.value = "";
      toast("Complaint submitted", "success");
      loadMyComplaints(container, profile);
    } catch (e) {
      toast(e.message || "Failed to submit", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t("submit");
    }
  };

  formCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "Message" }), msgInput));
  formCard.appendChild(submitBtn);
  container.appendChild(formCard);

  // My complaints list
  const listCard = el("div", { class: "card" });
  listCard.id = "my-complaints";
  listCard.appendChild(el("div", { class: "card-title", text: "My Complaints" }));
  container.appendChild(listCard);

  await loadMyComplaints(container, profile);
}

async function loadMyComplaints(container, profile) {
  const listCard = container.querySelector("#my-complaints");
  if (!listCard) return;
  listCard.innerHTML = '<div class="card-title">My Complaints</div>';

  try {
    const q = query(
      collection(db, "complaints"),
      where("fromUserId", "==", profile.uid)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      listCard.appendChild(el("p", { class: "text-muted", text: "No complaints yet." }));
      return;
    }
    const items = [];
    snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
    items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    items.slice(0, 10).forEach((c) => {
      listCard.appendChild(el("div", { class: "list-item" },
        el("div", { class: "list-item-header" },
          el("span", { class: "list-item-title", text: c.message.slice(0, 50) }),
          el("span", { class: `badge ${c.status === 'resolved' ? '' : 'badge-warning'}`, text: c.status })
        ),
        el("div", { class: "list-item-meta", text: formatDate(c.createdAt) })
      ));
    });
  } catch (e) {
    listCard.appendChild(el("p", { class: "text-muted", text: "Could not load." }));
  }
}
