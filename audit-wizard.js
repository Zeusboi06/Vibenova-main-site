/* VibeNova 6-Step Growth Audit Wizard (/audit) */
document.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("audit-wizard-root");
  if (!root) return;

  const DRAFT_KEY = "vibenova_growth_audit_draft_v2";
  const LAST_RESULT_KEY = "vibenova_last_audit_result_v2";

  const STEPS = [
    {
      id: "business_type",
      step: 1,
      eyebrow: "Business Context",
      question: "What kind of business do you run?",
      options: [
        { label: "Local service business", value: "Local service business" },
        { label: "Professional service business", value: "Professional service business" },
        { label: "E-commerce or product brand", value: "E-commerce or product brand" },
        { label: "Hospitality or food business", value: "Hospitality or food business" },
        { label: "B2B or industrial business", value: "B2B or industrial business" },
        { label: "Something else", value: "Something else" },
      ],
    },
    {
      id: "primary_goal",
      step: 2,
      eyebrow: "Priority Goal",
      question: "What would make the biggest difference for your business right now?",
      options: [
        { label: "More enquiries or bookings", value: "More enquiries or bookings" },
        { label: "A stronger website", value: "A stronger website" },
        { label: "Being easier to find on Google", value: "Being easier to find on Google" },
        { label: "More consistent social-media content", value: "More consistent social-media content" },
        { label: "Better lead follow-up and automation", value: "Better lead follow-up and automation" },
        { label: "A clearer growth plan", value: "A clearer growth plan" },
      ],
    },
    {
      id: "website_score",
      step: 3,
      eyebrow: "Pillar 1 — Website & Conversion",
      question: "How does your current website help customers take the next step?",
      options: [
        { label: "We do not have a website", value: 0 },
        { label: "We have a site, but it is outdated or unclear", value: 1 },
        { label: "We have a modern site, but do not know if it converts", value: 2 },
        { label: "Our site has clear calls to action and generates enquiries", value: 3 },
      ],
    },
    {
      id: "search_score",
      step: 4,
      eyebrow: "Pillar 2 — Search & Visibility",
      question: "When customers search for what you offer, how easy are you to find?",
      options: [
        { label: "We are difficult to find or are not sure", value: 0 },
        { label: "We have a Google Business Profile or basic search presence", value: 1 },
        { label: "We appear for some relevant searches", value: 2 },
        { label: "We actively manage search visibility and track performance", value: 3 },
      ],
    },
    {
      id: "social_score",
      step: 5,
      eyebrow: "Pillar 3 — Content & Social",
      question: "How consistent is your social-media content?",
      options: [
        { label: "We post rarely or only when we remember", value: 0 },
        { label: "We post sometimes, but without a clear plan", value: 1 },
        { label: "We have a regular content rhythm", value: 2 },
        { label: "We use a structured content plan and review what works", value: 3 },
      ],
    },
    {
      id: "enquiries_score",
      step: 6,
      eyebrow: "Pillar 4 — Enquiry Handling",
      question: "What happens when a potential customer wants to contact you?",
      options: [
        { label: "Enquiries can be missed or replies are inconsistent", value: 0 },
        { label: "We reply manually through WhatsApp, calls or email", value: 1 },
        { label: "We have forms or booking links, but follow-up is not structured", value: 2 },
        { label: "Our enquiries are routed, tracked and followed up consistently", value: 3 },
      ],
    },
  ];

  const defaultDraft = {
    currentStep: 0,
    started: false,
    answers: {
      business_type: "",
      primary_goal: "",
      website_score: null,
      search_score: null,
      social_score: null,
      enquiries_score: null,
    },
  };

  let state = structuredClone(defaultDraft);
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (saved && typeof saved === "object" && saved.answers) {
      state = {
        currentStep: Math.min(STEPS.length - 1, Math.max(0, Number(saved.currentStep) || 0)),
        started: Boolean(saved.started),
        answers: { ...defaultDraft.answers, ...saved.answers },
      };
    }
  } catch {
    // Ignore storage issues
  }

  let isSubmitting = false;
  let errorMsg = "";

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage issues
    }
  }

  function clearDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore storage issues
    }
  }

  function isStepAnswered(stepDef) {
    const val = state.answers[stepDef.id];
    return val !== "" && val !== null && val !== undefined;
  }

  function renderCheckIcon() {
    return `<svg class="wizard-chip-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  }

  function render() {
    const total = STEPS.length;
    const stepDef = STEPS[state.currentStep];
    const pct = Math.round(((state.currentStep + 1) / total) * 100);
    const hasAnswer = isStepAnswered(stepDef);
    const isLast = state.currentStep === total - 1;

    root.innerHTML = `
      <div class="wizard-card">
        <div class="wizard-progress-track" aria-hidden="true">
          <div class="wizard-progress-fill" style="width:${pct}%"></div>
        </div>

        <div class="wizard-meta">
          <span class="wizard-step-label">Step ${stepDef.step} of ${total}</span>
          <span class="wizard-pct">${pct}%</span>
        </div>

        <p class="wizard-eyebrow">${stepDef.eyebrow}</p>
        <h2 class="wizard-question" tabindex="-1">${stepDef.question}</h2>

        <div class="wizard-options" role="radiogroup" aria-label="${stepDef.question}">
          ${stepDef.options
            .map((opt, idx) => {
              const selected = state.answers[stepDef.id] === opt.value;
              return `
                <button type="button"
                  class="wizard-option-btn ${selected ? "is-selected" : ""}"
                  role="radio"
                  aria-checked="${selected}"
                  data-step-id="${stepDef.id}"
                  data-opt-idx="${idx}"
                  ${isSubmitting ? "disabled" : ""}>
                  <span class="wizard-option-text">${opt.label}</span>
                  ${renderCheckIcon()}
                </button>
              `;
            })
            .join("")}
        </div>

        ${errorMsg ? `<p class="wizard-error" role="alert">${errorMsg}</p>` : ""}

        <div class="wizard-nav">
          ${
            state.currentStep > 0
              ? `<button type="button" class="btn btn-outline-light btn-sm" id="wizard-back-btn" ${isSubmitting ? "disabled" : ""}>&larr; Back</button>`
              : `<span></span>`
          }
          <button type="button" class="btn btn-gold" id="wizard-next-btn" ${!hasAnswer || isSubmitting ? "disabled" : ""}>
            ${
              isSubmitting
                ? "Calculating Snapshot…"
                : isLast
                  ? "See My Growth Snapshot →"
                  : "Continue →"
            }
          </button>
        </div>

        <p class="wizard-footnote">Autosaved in your browser &bull; Self-reported Growth Snapshot (not a business guarantee)</p>
      </div>
    `;

    bindEvents(stepDef);
  }

  async function submitSession() {
    if (isSubmitting) return;
    isSubmitting = true;
    errorMsg = "";
    render();

    try {
      const res = await fetch("/api/audit-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.answers),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not calculate your Growth Snapshot.");
      }

      window.track?.("audit_completed", {
        overall_score: data.session?.overall_score,
        maturity_band: data.session?.maturity_band,
        biggest_gap: data.session?.biggest_gap,
      });

      try {
        sessionStorage.setItem(
          LAST_RESULT_KEY,
          JSON.stringify({
            auditId: data.auditId,
            resultToken: data.resultToken,
            resultUrl: data.resultUrl,
            persisted: data.persisted,
            session: data.session,
            whatsappConfigured: data.whatsappConfigured,
            whatsappDraftUrl: data.whatsappDraftUrl,
          })
        );
      } catch {
        // Ignore sessionStorage failures
      }

      clearDraft();

      if (root.dataset.inlineResults === "true" && data.session) {
        isSubmitting = false;
        renderInlineResults(data);
        return;
      }

      const targetPath = `/audit/results/${encodeURIComponent(data.auditId)}?t=${encodeURIComponent(data.resultToken)}`;
      window.location.assign(targetPath);
    } catch (err) {
      isSubmitting = false;
      errorMsg = err.message || "Something went wrong saving your audit. Please retry.";
      render();
    }
  }

  function renderInlineResults(data) {
    const s = data.session;
    const wins = Array.isArray(s.quick_wins) ? s.quick_wins : [];
    const resultsHref = `/audit/results/${encodeURIComponent(data.auditId)}?t=${encodeURIComponent(data.resultToken)}`;
    const waHref = data.whatsappDraftUrl || "https://wa.me/916363609485";

    root.innerHTML = `
      <div class="wizard-card">
        <div class="wizard-meta">
          <span class="wizard-step-label">Growth Snapshot Ready</span>
          <span class="wizard-pct">${s.overall_score}/100</span>
        </div>
        <h3 class="wizard-question" style="margin-bottom:0.5rem;">${s.maturity_band}</h3>
        <p style="color:var(--text-muted-light);font-size:0.9rem;margin-bottom:1.15rem;">${s.band_message || ""}</p>

        <div class="audit-teaser-pillars" style="margin-bottom:1rem;">
          <div class="audit-teaser-pill"><span>${s.website_score}/3</span>Website &amp; Conversion</div>
          <div class="audit-teaser-pill"><span>${s.search_score}/3</span>Search &amp; Visibility</div>
          <div class="audit-teaser-pill"><span>${s.social_score}/3</span>Content &amp; Social</div>
          <div class="audit-teaser-pill"><span>${s.enquiries_score}/3</span>Enquiry Handling</div>
        </div>

        <div class="gap-callout" style="margin-bottom:1rem;">
          <strong>Biggest gap: ${s.biggest_gap}</strong>
          <ul style="margin:0.5rem 0 0 1.1rem;color:var(--text-muted-light);font-size:0.86rem;display:grid;gap:0.35rem;">
            ${wins.map((w) => `<li>${w}</li>`).join("")}
          </ul>
        </div>

        <div style="display:grid;gap:0.65rem;">
          <a href="${resultsHref}" class="btn btn-gold btn-full">Get My Detailed Report &rarr;</a>
          <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-light btn-full" data-track="whatsapp_click" data-location="inline_audit_result">Send My Audit to WhatsApp</a>
          <button type="button" class="score-explain-btn" id="inline-retake-btn" style="text-align:center;color:var(--text-muted-light);">Retake audit</button>
        </div>
        <p class="wizard-footnote">Self-reported Growth Snapshot &bull; Not a guarantee of business performance</p>
      </div>
    `;

    document.getElementById("inline-retake-btn")?.addEventListener("click", () => {
      state = structuredClone(defaultDraft);
      saveDraft();
      render();
    });
  }

  function bindEvents(stepDef) {
    root.querySelectorAll(".wizard-option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isSubmitting) return;
        const idx = Number(btn.getAttribute("data-opt-idx"));
        const chosen = stepDef.options[idx];
        if (!chosen) return;

        if (!state.started) {
          state.started = true;
          window.track?.("audit_started", { entry_point: window.location.pathname });
        }

        state.answers[stepDef.id] = chosen.value;
        errorMsg = "";
        saveDraft();

        window.track?.("audit_step_completed", {
          step: stepDef.step,
          question_id: stepDef.id,
        });

        render();

        if (state.currentStep < STEPS.length - 1) {
          setTimeout(() => {
            if (state.currentStep < STEPS.length - 1 && isStepAnswered(STEPS[state.currentStep])) {
              state.currentStep += 1;
              saveDraft();
              render();
              root.querySelector(".wizard-question")?.focus();
            }
          }, 260);
        }
      });
    });

    document.getElementById("wizard-back-btn")?.addEventListener("click", () => {
      if (state.currentStep > 0 && !isSubmitting) {
        state.currentStep -= 1;
        errorMsg = "";
        saveDraft();
        render();
        root.querySelector(".wizard-question")?.focus();
      }
    });

    document.getElementById("wizard-next-btn")?.addEventListener("click", () => {
      if (!isStepAnswered(stepDef) || isSubmitting) return;
      if (state.currentStep < STEPS.length - 1) {
        state.currentStep += 1;
        saveDraft();
        render();
        root.querySelector(".wizard-question")?.focus();
      } else {
        submitSession();
      }
    });
  }

  render();
});
