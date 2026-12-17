// ============================================================
// HATTIAN RIDE — Customer Booking Form
// ============================================================

import { db, functions } from "../auth.js";
import {
  collection, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { el, toast, formatPKR } from "../utils.js";
import { t } from "../i18n.js";
import { saveBookingDraft, getBookingDraft, clearBookingDraft } from "../offline.js";

export async function render(container, profile) {
  container.innerHTML = "";

  const draft = getBookingDraft() || {};
  const state = {
    category: draft.category || "bike",
    pickup: draft.pickup || "",
    destination: draft.destination || "",
    instructions: draft.instructions || "",
    distanceKm: draft.distanceKm || 0
  };

  const fareSnap = await getDocs(collection(db, "fare_settings"));
  const categories = [];
  fareSnap.forEach((d) => {
    const data = d.data();
    if (data.active !== false) categories.push({ id: d.id, ...data });
  });

  if (categories.length === 0) {
    categories.push(
      { id: "bike", label_en: "Bike", baseFare: 30, minFare: 40, perKm: 15, commissionPct: 10 },
      { id: "rickshaw", label_en: "Rickshaw", baseFare: 50, minFare: 70, perKm: 25, commissionPct: 10 },
      { id: "car", label_en: "Car", baseFare: 100, minFare: 150, perKm: 40, commissionPct: 10 }
    );
  }

  let places = [];
  try {
    const pSnap = await getDocs(collection(db, "places"));
    pSnap.forEach((d) => {
      const data = d.data();
      if (data.active !== false) places.push(data.name_en || data.name);
    });
  } catch (e) {}

  const formCard = el("div", { class: "card" });
  const catGrid = el("div", { class: "category-grid" });

  function drawCategories() {
    catGrid.innerHTML = "";
    categories.forEach((c) => {
      const isActive = state.category === c.id;
      const btn = el("button", {
        class: `category-btn ${isActive ? "active" : ""}`,
        onclick: () => { state.category = c.id; drawCategories(); updateFare(); saveDraft(); }
      },
        el("span", { class: "emoji", text: c.id === "bike" ? "🏍️" : c.id === "rickshaw" ? "🛺" : "🚗" }),
        el("span", { text: c.label_en || c.id })
      );
      catGrid.appendChild(btn);
    });
  }

  const pickupInput = el("input", { type: "text", placeholder: t("pickup"), oninput: (e) => { state.pickup = e.target.value; saveDraft(); } });
  pickupInput.value = state.pickup;
  const destInput = el("input", { type: "text", placeholder: t("destination"), oninput: (e) => { state.destination = e.target.value; saveDraft(); } });
  destInput.value = state.destination;
  const instrInput = el("textarea", { placeholder: t("instructions"), oninput: (e) => { state.instructions = e.target.value; saveDraft(); } });
  instrInput.value = state.instructions;
  const distanceInput = el("input", { type: "number", min: "0", step: "0.5", placeholder: "Distance (km)", oninput: (e) => { state.distanceKm = parseFloat(e.target.value) || 0; updateFare(); saveDraft(); } });
  distanceInput.value = state.distanceKm || "";

  const placesBox = el("div", { class: "mt-1" });
  places.slice(0, 8).forEach((pl) => {
    placesBox.appendChild(el("span", {
      class: "place-chip",
      text: pl,
      onclick: () => {
        if (!state.pickup) { state.pickup = pl; pickupInput.value = pl; }
        else { state.destination = pl; destInput.value = pl; }
        saveDraft();
      }
    }));
  });

  const fareDisplay = el("div", { class: "fare-display" },
    el("div", { class: "label", text: t("estimatedFare") }),
    el("div", { class: "amount", id: "fare-amount", text: "Rs 0" })
  );

  function computeFare() {
    const cat = categories.find((c) => c.id === state.category);
    if (!cat) return 0;
    const base = Number(cat.baseFare) || 0;
    const perKm = Number(cat.perKm) || 0;
    const minFare = Number(cat.minFare) || 0;
    let fare = base + (Number(state.distanceKm) || 0) * perKm;
    if (fare < minFare) fare = minFare;
    return Math.round(fare);
  }

  function updateFare() {
    const elAmt = document.getElementById("fare-amount");
    if (elAmt) elAmt.textContent = formatPKR(computeFare());
  }

  function saveDraft() {
    saveBookingDraft(state);
  }

  const submitBtn = el("button", { class: "btn btn-block mt-2", text: t("requestRide") });

  submitBtn.onclick = async () => {
    if (!state.pickup.trim() || !state.destination.trim()) {
      return toast(t("required"), "error");
    }
    if (!navigator.onLine) {
      saveDraft();
      return toast("You are offline. Booking saved as draft.", "warning", 4000);
    }
    submitBtn.disabled = true;
    submitBtn.textContent = t("loading");
    try {
      const createBooking = httpsCallable(functions, "createBooking");
      await createBooking({
        category: state.category,
        pickup: state.pickup.trim(),
        destination: state.destination.trim(),
        instructions: state.instructions.trim(),
        distanceKm: state.distanceKm || 0
      });
      clearBookingDraft();
      toast("Booking sent! Searching for driver…", "success");
      const mod = await import("./dashboard.js");
      const main = document.getElementById("main-content");
      if (main && window.__customerProfile) {
        mod.render(main, window.__customerProfile);
      }
    } catch (err) {
      console.error(err);
      toast(err.message || "Booking failed", "error", 5000);
      submitBtn.disabled = false;
      submitBtn.textContent = t("requestRide");
    }
  };

  drawCategories();
  updateFare();

  formCard.appendChild(el("div", { class: "card-title", text: t("bookRide") }));
  formCard.appendChild(el("div", { class: "form-group" }, el("label", { text: t("selectCategory") }), catGrid));
  formCard.appendChild(el("div", { class: "form-group" }, el("label", { text: t("pickup") }), pickupInput));
  if (places.length) formCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "Quick places" }), placesBox));
  formCard.appendChild(el("div", { class: "form-group" }, el("label", { text: t("destination") }), destInput));
  formCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "Distance (km) - Optional" }), distanceInput));
  formCard.appendChild(el("div", { class: "form-group" }, el("label", { text: t("instructions") }), instrInput));
  formCard.appendChild(fareDisplay);
  formCard.appendChild(submitBtn);

  container.appendChild(formCard);
}
