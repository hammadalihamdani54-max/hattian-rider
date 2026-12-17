// ============================================================
// HATTIAN RIDE — Customer Booking Status (Live)
// ============================================================

import { db, functions } from "../auth.js";
import {
  doc, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { el, toast, formatPKR, formatDate, confirmDialog } from "../utils.js";
import { t } from "../i18n.js";

export function render(container, profile, booking) {
  container.innerHTML = "";

  const statusConfig = {
    searching: { icon: "🔍", title: t("searching"), desc: "Please wait while we find a driver for you." },
    accepted: { icon: "✅", title: t("accepted"), desc: "Your driver is on the way." },
    arriving: { icon: "🚗", title: t("arriving"), desc: "Driver is nearby." },
    started: { icon: "🛣️", title: t("started"), desc: "Enjoy your trip!" },
    completed: { icon: "🏁", title: t("completed"), desc: "Trip finished." },
    cancelled: { icon: "❌", title: t("cancelled"), desc: booking.cancelReason || "Ride was cancelled." }
  };

  const cfg = statusConfig[booking.status] || statusConfig.searching;

  const statusCard = el("div", { class: "card booking-status-card" },
    el("span", { class: "booking-status-icon", text: cfg.icon }),
    el("div", { class: "booking-status-title", text: cfg.title }),
    el("div", { class: "booking-status-desc", text: cfg.desc }),
    el("span", { class: `status-badge status-${booking.status}`, text: booking.status.toUpperCase() })
  );
  container.appendChild(statusCard);

  // Booking details
  const detailsCard = el("div", { class: "card" },
    el("div", { class: "card-title", text: "Booking Details" }),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: t("pickup") }),
      el("span", { class: "value", text: booking.pickup })
    ),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: t("destination") }),
      el("span", { class: "value", text: booking.destination })
    ),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: t("vehicle") }),
      el("span", { class: "value", text: booking.categoryLabel || booking.category })
    ),
    el("div", { class: "card-row" },
      el("span", { class: "label", text: t("estimatedFare") }),
      el("span", { class: "value", text: formatPKR(booking.finalFare || booking.estimatedFare) })
    ),
    booking.instructions ? el("div", { class: "card-row" },
      el("span", { class: "label", text: "Instructions" }),
      el("span", { class: "value", text: booking.instructions })
    ) : null
  );
  container.appendChild(detailsCard);

  // Driver info (if assigned)
  if (booking.driverId) {
    const driverCard = el("div", { class: "card" },
      el("div", { class: "card-title", text: t("driverDetails") }),
      el("div", { class: "driver-info-card" },
        el("div", { class: "driver-avatar" },
          booking.driverPhotoUrl
            ? el("img", { src: booking.driverPhotoUrl, alt: "Driver" })
            : (booking.driverName || "D").charAt(0).toUpperCase()
        ),
        el("div", {},
          el("div", { class: "driver-info-name", text: booking.driverName || "Driver" }),
          el("div", { class: "driver-info-meta", text: booking.driverVehicleNumber || "" }),
          el("div", { class: "driver-info-meta", text: booking.driverVehicleDetails || "" })
        )
      )
    );

    if (booking.driverPhone) {
      const callBtn = el("a", {
        class: "btn btn-secondary btn-block mt-1",
        href: `tel:${booking.driverPhone}`,
        text: `📞 ${t("callDriver")}`
      });
      driverCard.appendChild(callBtn);
    }
    container.appendChild(driverCard);
  }

  // Cancel button (if allowed)
  if (["searching", "accepted", "arriving"].includes(booking.status)) {
    const cancelBtn = el("button", {
      class: "btn btn-danger btn-block mt-2",
      text: t("cancelRide")
    });
    cancelBtn.onclick = () => {
      confirmDialog("Cancel this ride? Cancellation charges may apply.", async () => {
        cancelBtn.disabled = true;
        cancelBtn.textContent = t("loading");
        try {
          const cancelBooking = httpsCallable(functions, "cancelBooking");
          await cancelBooking({ bookingId: booking.id, reason: "Customer cancelled" });
          toast("Booking cancelled", "success");
        } catch (err) {
          toast(err.message || "Cancel failed", "error");
          cancelBtn.disabled = false;
          cancelBtn.textContent = t("cancelRide");
        }
      });
    };
    container.appendChild(cancelBtn);
  }

  // Support
  const supportCard = el("div", { class: "card text-center" },
    el("div", { class: "card-title", text: "Need Help?" }),
    el("a", {
      class: "btn btn-secondary btn-block",
      href: "tel:+920000000000",
      text: "📞 Call Support"
    }),
    el("a", {
      class: "btn btn-secondary btn-block mt-1",
      href: "https://wa.me/920000000000",
      target: "_blank",
      text: "💬 WhatsApp Support"
    })
  );
  container.appendChild(supportCard);
}
