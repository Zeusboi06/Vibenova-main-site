/* Scroll-triggered reveal animations using IntersectionObserver (vanilla JS, progressive enhancement) */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || !("IntersectionObserver" in window)) {
    return;
  }

  document.documentElement.classList.add("js-reveal");

  const TARGET_SELECTOR = [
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

  const STAGGER_CONTAINERS =
    ".grid-3, .grid-4, .service-bundles-grid, .cs-change-grid, .cs-visual-strip, .checklist-questions, .contact-channels, .related-services-grid";

  const EXCLUDED_ANCESTORS =
    "header, .site-header, .cs-nav, dialog, .floating-wa, .mobile-sticky-cta, .tab-panel[hidden], #audit-wizard-root, #instant-audit-root";

  function initScrollReveal() {
    const candidates = Array.from(document.querySelectorAll(TARGET_SELECTOR)).filter((el) => {
      if (el.classList.contains("reveal") || el.classList.contains("sr-reveal")) return false;
      if (el.closest(EXCLUDED_ANCESTORS)) return false;
      if (el.matches("button, input, select, textarea")) return false;
      return true;
    });

    if (!candidates.length) return;

    const standardObs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("sr-in-view");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
    );

    const tallObs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("sr-in-view");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.01 }
    );

    candidates.forEach((el) => {
      const container = el.closest(STAGGER_CONTAINERS);
      if (container) {
        const siblings = Array.from(container.children).filter((child) =>
          candidates.includes(child)
        );
        const idx = siblings.indexOf(el);
        if (idx > 0) {
          el.style.transitionDelay = `${Math.min(idx * 90, 540)}ms`;
        }
      }

      el.classList.add("sr-reveal");

      if (el.getBoundingClientRect().height > window.innerHeight * 0.85) {
        tallObs.observe(el);
      } else {
        standardObs.observe(el);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScrollReveal);
  } else {
    initScrollReveal();
  }
})();
