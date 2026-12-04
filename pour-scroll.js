/* Liquid "Pour" Scroll Effect — IntersectionObserver + rAF viscous section waves */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || !("IntersectionObserver" in window)) {
    return;
  }

  document.documentElement.classList.add("js-pour");

  const SECTION_BG_MAP = {
    "section-black": "#080808",
    "section-dark": "#101010",
    "section-cream": "#f5f0e6",
    "section-gold": "#c89d3c",
  };

  function getSectionFill(el) {
    for (const [cls, hex] of Object.entries(SECTION_BG_MAP)) {
      if (el.classList.contains(cls)) return hex;
    }
    return window.getComputedStyle(el).backgroundColor || "#080808";
  }

  function mountSectionWaves() {
    const sections = Array.from(document.querySelectorAll("main > section, footer.site-footer"));
    const activeWaves = new Set();

    sections.forEach((sec, idx) => {
      if (idx === 0) return; // Skip hero top edge
      if (sec.querySelector(":scope > .pour-edge")) return;

      sec.classList.add("pour-section");
      const fill = getSectionFill(sec);
      const edge = document.createElement("div");
      edge.className = "pour-edge";
      edge.setAttribute("aria-hidden", "true");
      edge.innerHTML = `
        <svg class="pour-wave-svg" viewBox="0 0 1440 48" preserveAspectRatio="none">
          <path fill="${fill}" d="M0,28 C240,6 480,46 720,24 C960,2 1200,40 1440,18 L1440,48 L0,48 Z"></path>
        </svg>
      `;
      sec.prepend(edge);
    });

    const waveEls = Array.from(document.querySelectorAll(".pour-edge"));
    if (!waveEls.length) return;

    const waveObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) activeWaves.add(entry.target);
          else activeWaves.delete(entry.target);
        });
      },
      { rootMargin: "120px 0px 120px 0px" }
    );
    waveEls.forEach((w) => waveObs.observe(w));

    let rafId = null;
    function updateWaves() {
      rafId = null;
      const vh = window.innerHeight || 800;
      activeWaves.forEach((edge) => {
        const svg = edge.querySelector(".pour-wave-svg");
        if (!svg) return;
        const rect = edge.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (vh - rect.top) / vh));
        const shiftX = (progress - 0.5) * 2.4;
        const scaleY = 0.85 + Math.sin(progress * Math.PI) * 0.25;
        svg.style.transform = `translate3d(${shiftX.toFixed(2)}%, 0, 0) scaleY(${scaleY.toFixed(3)})`;
      });
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!rafId && activeWaves.size) {
          rafId = requestAnimationFrame(updateWaves);
        }
      },
      { passive: true }
    );
  }

  function initPourReveals() {
    const TARGETS = [
      ".section-header",
      ".subpage-hero-inner",
      ".pricing-overview-strip",
      ".service-bundle",
      ".card",
      ".process-step",
      ".cs-change-card",
      ".cs-visual-card",
      ".checklist-row",
      ".contact-channel-card",
      ".prose-block",
      ".checklist-box",
      ".article-cta-box",
      ".footer-brand",
      ".footer-right",
      ".cs-footer-inner",
    ].join(", ");

    const STAGGER_PARENTS =
      ".grid-3, .grid-4, .service-bundles-grid, .cs-change-grid, .cs-visual-strip, .checklist-questions, .contact-channels, .related-services-grid";

    const EXCLUDE =
      "header, .site-header, .cs-nav, dialog, .floating-wa, .mobile-sticky-cta, .tab-panel[hidden], #audit-wizard-root";

    const items = Array.from(document.querySelectorAll(TARGETS)).filter((el) => {
      if (el.closest(EXCLUDE)) return false;
      if (el.matches("button, input, select, textarea")) return false;
      return true;
    });

    const stdObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("pour-in");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -20px 0px" }
    );

    const tallObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("pour-in");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.01 }
    );

    items.forEach((el) => {
      const parent = el.closest(STAGGER_PARENTS);
      if (parent) {
        const siblings = Array.from(parent.children).filter((c) => items.includes(c));
        const idx = siblings.indexOf(el);
        if (idx > 0) el.style.transitionDelay = `${Math.min(idx * 100, 600)}ms`;
      }
      el.classList.add("pour-item");
      if (el.getBoundingClientRect().height > window.innerHeight * 0.85) {
        tallObs.observe(el);
      } else {
        stdObs.observe(el);
      }
    });

    // Gentle image scale-in inside overflow-hidden frames
    const imgs = Array.from(document.querySelectorAll(".cs-visual-img"));
    imgs.forEach((img) => {
      img.classList.add("pour-img");
      stdObs.observe(img);
    });
  }

  const boot = () => {
    mountSectionWaves();
    initPourReveals();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
