// ============================================================
// HATTIAN RIDE — Main Application Entry (v2 with auth timeout)
// ============================================================

import { auth, onAuth, getUserProfile, getDriverProfile, logoutUser } from "./auth.js";
import { $, el, show, hide, toast, escapeHtml } from "./utils.js";
import { initOfflineBanner } from "./offline.js";
import { t, applyLang, toggleLang, getLang } from "./i18n.js";

let currentView = null;

// ============================================================
// SERVICE WORKER
// ============================================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

// ============================================================
// BOOT
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  applyLang();
  initOfflineBanner();

  const langBtn = $("#lang-toggle");
  if (langBtn) {
    langBtn.addEventListener("click", () => {
      toggleLang();
      if (currentView) currentView();
    });
  }

  const logoutBtn = $("#logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await logoutUser();
        toast("Logged out", "success");
      } catch (e) {
        toast("Logout failed", "error");
      }
    });
  }

  // ★ Timeout: agar 10 sec mein auth state nahi aaya toh reload
  let authResolved = false;
  const authTimeout = setTimeout(() => {
    if (!authResolved) {
      console.warn("Auth startup timeout — reloading");
      location.reload();
    }
  }, 10000);

  onAuth(async (user) => {
    authResolved = true;
    clearTimeout(authTimeout);

    const main = $("#main-content");
    if (!main) return;

    // Hide loading screen if visible
    const loading = $("#loading-screen");
    if (loading) loading.classList.add("hidden");

    if (!user) {
      hide("#logout-btn");
      hide("#app-footer");
      renderLogin(main);
      return;
    }

    try {
      console.log("Auth user:", user.uid, user.email);

      const profile = await getUserProfile(user.uid);
      console.log("Profile loaded:", profile);

      if (!profile) {
        await logoutUser();
        toast("Profile not found. Please register again.", "error", 5000);
        renderLogin(main);
        return;
      }

      if (profile.blocked) {
        await logoutUser();
        toast("Your account is blocked. Contact support.", "error", 5000);
        renderLogin(main);
        return;
      }

      show("#logout-btn");
      show("#app-footer");

      const role = profile.role;
      console.log("Role:", role);

      if (role === "admin") {
        const mod = await import("./admin/overview.js");
        currentView = () => mod.render(main, profile);
        currentView();
      } else if (role === "driver") {
        const mod = await import("./driver/dashboard.js");
        currentView = () => mod.render(main, profile);
        currentView();
      } else {
        window.__customerProfile = profile;
        const mod = await import("./customer/dashboard.js");
        currentView = () => mod.render(main, profile);
        currentView();
      }
    } catch (err) {
      console.error("Auth handler error:", err);
      toast("Failed to load profile: " + (err.message || ""), "error", 5000);
      renderLogin(main);
    }
  });
});

// ============================================================
// LOGIN / REGISTER SCREEN
// ============================================================
async function renderLogin(main) {
  main.innerHTML = "";

  const { loginUser, registerUser, resetPassword } = await import("./auth.js");

  const mode = { value: "login" };

  const wrapper = el("div", { class: "card" });

  function draw() {
    wrapper.innerHTML = "";

    const title = el("div", {
      class: "card-title",
      text: mode.value === "login" ? t("login") :
            mode.value === "register" ? t("register") :
            t("resetPassword")
    });
    wrapper.appendChild(title);

    if (mode.value === "forgot") {
      const emailInput = el("input", { type: "email", placeholder: t("email") });
      const submitBtn = el("button", { class: "btn btn-block mt-2", text: t("resetPassword") });
      const backBtn = el("button", { class: "btn btn-secondary btn-block mt-1", text: t("back") });

      submitBtn.onclick = async () => {
        const em = emailInput.value.trim();
        if (!em) return toast(t("required"), "error");
        try {
          await resetPassword(em);
          toast(t("resetSent"), "success");
          mode.value = "login";
          draw();
        } catch (e) {
          toast(e.message || t("error"), "error");
        }
      };

      backBtn.onclick = () => { mode.value = "login"; draw(); };

      wrapper.appendChild(el("div", { class: "form-group" }, el("label", { text: t("email") }), emailInput));
      wrapper.appendChild(submitBtn);
      wrapper.appendChild(backBtn);
      return;
    }

    const emailInput = el("input", { type: "email", placeholder: t("email") });
    const passInput = el("input", { type: "password", placeholder: t("password") });

    wrapper.appendChild(el("div", { class: "form-group" }, el("label", { text: t("email") }), emailInput));
    wrapper.appendChild(el("div", { class: "form-group" }, el("label", { text: t("password") }), passInput));

    let nameInput, phoneInput, roleSelect;
    if (mode.value === "register") {
      nameInput = el("input", { type: "text", placeholder: t("name") });
      phoneInput = el("input", { type: "tel", placeholder: t("phone") });
      roleSelect = el("select", {});
      roleSelect.appendChild(el("option", { value: "customer", text: t("iAmCustomer") }));
      roleSelect.appendChild(el("option", { value: "driver", text: t("iAmDriver") }));

      wrapper.appendChild(el("div", { class: "form-group" }, el("label", { text: t("name") }), nameInput));
      wrapper.appendChild(el("div", { class: "form-group" }, el("label", { text: t("phone") }), phoneInput));
      wrapper.appendChild(el("div", { class: "form-group" }, el("label", { text: t("chooseRole") }), roleSelect));
    }

    const submitBtn = el("button", {
      class: "btn btn-block mt-2",
      text: mode.value === "login" ? t("loginBtn") : t("registerBtn")
    });

    submitBtn.onclick = async () => {
      const em = emailInput.value.trim();
      const pw = passInput.value;

      if (!em || !pw) return toast(t("required"), "error");
      if (pw.length < 6) return toast(t("weakPassword"), "error");

      submitBtn.disabled = true;
      submitBtn.textContent = t("loading");

      try {
        if (mode.value === "login") {
          await loginUser(em, pw);
        } else {
          const nm = nameInput.value.trim();
          const ph = phoneInput.value.trim();
          if (!nm || !ph) {
            submitBtn.disabled = false;
            submitBtn.textContent = t("registerBtn");
            return toast(t("required"), "error");
          }
          await registerUser(em, pw, nm, ph, roleSelect.value);
          toast("Account created!", "success");
        }
      } catch (e) {
        console.error("Auth error:", e);
        toast(e.message || t("error"), "error", 5000);
        submitBtn.disabled = false;
        submitBtn.textContent = mode.value === "login" ? t("loginBtn") : t("registerBtn");
      }
    };

    wrapper.appendChild(submitBtn);

    const switchText = mode.value === "login" ? t("noAccount") : t("haveAccount");
    const switchBtn = el("button", {
      class: "btn btn-secondary btn-block mt-1",
      text: switchText + " " + (mode.value === "login" ? t("register") : t("login"))
    });
    switchBtn.onclick = () => {
      mode.value = mode.value === "login" ? "register" : "login";
      draw();
    };
    wrapper.appendChild(switchBtn);

    if (mode.value === "login") {
      const forgotBtn = el("button", {
        class: "btn btn-secondary btn-block mt-1",
        text: t("forgotPassword")
      });
      forgotBtn.onclick = () => { mode.value = "forgot"; draw(); };
      wrapper.appendChild(forgotBtn);
    }
  }

  draw();
  main.appendChild(wrapper);
}
