/* Central Site Config, CONTACT Single Source of Truth, GA4 Helper & Attribution */
(function () {
  const CONTACT = {
    name: "VibeNova",
    domain: "https://www.vibenova.in",
    whatsappDisplay: "+91 63636 09485",
    whatsappDigits: "916363609485",
    whatsappDefaultMessage: "Hi VibeNova, I would like to discuss digital growth for my business.",
    email: "growth@vibenova.in",
    emailDefaultSubject: "Growth Enquiry — VibeNova",
    instagram: "https://www.instagram.com/vibenova.media",
    instagramHandle: "@vibenova.media",
    city: "Bengaluru, India",
    replyPromise: "Within 1 business hour (Mon–Sat, 10 AM–7 PM IST)",
    whatsappUrl(message) {
      const text = encodeURIComponent(message || this.whatsappDefaultMessage);
      return `https://wa.me/${this.whatsappDigits}?text=${text}`;
    },
    mailtoUrl(subject, body) {
      const sub = encodeURIComponent(subject || this.emailDefaultSubject);
      const q = body ? `?subject=${sub}&body=${encodeURIComponent(body)}` : `?subject=${sub}`;
      return `mailto:${this.email}${q}`;
    },
  };

  // Founder Google Tag / GTM container & optional direct GA4 Measurement ID / Clarity Project ID.
  const ANALYTICS = {
    GTM_ID: "GTM-5XXCGCBS",
    MEASUREMENT_ID: "",
    CLARITY_ID: "",
    debugParam: "debug_mode",
  };

  const urlParams = new URLSearchParams(window.location.search);
  const isDebug =
    urlParams.get(ANALYTICS.debugParam) === "1" ||
    urlParams.get(ANALYTICS.debugParam) === "true" ||
    window.location.hash.includes("debug_mode=1");

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  if (!window.gtag) window.gtag = gtag;

  const hasValidGtmId = /^GTM-[A-Z0-9]+$/i.test(ANALYTICS.GTM_ID);
  const hasValidGaId = /^G-[A-Z0-9]+$/i.test(ANALYTICS.MEASUREMENT_ID);
  if (hasValidGaId) {
    const gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ANALYTICS.MEASUREMENT_ID)}`;
    document.head.appendChild(gaScript);

    window.gtag("js", new Date());
    window.gtag("config", ANALYTICS.MEASUREMENT_ID, isDebug ? { debug_mode: true } : {});
  }

  // Strip any PII fields so personal data never reaches GA4.
  const PII_KEYS = new Set([
    "name",
    "email",
    "phone",
    "whatsapp",
    "businessname",
    "enquiry",
    "message",
    "link",
    "answers",
    "website_hp",
  ]);

  function sanitizeParams(params) {
    const clean = {};
    if (!params || typeof params !== "object") return clean;
    Object.entries(params).forEach(([k, v]) => {
      if (PII_KEYS.has(String(k).toLowerCase())) return;
      if (v === undefined || v === null || v === "") return;
      clean[k] = typeof v === "object" ? String(v) : v;
    });
    return clean;
  }

  window.track = function (eventName, params = {}) {
    const safeParams = sanitizeParams(params);
    const taggedParams = isDebug ? { ...safeParams, debug_mode: true } : safeParams;
    if ((hasValidGtmId || hasValidGaId) && typeof window.gtag === "function") {
      window.gtag("event", eventName, taggedParams);
    }
    const detail = { event: eventName, ...taggedParams, timestamp: Date.now() };
    window.dataLayer.push(detail);
    if (isDebug) {
      console.info("[VibeNova track]", eventName, taggedParams);
    }
    window.dispatchEvent(new CustomEvent("vibenova:analytics", { detail }));
  };

  // Backward-compatible alias used across earlier scripts
  window.vibeNovaTrack = window.track;

  // First-touch UTM & referrer capture
  const ATTR_KEY = "vibenova_attribution_v1";
  function initAttribution() {
    try {
      const existing = JSON.parse(sessionStorage.getItem(ATTR_KEY) || "null");
      if (existing && existing.captured) return existing;
      const attr = {
        utm_source: urlParams.get("utm_source") || "",
        utm_medium: urlParams.get("utm_medium") || "",
        utm_campaign: urlParams.get("utm_campaign") || "",
        utm_content: urlParams.get("utm_content") || "",
        referrer: document.referrer || "",
        landing_page: window.location.pathname,
        captured: new Date().toISOString(),
      };
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr));
      return attr;
    } catch {
      return {
        utm_source: urlParams.get("utm_source") || "",
        utm_medium: urlParams.get("utm_medium") || "",
        utm_campaign: urlParams.get("utm_campaign") || "",
        utm_content: urlParams.get("utm_content") || "",
        referrer: document.referrer || "",
        landing_page: window.location.pathname,
      };
    }
  }

  const attribution = initAttribution();
  window.vibeNovaGetAttribution = function () {
    return { ...attribution };
  };

  window.VIBENOVA_CONFIG = {
    CONTACT,
    ANALYTICS,
    isDebug,
  };

  // Hydrate CONTACT-driven links & bind universal analytics events
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-contact-link]").forEach((el) => {
      const kind = el.getAttribute("data-contact-link");
      const msg = el.getAttribute("data-wa-message");
      const sub = el.getAttribute("data-email-subject");
      if (kind === "whatsapp") {
        el.setAttribute("href", CONTACT.whatsappUrl(msg));
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      } else if (kind === "email") {
        el.setAttribute("href", CONTACT.mailtoUrl(sub));
      } else if (kind === "instagram") {
        el.setAttribute("href", CONTACT.instagram);
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      }
    });

    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      const loc = link.getAttribute("data-location") || (link.closest("footer") ? "footer" : "page");
      const explicitTrack = link.getAttribute("data-track");

      if (href.includes("wa.me/") || explicitTrack === "whatsapp_click") {
        window.track("whatsapp_click", { location: loc });
        return;
      }
      if (href.startsWith("mailto:") || explicitTrack === "email_click") {
        window.track("email_click", { location: loc });
        return;
      }
      if (href.includes("instagram.com/") || explicitTrack === "instagram_click") {
        window.track("instagram_click", { location: loc });
        return;
      }
      if (/^https?:\/\//i.test(href)) {
        try {
          const parsed = new URL(href);
          if (parsed.hostname && !parsed.hostname.endsWith("vibenova.in") && parsed.hostname !== window.location.hostname) {
            window.track("outbound_click", { destination_domain: parsed.hostname });
          }
        } catch {
          // Ignore malformed URLs
        }
      }
    });

    // Scroll depth milestones (50% and 90%)
    const firedDepths = new Set();
    function checkScrollDepth() {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) return;
      const pct = (window.scrollY / total) * 100;
      [50, 90].forEach((mark) => {
        if (pct >= mark && !firedDepths.has(mark)) {
          firedDepths.add(mark);
          window.track("scroll_depth", { percent: mark });
        }
      });
    }
    window.addEventListener("scroll", checkScrollDepth, { passive: true });

    // Privacy masking for Microsoft Clarity (if enabled by founder)
    document.querySelectorAll("form, input, textarea, select, #instant-audit-root").forEach((el) => {
      el.setAttribute("data-clarity-mask", "true");
    });

    if (/^[a-z0-9]{6,20}$/i.test(ANALYTICS.CLARITY_ID)) {
      const loadClarity = () => {
        (function (c, l, a, r, i, t, y) {
          c[a] =
            c[a] ||
            function () {
              (c[a].q = c[a].q || []).push(arguments);
            };
          t = l.createElement(r);
          t.async = 1;
          t.src = "https://www.clarity.ms/tag/" + i;
          y = l.getElementsByTagName(r)[0];
          y.parentNode.insertBefore(t, y);
        })(window, document, "clarity", "script", ANALYTICS.CLARITY_ID);
      };
      if ("requestIdleCallback" in window) {
        window.addEventListener("load", () => requestIdleCallback(loadClarity, { timeout: 2500 }));
      } else {
        window.addEventListener("load", () => setTimeout(loadClarity, 1200));
      }
    }
  });
})();
