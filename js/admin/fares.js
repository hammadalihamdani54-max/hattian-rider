// ============================================================
// HATTIAN RIDE — Admin: Fare Management
// ============================================================

import { db } from "../auth.js";
import {
  collection, getDocs, doc, setDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, toast } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    const snap = await getDocs(collection(db, "fare_settings"));
    const fares = [];
    snap.forEach((d) => fares.push({ id: d.id, ...d.data() }));

    // Seed defaults if empty
    if (fares.length === 0) {
      fares.push(
        { id: "bike", label_en: "Bike", label_ur: "بائیک", baseFare: 30, minFare: 40, perKm: 15, waitingCharge: 0, cancelCharge: 50, commissionPct: 10, active: true },
        { id: "rickshaw", label_en: "Rickshaw", label_ur: "رکشہ", baseFare: 50, minFare: 70, perKm: 25, waitingCharge: 0, cancelCharge: 50, commissionPct: 10, active: true },
        { id: "car", label_en: "Car", label_ur: "کار", baseFare: 100, minFare: 150, perKm: 40, waitingCharge: 0, cancelCharge: 50, commissionPct: 10, active: true }
      );
    }

    container.innerHTML = "";

    for (const fare of fares) {
      container.appendChild(drawFareCard(fare));
    }

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load fares." }));
  }
}

function drawFareCard(fare) {
  const card = el("div", { class: "card" });

  card.appendChild(el("div", { class: "card-title", text: `${fare.label_en || fare.id} (${fare.id})` }));

  const fields = [
    { key: "label_en", label: "English Label", type: "text" },
    { key: "label_ur", label: "Urdu Label", type: "text" },
    { key: "baseFare", label: "Base Fare (Rs)", type: "number" },
    { key: "minFare", label: "Minimum Fare (Rs)", type: "number" },
    { key: "perKm", label: "Per KM (Rs)", type: "number" },
    { key: "waitingCharge", label: "Waiting Charge (Rs/min)", type: "number" },
    { key: "cancelCharge", label: "Cancel Charge (Rs)", type: "number" },
    { key: "commissionPct", label: "Commission (%)", type: "number" }
  ];

  const inputs = {};
  fields.forEach((f) => {
    const input = el("input", { type: f.type, value: fare[f.key] ?? "" });
    inputs[f.key] = input;
    card.appendChild(el("div", { class: "form-group" },
      el("label", { text: f.label }),
      input
    ));
  });

  // Active toggle
  const activeInput = el("input", { type: "checkbox" });
  activeInput.checked = fare.active !== false;
  card.appendChild(el("div", { class: "form-group" },
    el("label", { text: "Active (show to customers)" }),
    el("label", { class: "switch" }, activeInput, el("span", { class: "slider" }))
  ));

  const saveBtn = el("button", { class: "btn btn-block mt-1", text: t("save") });
  saveBtn.onclick = async () => {
    saveBtn.disabled = true;
    saveBtn.textContent = t("loading");
    try {
      const data = {
        label_en: inputs.label_en.value.trim() || fare.id,
        label_ur: inputs.label_ur.value.trim() || fare.id,
        baseFare: Number(inputs.baseFare.value) || 0,
        minFare: Number(inputs.minFare.value) || 0,
        perKm: Number(inputs.perKm.value) || 0,
        waitingCharge: Number(inputs.waitingCharge.value) || 0,
        cancelCharge: Number(inputs.cancelCharge.value) || 0,
        commissionPct: Number(inputs.commissionPct.value) || 0,
        active: activeInput.checked,
        updatedAt: new Date()
      };
      await setDoc(doc(db, "fare_settings", fare.id), data, { merge: true });
      toast(`${fare.label_en || fare.id} updated`, "success");
    } catch (e) {
      console.error(e);
      toast(e.message || "Save failed", "error");
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = t("save");
    }
  };
  card.appendChild(saveBtn);

  return card;
}
