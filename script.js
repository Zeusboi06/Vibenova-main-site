/* Core Navigation, Pricing Tabs, Privacy Modal, Analytics & A/B Positioning */
const safeTrack = (name, params = {}) => {
  if (typeof window.track === "function") {
    window.track(name, params);
  }
};
if (typeof window.vibeNovaTrack !== "function") {
  window.vibeNovaTrack = safeTrack;
}

document.addEventListener("DOMContentLoaded", () => {
  // 0. A/B-ready positioning (?focus=auto switches to niche-first copy)
  const params = new URLSearchParams(window.location.search);
  const abMode = params.get("focus") === "auto" ? "niche" : "generic";
  document.querySelectorAll("[data-ab-generic][data-ab-niche]").forEach((el) => {
    const content = el.getAttribute(abMode === "niche" ? "data-ab-niche" : "data-ab-generic");
    if (content) el.innerHTML = content;
  });

  // 1. Mobile Navigation Toggle with Scroll Lock & Escape
  const navToggle = document.querySelector(".nav-toggle");
  const primaryNav = document.querySelector(".primary-nav");

  function closeMobileNav() {
    if (!primaryNav || !navToggle) return;
    primaryNav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("nav-locked");
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = primaryNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      document.body.classList.toggle("nav-locked", isOpen);
    });

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileNav);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && primaryNav.classList.contains("open")) {
        closeMobileNav();
        navToggle.focus();
      }
    });
  }

  // 2. Pricing Tabs with Sliding Indicator & Full Keyboard Support
  const tabList = document.querySelector(".pricing-tabs");
  const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
  const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));
  const tabIndicator = document.querySelector(".tab-indicator");

  function updateTabIndicator(activeBtn) {
    if (!tabIndicator || !activeBtn) return;
    tabIndicator.style.width = `${activeBtn.offsetWidth}px`;
    tabIndicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
  }

  function activateTab(tabName, shouldFocus = false) {
    let activeBtn = null;
    tabButtons.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
      btn.setAttribute("tabindex", isMatch ? "0" : "-1");
      if (isMatch) activeBtn = btn;
    });

    tabPanels.forEach((panel) => {
      const isMatch = panel.id === `panel-${tabName}`;
      panel.classList.toggle("active", isMatch);
      panel.hidden = !isMatch;
    });

    if (activeBtn) {
      updateTabIndicator(activeBtn);
      if (shouldFocus) activeBtn.focus();
      window.vibeNovaTrack("pricing_tab_view", { tab: tabName });
    }
  }

  window.vibeNovaActivateTab = activateTab;

  if (tabButtons.length) {
    const initialActive = tabButtons.find((b) => b.classList.contains("active")) || tabButtons[0];
    requestAnimationFrame(() => updateTabIndicator(initialActive));
    window.addEventListener("resize", () => {
      const current = tabButtons.find((b) => b.classList.contains("active"));
      if (current) updateTabIndicator(current);
    });
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));

    btn.addEventListener("keydown", (e) => {
      let nextIdx = null;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabButtons.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = tabButtons.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        activateTab(tabButtons[nextIdx].dataset.tab, true);
      }
    });
  });

  document.querySelectorAll("[data-pricing-target]").forEach((link) => {
    link.addEventListener("click", () => {
      const targetTab = link.getAttribute("data-pricing-target");
      if (targetTab) activateTab(targetTab);
    });
  });

  // 3. Privacy Policy Modal with Focus Return
  const privacyTrigger = document.getElementById("privacy-trigger");
  const privacyModal = document.getElementById("privacy-modal");
  const modalClose = privacyModal?.querySelector(".modal-close");
  let lastFocusedTrigger = null;

  function setFloatingWaHidden(hidden) {
    const wa = document.getElementById("floating-whatsapp");
    if (wa) wa.style.visibility = hidden ? "hidden" : "";
    window.dispatchEvent(new CustomEvent("vibenova:modal-change", { detail: { open: hidden } }));
  }

  if (privacyTrigger && privacyModal) {
    privacyTrigger.addEventListener("click", (e) => {
      e.preventDefault();
      lastFocusedTrigger = privacyTrigger;
      setFloatingWaHidden(true);
      privacyModal.showModal();
    });

    modalClose?.addEventListener("click", () => {
      privacyModal.close();
    });

    privacyModal.addEventListener("click", (e) => {
      if (e.target === privacyModal) privacyModal.close();
    });

    privacyModal.addEventListener("close", () => {
      setFloatingWaHidden(false);
      lastFocusedTrigger?.focus();
    });
  }

  // 4. Dynamic Copyright Year
  const yearEl = document.getElementById("copyright-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 5. Automations & Dedicated Contact Forms
  function bindEnquiryForm(form, sourceName, leadSourceLabel) {
    if (!form) return;
    const statusEl = form.querySelector(".automations-form-status");
    const fallbackEl = form.querySelector(".automations-form-fallback");

    function setStatus(msg, isError = false) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.classList.toggle("error", isError);
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = form.querySelector("[name='name']")?.value.trim() || "";
      const email = form.querySelector("[name='email']")?.value.trim() || "";
      const whatsapp = form.querySelector("[name='whatsapp']")?.value.trim() || "";
      const businessName = form.querySelector("[name='businessName']")?.value.trim() || "";
      const enquiry = form.querySelector("[name='enquiry']")?.value.trim() || "";
      const hp = form.querySelector("[name='website_hp']")?.value || "";

      if (!name || (!email && !whatsapp) || !enquiry) {
        setStatus("Please fill in your name, email or WhatsApp, and enquiry details.", true);
        return;
      }

      const submitBtn = form.querySelector("button[type='submit']");
      const originalText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }
      setStatus("");
      if (fallbackEl) fallbackEl.hidden = true;

      const utm = typeof window.vibeNovaGetAttribution === "function" ? window.vibeNovaGetAttribution() : {};

      try {
        const res = await fetch("/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source: sourceName,
            name,
            businessName,
            email,
            whatsapp,
            enquiry,
            website_hp: hp,
            utm,
            referrer: document.referrer || window.location.href,
          }),
        });

        if (!res.ok) throw new Error("Server error");

        safeTrack("generate_lead", {
          lead_source: leadSourceLabel,
          business_type: "Direct Enquiry",
        });
        setStatus("Enquiry received — redirecting…");
        form.reset();
        setTimeout(() => {
          window.location.assign(`/thank-you?source=${encodeURIComponent(leadSourceLabel)}`);
        }, 320);
      } catch {
        setStatus(
          "Could not reach our server right now. Please retry or send this directly on WhatsApp below.",
          true
        );
        if (fallbackEl) {
          const waBtn = fallbackEl.querySelector("a");
          if (waBtn && window.VIBENOVA_CONFIG?.CONTACT) {
            waBtn.href = window.VIBENOVA_CONFIG.CONTACT.whatsappUrl(
              `Hi VibeNova, my name is ${name} (${email || whatsapp}). Enquiry: ${enquiry}`
            );
          }
          fallbackEl.hidden = false;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      }
    });
  }

  bindEnquiryForm(document.getElementById("automations-form"), "automations-form", "enquiry");
  bindEnquiryForm(document.getElementById("contact-form"), "contact", "contact");

  // 6. Goal Selector Highlighting
  document.querySelectorAll("[data-goal-target]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const targetId = chip.getAttribute("data-goal-target");
      document.querySelectorAll(".service-bundle").forEach((b) => b.classList.remove("is-highlighted"));
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        targetEl.classList.add("is-highlighted");
        setTimeout(() => targetEl.classList.remove("is-highlighted"), 1800);
      }
    });
  });

  // 7. Self-Serve Enquiry Checklist (In-Memory Only — Stores Nothing)
  const checklistRoot = document.getElementById("enquiry-checklist-root");
  const checklistScoreVal = document.getElementById("checklist-score-val");
  const checklistScoreNote = document.getElementById("checklist-score-note");
  if (checklistRoot) {
    const CHECKLIST_ITEMS = [
      "Do you send a first reply within 15 minutes during business hours?",
      "Do new enquiries automatically receive a confirmation or qualifying question?",
      "Are missed calls followed up automatically by WhatsApp or SMS?",
      "Do you chase enquiries that went quiet after 48 hours?",
      "Are no-shows for booked calls or visits followed up to reschedule?",
      "Do website, Google, and Instagram enquiries land in one tracked list?",
      "Do you record which channel each enquiry came from?",
      "Do you send a Google review link on WhatsApp after completing a job?",
    ];
    const checkedState = new Array(CHECKLIST_ITEMS.length).fill(false);

    function updateChecklistScore() {
      const score = checkedState.filter(Boolean).length;
      if (checklistScoreVal) checklistScoreVal.textContent = String(score);
      if (checklistScoreNote) {
        if (score <= 2) {
          checklistScoreNote.textContent = "Enquiries are likely slipping through before a conversation even starts. Run the audit to see what to fix first.";
        } else if (score <= 5) {
          checklistScoreNote.textContent = "You have basic habits in place, but manual gaps remain. The Growth Audit will pinpoint your highest-value fix.";
        } else {
          checklistScoreNote.textContent = "Strong enquiry discipline. Use the Growth Audit to check whether your website and search visibility match.";
        }
      }
    }

    checklistRoot.innerHTML = CHECKLIST_ITEMS.map(
      (q, i) => `
      <label class="checklist-row">
        <input type="checkbox" data-check-idx="${i}" />
        <span>${q}</span>
      </label>
    `
    ).join("");

    checklistRoot.addEventListener("change", (e) => {
      const input = e.target;
      if (!input.matches("input[data-check-idx]")) return;
      const idx = Number(input.getAttribute("data-check-idx"));
      checkedState[idx] = input.checked;
      updateChecklistScore();
    });
  }
});
