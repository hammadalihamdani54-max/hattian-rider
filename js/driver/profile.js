// ============================================================
// HATTIAN RIDE — Driver Profile & Vehicle Info
// ============================================================

import { db, getDriverProfile } from "../auth.js";
import {
  doc, updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, toast } from "../utils.js";
import { t } from "../i18n.js";

export async function renderProfile(container, profile, drv) {
  container.innerHTML = "";

  if (!drv) {
    const { getDriverProfile: gdp } = await import("../auth.js");
    drv = await gdp(profile.uid);
  }
  if (!drv) {
    container.appendChild(el("p", { class: "text-muted", text: "Driver profile not found." }));
    return;
  }

  const card = el("div", { class: "card" });
  card.appendChild(el("div", { class: "card-title", text: "Driver Profile" }));

  const fullName = el("input", { type: "text", value: drv.fullName || "" });
  const phone = el("input", { type: "tel", value: drv.phone || "" });
  const category = el("select", {});
  ["bike", "rickshaw", "car"].forEach((c) => {
    const opt = el("option", { value: c, text: c.charAt(0).toUpperCase() + c.slice(1) });
    if (drv.vehicleCategory === c) opt.selected = true;
    category.appendChild(opt);
  });
  const vehicleNumber = el("input", { type: "text", value: drv.vehicleNumber || "" });
  const vehicleDetails = el("input", { type: "text", value: drv.vehicleDetails || "" });
  const license = el("input", { type: "text", value: drv.license || "" });

  const saveBtn = el("button", { class: "btn btn-block mt-2", text: t("save") });
  saveBtn.onclick = async () => {
    if (!fullName.value.trim() || !phone.value.trim()) {
      return toast(t("required"), "error");
    }
    saveBtn.disabled = true;
    saveBtn.textContent = t("loading");
    try {
      await updateDoc(doc(db, "drivers", profile.uid), {
        fullName: fullName.value.trim(),
        phone: phone.value.trim(),
        vehicleCategory: category.value,
        vehicleNumber: vehicleNumber.value.trim(),
        vehicleDetails: vehicleDetails.value.trim(),
        license: license.value.trim(),
        updatedAt: new Date()
      });
      toast("Profile updated", "success");
    } catch (e) {
      console.error(e);
      toast(e.message || "Update failed", "error");
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = t("save");
    }
  };

  card.appendChild(el("div", { class: "form-group" }, el("label", { text: t("name") }), fullName));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: t("phone") }), phone));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: t("selectCategory") }), category));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: "Vehicle Number" }), vehicleNumber));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: "Vehicle Details" }), vehicleDetails));
  card.appendChild(el("div", { class: "form-group" }, el("label", { text: "License Number" }), license));
  card.appendChild(saveBtn);

  container.appendChild(card);

  // Info card
  const infoCard = el("div", { class: "card" },
    el("div", { class: "card-title", text: "Account Info" }),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: "Status" }),
      el("span", { class: "value", text: drv.approved ? "Approved ✅" : "Pending ⏳" })
    ),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: t("totalRides") }),
      el("span", { class: "value", text: String(drv.totalRides || 0) })
    ),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: "Rating" }),
      el("span", { class: "value", text: (drv.rating || 0).toFixed(1) + " ⭐" })
    )
  );
  container.appendChild(infoCard);
}
