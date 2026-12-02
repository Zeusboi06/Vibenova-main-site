/* Shared Header, Footer, & Mobile Sticky CTA Bar */
(function () {
  const CONTACT = window.VIBENOVA_CONFIG?.CONTACT;
  const path = window.location.pathname.replace(/\/+$/, "") || "/";

  function navCurrentAttr(href) {
    const cleanHref = href.replace(/\/+$/, "") || "/";
    if (path === cleanHref || path === `${cleanHref}.html`) return ' aria-current="page"';
    return "";
  }

  function renderHeader(target) {
    if (!target) return;
    target.innerHTML = `
      <div class="container nav-inner">
        <a href="/" class="wordmark" aria-label="VibeNova Home">
          <span class="wordmark-vibe">VIBE</span><span class="wordmark-nova">NOVA</span>
        </a>

        <button class="nav-toggle" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="primary-nav">
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav class="primary-nav" id="primary-nav" aria-label="Primary Navigation">
          <a href="/#services" class="nav-link">Services</a>
          <a href="/work" class="nav-link"${navCurrentAttr("/work")}>Work</a>
          <a href="/#pricing" class="nav-link">Pricing</a>
          <a href="/resources" class="nav-link"${navCurrentAttr("/resources")}>Resources</a>
          <a href="/about" class="nav-link"${navCurrentAttr("/about")}>About</a>
          <a href="/contact" class="nav-link"${navCurrentAttr("/contact")}>Contact</a>
          <a href="/audit" class="btn btn-gold btn-sm nav-cta"${navCurrentAttr("/audit")} data-track="nav_cta">Free Growth Audit</a>
        </nav>
      </div>
      <div class="scroll-progress" aria-hidden="true"></div>
    `;
  }

  function renderFooter(target) {
    if (!target) return;
    const waUrl = CONTACT ? CONTACT.whatsappUrl() : "https://wa.me/916363609485";
    const emailUrl = CONTACT ? CONTACT.mailtoUrl() : "mailto:growth@vibenova.in";
    const igUrl = CONTACT ? CONTACT.instagram : "https://www.instagram.com/vibenova.media";
    const waDisplay = CONTACT ? CONTACT.whatsappDisplay : "+91 63636 09485";
    const emailDisplay = CONTACT ? CONTACT.email : "growth@vibenova.in";
    const igHandle = CONTACT ? CONTACT.instagramHandle : "@vibenova.media";
    const year = new Date().getFullYear();

    target.innerHTML = `
      <div class="container footer-inner">
        <div class="footer-brand">
          <a href="/" class="wordmark" aria-label="VibeNova Home">
            <span class="wordmark-vibe">VIBE</span><span class="wordmark-nova">NOVA</span>
          </a>
          <p>Digital systems for businesses that want to be found.</p>
          <div class="footer-socials" aria-label="VibeNova Contact &amp; Social Links">
            <a href="${waUrl}"
               target="_blank"
               rel="noopener noreferrer"
               class="footer-contact-item"
               aria-label="Chat with VibeNova on WhatsApp"
               data-contact-link="whatsapp"
               data-location="footer"
               data-track="whatsapp_click">
              <span class="social-icon-btn" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.03 2C6.5 2 2 6.5 2 12.03c0 1.77.46 3.5 1.34 5.02L2 22l5.08-1.33a9.96 9.96 0 0 0 4.95 1.31h.01c5.52 0 10.02-4.5 10.02-10.03C22.06 6.5 17.56 2 12.03 2Zm5.83 14.23c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.02-1.31-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.3 1.7 2.11 1.17 1.04 2.16 1.36 2.46 1.51.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z"/>
                </svg>
              </span>
              <span>${waDisplay}</span>
            </a>
            <a href="${emailUrl}"
               class="footer-contact-item"
               aria-label="Email VibeNova at ${emailDisplay}"
               data-contact-link="email"
               data-location="footer"
               data-track="email_click">
              <span class="social-icon-btn" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                </svg>
              </span>
              <span>${emailDisplay}</span>
            </a>
            <a href="${igUrl}"
               target="_blank"
               rel="noopener noreferrer"
               class="footer-contact-item"
               aria-label="Follow VibeNova on Instagram"
               data-contact-link="instagram"
               data-location="footer"
               data-track="instagram_click">
              <span class="social-icon-btn" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                </svg>
              </span>
              <span>${igHandle}</span>
            </a>
          </div>
        </div>

        <div class="footer-right">
          <nav class="footer-links" aria-label="Footer Navigation">
            <a href="/#services">Services</a>
            <a href="/work">Work</a>
            <a href="/#pricing">Pricing</a>
            <a href="/resources">Resources</a>
            <a href="/about">About</a>
            <a href="/contact">Contact</a>
            <a href="/audit">Free Growth Audit</a>
            <a href="/privacy">Privacy Policy</a>
          </nav>
          <a href="/audit" class="btn btn-gold btn-sm footer-cta" data-track="footer_cta">Start my free audit</a>
        </div>
      </div>

      <div class="container footer-bottom">
        <p>&copy; <span id="copyright-year">${year}</span> VibeNova. All rights reserved.</p>
      </div>

      <div class="footer-giant-wrap" aria-hidden="true">
        <svg id="footer-wordmark-svg" class="footer-giant-svg" viewBox="0 0 1000 180" preserveAspectRatio="xMidYMax meet">
          <defs>
            <linearGradient id="footerGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#E5C158" />
              <stop offset="65%" stop-color="#C89D3C" />
              <stop offset="100%" stop-color="#9A7220" stop-opacity="0.35" />
            </linearGradient>
            <linearGradient id="footerLightGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#F6F4EF" />
              <stop offset="70%" stop-color="#B8B2A6" />
              <stop offset="100%" stop-color="#080808" stop-opacity="0.25" />
            </linearGradient>
          </defs>
          <text id="footer-wordmark-text" x="0" y="145" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="160" letter-spacing="-6">
            <tspan class="fw-letter fw-vibe" fill="url(#footerLightGrad)">V</tspan><tspan class="fw-letter fw-vibe" fill="url(#footerLightGrad)">I</tspan><tspan class="fw-letter fw-vibe" fill="url(#footerLightGrad)">B</tspan><tspan class="fw-letter fw-vibe" fill="url(#footerLightGrad)">E</tspan><tspan class="fw-letter fw-nova" fill="url(#footerGoldGrad)">N</tspan><tspan class="fw-letter fw-nova" fill="url(#footerGoldGrad)">O</tspan><tspan class="fw-letter fw-nova" fill="url(#footerGoldGrad)">V</tspan><tspan class="fw-letter fw-nova" fill="url(#footerGoldGrad)">A</tspan>
          </text>
        </svg>
      </div>
    `;
  }

  function mountMobileStickyCta() {
    if (path.includes("thank-you") || path.startsWith("/audit/results")) return;
    if (document.querySelector(".mobile-sticky-cta")) return;

    const waUrl = CONTACT ? CONTACT.whatsappUrl() : "https://wa.me/916363609485";
    const auditTarget = path === "/audit" ? "#audit-wizard-root" : "/audit";

    const bar = document.createElement("div");
    bar.className = "mobile-sticky-cta";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Quick actions");
    bar.innerHTML = `
      <a href="${waUrl}"
         target="_blank"
         rel="noopener noreferrer"
         class="btn btn-outline-light mobile-sticky-btn"
         aria-label="Chat with VibeNova on WhatsApp"
         data-contact-link="whatsapp"
         data-location="mobile_sticky"
         data-track="whatsapp_click">
        WhatsApp
      </a>
      <a href="${auditTarget}"
         class="btn btn-gold mobile-sticky-btn"
         data-location="mobile_sticky"
         data-track="mobile_sticky_audit">
        Start free audit &rarr;
      </a>
    `;

    document.body.appendChild(bar);
    document.body.classList.add("has-mobile-sticky");

    let inputFocused = false;
    let footerVisible = false;
    let modalOpen = false;
    let keyboardOpen = false;
    const baseHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;

    function syncVisibility() {
      const anyModalOpen = modalOpen || Boolean(document.querySelector("dialog[open]"));
      const shouldHide = inputFocused || footerVisible || anyModalOpen || keyboardOpen;
      bar.classList.toggle("is-hidden", shouldHide);
      bar.setAttribute("aria-hidden", String(shouldHide));
    }

    document.addEventListener("focusin", (e) => {
      if (e.target.matches("input, textarea, select")) {
        inputFocused = true;
        syncVisibility();
      }
    });

    document.addEventListener("focusout", () => {
      setTimeout(() => {
        const active = document.activeElement;
        inputFocused = Boolean(active && active.matches("input, textarea, select"));
        syncVisibility();
      }, 80);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => {
        keyboardOpen = baseHeight - window.visualViewport.height > 140;
        syncVisibility();
      });
    }

    window.addEventListener("vibenova:modal-change", (e) => {
      modalOpen = Boolean(e.detail?.open);
      syncVisibility();
    });

    const footerEl = document.querySelector("footer");
    if (footerEl && "IntersectionObserver" in window) {
      const fObs = new IntersectionObserver(
        (entries) => {
          footerVisible = entries[0].isIntersecting;
          syncVisibility();
        },
        { threshold: 0.04 }
      );
      fObs.observe(footerEl);
    }

    syncVisibility();
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderHeader(document.querySelector("[data-shared-header]"));
    renderFooter(document.querySelector("[data-shared-footer]"));
    mountMobileStickyCta();
  });
})();
