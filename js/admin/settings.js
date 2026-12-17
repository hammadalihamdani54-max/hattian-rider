// ============================================================
// HATTIAN RIDE — Admin: Settings (Support + Places + Announcements)
// ============================================================

import { db } from "../auth.js";
import {
  doc, getDoc, setDoc,
  collection, getDocs, addDoc, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { el, toast, confirmDialog } from "../utils.js";
import { t } from "../i18n.js";

export async function render(container, profile) {
  container.innerHTML = "";
  container.appendChild(el("div", { class: "text-center text-muted", text: t("loading") }));

  try {
    // Support settings
    const supSnap = await getDoc(doc(db, "support_settings", "main"));
    const sup = supSnap.exists() ? supSnap.data() : { phone: "", whatsapp: "", email: "" };

    container.innerHTML = "";

    // ========== SUPPORT CARD ==========
    const supCard = el("div", { class: "card" });
    supCard.appendChild(el("div", { class: "card-title", text: "Support Contact" }));

    const phoneInput = el("input", { type: "tel", value: sup.phone || "", placeholder: "+92..." });
    const waInput = el("input", { type: "tel", value: sup.whatsapp || "", placeholder: "92300..." });
    const emailInput = el("input", { type: "email", value: sup.email || "", placeholder: "support@..." });

    const saveSup = el("button", { class: "btn btn-block mt-1", text: t("save") });
    saveSup.onclick = async () => {
      saveSup.disabled = true;
      try {
        await setDoc(doc(db, "support_settings", "main"), {
          phone: phoneInput.value.trim(),
          whatsapp: waInput.value.trim(),
          email: emailInput.value.trim()
        }, { merge: true });
        toast("Support contact updated", "success");
      } catch (e) {
        toast(e.message || "Save failed", "error");
      } finally {
        saveSup.disabled = false;
      }
    };

    supCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "Support Phone" }), phoneInput));
    supCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "WhatsApp Number (e.g. 923001234567)" }), waInput));
    supCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "Support Email" }), emailInput));
    supCard.appendChild(saveSup);
    container.appendChild(supCard);

    // ========== PLACES CARD ==========
    const placesCard = el("div", { class: "card" });
    placesCard.appendChild(el("div", { class: "card-title", text: "Local Places (Pickup/Destination suggestions)" }));

    const placesBox = el("div", { id: "places-list" });
    placesCard.appendChild(placesBox);

    const newPlaceInput = el("input", { type: "text", placeholder: "e.g. Hattian Bala Chowk" });
    const addPlaceBtn = el("button", { class: "btn btn-block mt-1", text: "+ Add Place" });

    addPlaceBtn.onclick = async () => {
      const name = newPlaceInput.value.trim();
      if (!name) return toast("Enter place name", "error");
      addPlaceBtn.disabled = true;
      try {
        await addDoc(collection(db, "places"), {
          name_en: name,
          name_ur: name,
          active: true,
          createdAt: serverTimestamp()
        });
        newPlaceInput.value = "";
        toast("Place added", "success");
        await loadPlaces();
      } catch (e) {
        toast(e.message || "Failed", "error");
      } finally {
        addPlaceBtn.disabled = false;
      }
    };

    placesCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "Add New Place" }), newPlaceInput));
    placesCard.appendChild(addPlaceBtn);
    container.appendChild(placesCard);

    async function loadPlaces() {
      placesBox.innerHTML = "";
      const pSnap = await getDocs(collection(db, "places"));
      if (pSnap.empty) {
        placesBox.appendChild(el("p", { class: "text-muted", text: "No places added yet." }));
        return;
      }
      pSnap.forEach((d) => {
        const p = d.data();
        const row = el("div", { class: "list-item" },
          el("div", { class: "list-item-header" },
            el("span", { class: "list-item-title", text: p.name_en || p.name }),
            el("button", {
              class: "btn btn-small btn-danger",
              text: "Delete",
              onclick: () => {
                confirmDialog(`Delete "${p.name_en}"?`, async () => {
                  await deleteDoc(doc(db, "places", d.id));
                  toast("Place deleted", "success");
                  loadPlaces();
                });
              }
            })
          )
        );
        placesBox.appendChild(row);
      });
    }
    await loadPlaces();

    // ========== ANNOUNCEMENTS CARD ==========
    const annCard = el("div", { class: "card" });
    annCard.appendChild(el("div", { class: "card-title", text: "Announcements" }));

    const annBox = el("div", { id: "announcements-list" });
    annCard.appendChild(annBox);

    const newAnnInput = el("textarea", { placeholder: "Type an announcement for all users..." });
    const addAnnBtn = el("button", { class: "btn btn-block mt-1", text: "+ Post Announcement" });

    addAnnBtn.onclick = async () => {
      const msg = newAnnInput.value.trim();
      if (!msg) return toast("Enter message", "error");
      addAnnBtn.disabled = true;
      try {
        await addDoc(collection(db, "announcements"), {
          message_en: msg,
          message_ur: msg,
          active: true,
          createdBy: profile.uid,
          createdAt: serverTimestamp()
        });
        newAnnInput.value = "";
        toast("Announcement posted", "success");
        await loadAnnouncements();
      } catch (e) {
        toast(e.message || "Failed", "error");
      } finally {
        addAnnBtn.disabled = false;
      }
    };

    annCard.appendChild(el("div", { class: "form-group" }, el("label", { text: "New Announcement" }), newAnnInput));
    annCard.appendChild(addAnnBtn);
    container.appendChild(annCard);

    async function loadAnnouncements() {
      annBox.innerHTML = "";
      const aSnap = await getDocs(collection(db, "announcements"));
      if (aSnap.empty) {
        annBox.appendChild(el("p", { class: "text-muted", text: "No announcements yet." }));
        return;
      }
      aSnap.forEach((d) => {
        const a = d.data();
        annBox.appendChild(el("div", { class: "list-item" },
          el("div", { class: "list-item-header" },
            el("span", { class: "list-item-title", text: (a.message_en || "").slice(0, 60) }),
            el("button", {
              class: "btn btn-small btn-danger",
              text: "Delete",
              onclick: () => {
                confirmDialog("Delete this announcement?", async () => {
                  await deleteDoc(doc(db, "announcements", d.id));
                  toast("Deleted", "success");
                  loadAnnouncements();
                });
              }
            })
          )
        ));
      });
    }
    await loadAnnouncements();

  } catch (err) {
    console.error(err);
    container.innerHTML = "";
    container.appendChild(el("p", { class: "text-muted", text: "Could not load settings." }));
  }
}
