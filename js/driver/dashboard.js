// ============================================================
// HATTIAN RIDE — Driver Dashboard (Shell + Router)
// ============================================================

import { db } from "../auth.js";
import {
  doc, updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, toast } from "../utils.js";
import { t } from "../i18n.js";
import { renderRequests, subscribeRequests } from "./requests.js";
import { renderCurrent, subscribeCurrent } from "./current.js";
import { renderEarnings } from "./earnings.js";
import { renderProfile } from "./profile.js";

let driverProfileRef = null;
let activeTab = "requests";
let unsubReq = null;
let unsubCur = null;
let refreshFn = null;

export async function render(main, profile) {
  driverProfileRef = profile;
  main.innerHTML = "";

  // If not registered as driver
  const { getDriverProfile } = await import("../auth.js");
  const drv = await getDriverProfile(profile.uid);

  if (!drv) {
    return renderRegistration(main, profile);
  }

  if (!drv.approved) {
    main.appendChild(el("div", { class: "card text-center" },
      el("span", { style: "font-size:48px", text: "⏳" }),
      el("div", { class: "card-title", text: "Account Pending Approval" }),
      el("p", { text: "Your driver account is waiting for admin approval. You'll be notified once approved." })
    ));
    return;
  }

  if (drv.suspended) {
    main.appendChild(el("div", { class: "card text-center" },
      el("span", { style: "font-size:48px", text: "🚫" }),
      el("div", { class: "card-title", text: "Account Suspended" }),
      el("p", { text: drv.suspendedReason || "Contact admin for details." })
    ));
    return;
  }

  drawShell(main, profile, drv);
}

function drawShell(main, profile, drv) {
  main.innerHTML = "";

  // Online toggle
  const toggleInput = el("input", { type: "checkbox" });
  toggleInput.checked = !!drv.online;
  toggleInput.onchange = async () => {
    const val = toggleInput.checked;
    try {
      await updateDoc(doc(db, "drivers", profile.uid), { online: val });
      toast(val ? t("youAreOnline") : t("youAreOffline"), val ? "success" : "info");
      drv.online = val;
      const lbl = document.getElementById("online-label");
      const sub = document.getElementById("online-sub");
      if (lbl) lbl.textContent = val ? t("youAreOnline") : t("youAreOffline");
      if (sub) sub.textContent = val ? "You will receive ride requests." : "You won't receive requests.";
    } catch (e) {
      toggleInput.checked = !val;
      toast("Failed to update status", "error");
    }
  };

  const toggleCard = el("div", { class: "online-toggle-card" },
    el("div", {},
      el("div", { class: "online-label", id: "online-label", text: drv.online ? t("youAreOnline") : t("youAreOffline") }),
      el("div", { class: "online-sub", id: "online-sub", text: drv.online ? "You will receive ride requests." : "You won't receive requests." })
    ),
    el("label", { class: "switch" }, toggleInput, el("span", { class: "slider" }))
  );
  main.appendChild(toggleCard);

  // Tabs
  const tabs = el("div", { class: "tabs" });
  const tabDefs = [
    { id: "requests", label: t("newRequests") },
    { id: "current", label: t("currentRide") },
    { id: "earnings", label: t("earnings") },
    { id: "profile", label: "Profile" }
  ];
  tabDefs.forEach((td) => {
    tabs.appendChild(el("button", {
      class: `tab ${activeTab === td.id ? "active" : ""}`,
      text: td.label,
      onclick: () => { activeTab = td.id; drawShell(main, profile, drv); }
    }));
  });
  main.appendChild(tabs);

  const content = el("div", { id: "driver-content" });
  main.appendChild(content);

  // Cleanup old subscriptions
  if (unsubReq) { unsubReq(); unsubReq = null; }
  if (unsubCur) { unsubCur(); unsubCur = null; }

  refreshFn = () => drawShell(main, profile, drv);

  if (activeTab === "requests") {
    renderRequests(content, profile);
    unsubReq = subscribeRequests(content, profile);
  } else if (activeTab === "current") {
    renderCurrent(content, profile);
    unsubCur = subscribeCurrent(content, profile);
  } else if (activeTab === "earnings") {
    renderEarnings(content, profile);
  } else if (activeTab === "profile") {
    renderProfile(content, profile, drv);
  }
}

async function renderRegistration(main, profile) {
  const { db: dbRef } = await import("../auth.js");
  const { doc, setDoc, serverTimestamp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");

  main.innerHTML = "";
  const card = el("div", { class: "card" });
  card.appendChild(el("div", { class: "card-title", text: "Register as Driver" }));

  const fullName = el("input", { type: "text", value: profile.name || "" });
  const phone = el("input", { type: "tel", value: profile.phone || "" });
  const category = el("select", {});
  category.appendChild(el("option", { value: "bike", text: "Bike" }));
  category.appendChild(el("option", { value: "rickshaw", text: "Rickshaw" }));
  category.appendChild(el("option", { value: "car", text: "Car" }));
  const vehicleNumber = el("input", { type: "text", placeholder: "e.g. AJK-1234" });
  const vehicleDetails = el("input", { type: "text", placeholder: "e.g. Honda CD 70, White" });
  const license = el("input", { type: "text", placeholder: "Driving license number" });

  const submitBtn = el("button", { class: "btn btn-block mt-2", text: "Submit for Approval" });
  submitBtn.onclick = async () => {
    if (!fullName.value.trim() || !phone.value.trim() || !vehicleNumber.value.trim()) {
      return toast("Please fill all required fields", "error");
    }
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";
    try {
      await setDoc(doc(dbRef, "drivers", profile.uid), {
        fullName: fullName.value.trim(),
        phone: phone.value.trim(),
        photoUrl: null,
        vehicleCategory: category.value,
        vehicleNumber: vehicleNumber.value.trim(),
        vehicleDetails: vehicleDetails.value.trim(),
        license: license.value.trim(),
        documents: {},
        approved: false,
        online: false,
        suspended: false,
        rating: 0,
        totalRides: 0,
        earnings: 0,
        commissionOwed: 0,
        createdAt: serverTimestamp()
      });
      toast("Registration submitted! Waiting for admin approval.", "success", 4000);
      const { render: renderDash } = await import("./dashboard.js");
      renderDash(main, profile);
    } catch (e) {
      console.error(e);
      toast(e.message || "Registration failed", "error");
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit for Approval";
    }
  };

  card.appendChild(el("div", { class: "form-group" }, el("label", { text: t("name") }), fullName));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: t("phone") }), phone));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: t("selectCategory") }), category));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: "Vehicle Number" }), vehicleNumber));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: "Vehicle Details" }), vehicleDetails));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: "License Number" }), license));
  card.appendChild(submitBtn);
  main.appendChild(card);
}

export function refreshDriverView() {
  if (refreshFn) refreshFn();
}
