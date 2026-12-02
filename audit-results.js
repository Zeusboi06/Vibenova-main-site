/* VibeNova Audit Results & Detailed Report Intake (/audit/results/:auditId) */
document.addEventListener("DOMContentLoaded", async () => {
  const root = document.getElementById("audit-results-root");
  if (!root) return;

  const LAST_RESULT_KEY = "vibenova_last_audit_result_v2";
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  const auditId = pathParts[pathParts.length - 1] || "";
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get("t") || "";

  let session = null;
  let resultUrl = window.location.href;
  let whatsappDraftUrl = null;
  let whatsappConfigured = false;
  let cachedLocal = null;

  try {
    const raw = JSON.parse(sessionStorage.getItem(LAST_RESULT_KEY) || "null");
    if (raw && raw.auditId === auditId) {
      cachedLocal = raw;
    }
  } catch {
    // Ignore storage issues
  }

  // Try fetching verified record from Supabase via /api/audit-session
  if (auditId && token) {
    try {
      const res = await fetch(
        `/api/audit-session?id=${encodeURIComponent(auditId)}&t=${encodeURIComponent(token)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.session) {
          session = data.session;
          resultUrl = data.resultUrl || resultUrl;
          whatsappDraftUrl = data.whatsappDraftUrl || null;
          whatsappConfigured = Boolean(data.whatsappConfigured);
        }
      }
    } catch {
      // Fallback to sessionStorage below
    }
  }

  if (!session && cachedLocal?.session) {
    session = cachedLocal.session;
    resultUrl = cachedLocal.resultUrl || resultUrl;
    whatsappDraftUrl = cachedLocal.whatsappDraftUrl || null;
    whatsappConfigured = Boolean(cachedLocal.whatsappConfigured);
  }

  if (!session) {
    root.innerHTML = `
      <section class="subpage-section section-dark">
        <div class="container">
          <div class="thank-you-card">
            <p class="eyebrow">Snapshot Unavailable</p>
            <h1>We could not find that audit <em>snapshot.</em></h1>
            <p style="color:var(--text-muted-light);margin-top:0.75rem;">
              The link may have expired or is missing its verification token. Take the 90-second audit again to generate a fresh Growth Snapshot.
            </p>
            <div class="hero-actions" style="margin-top:2rem;">
              <a href="/audit" class="btn btn-gold">Take Free Growth Audit &rarr;</a>
              <a href="/contact" class="btn btn-outline-light">Contact VibeNova</a>
            </div>
          </div>
        </div>
      </section>
    `;
    return;
  }

  const pillars = [
    { key: "website", label: "Website & Conversion", score: session.website_score ?? 0 },
    { key: "search", label: "Search & Visibility", score: session.search_score ?? 0 },
    { key: "social", label: "Content & Social", score: session.social_score ?? 0 },
    { key: "enquiries", label: "Enquiry Handling", score: session.enquiries_score ?? 0 },
  ];

  const quickWins = Array.isArray(session.quick_wins) ? session.quick_wins : [];
  const rec = session.recommendation || {};
  const bandMessage =
    session.band_message ||
    (session.overall_score < 40
      ? "The highest-value next step is building a clear, credible digital foundation before adding more marketing activity."
      : session.overall_score < 70
        ? "You have useful pieces in place, but they are not yet working together as a reliable growth system."
        : "You have a strong base. The opportunity is to measure, refine and scale the areas already producing signals.");

  window.track?.("audit_results_viewed", {
    overall_score: session.overall_score,
    maturity_band: session.maturity_band,
    biggest_gap: session.biggest_gap,
  });

  function renderResultsPage() {
    root.innerHTML = `
      <!-- Snapshot Summary (Dark Editorial) -->
      <section class="results-hero section-dark">
        <div class="container">
          <div class="results-top-grid">
            <div class="results-score-card card-dark">
              <p class="eyebrow">Growth Snapshot</p>
              <div class="results-score-row">
                <div class="results-score-num">${session.overall_score}<span>/100</span></div>
                <span class="results-band-badge">${session.maturity_band}</span>
              </div>
              <p class="results-band-copy">${bandMessage}</p>
              <p class="results-disclaimer">
                Self-reported Growth Snapshot based on your answers &mdash; not a guaranteed business-performance forecast.
              </p>
            </div>

            <div class="results-gap-card card-dark">
              <span class="contact-label">BIGGEST PRIORITY GAP</span>
              <h2>${session.biggest_gap}</h2>
              <p style="color:var(--text-muted-light);font-size:0.95rem;margin-top:0.5rem;">
                Business type: <strong>${session.business_type}</strong><br />
                Primary goal: <strong>${session.primary_goal}</strong>
              </p>
              ${
                rec.service
                  ? `<div class="results-rec-box">
                      <span class="results-rec-label">Recommended VibeNova Path</span>
                      <strong>${rec.service}</strong>
                      <p>${rec.summary || ""}</p>
                      <small>${rec.starting_price || ""}</small>
                      <div style="margin-top:0.85rem;">
                        <a href="${rec.path || "/#pricing"}" class="text-link">Explore ${rec.service} &rarr;</a>
                      </div>
                    </div>`
                  : ""
              }
            </div>
          </div>

          <!-- Four Pillar Score Cards -->
          <div class="pillars-grid-4">
            ${pillars
              .map(
                (p) => `
              <article class="pillar-score-card card-dark ${p.label === session.biggest_gap ? "is-gap" : ""}">
                <div class="pillar-score-head">
                  <span>${p.label}</span>
                  <strong>${p.score}/3</strong>
                </div>
                <div class="meter-bar" aria-hidden="true">
                  <div class="meter-fill" style="width:${Math.round((p.score / 3) * 100)}%"></div>
                </div>
                <span class="pillar-score-note">${p.label === session.biggest_gap ? "Lowest-scoring pillar" : "Current self-reported score"}</span>
              </article>
            `
              )
              .join("")}
          </div>

          <!-- Top 3 Practical Quick Wins -->
          <div class="quick-wins-card card-dark">
            <span class="contact-label">TOP THREE PRACTICAL QUICK WINS</span>
            <h3>What to fix first</h3>
            <ol class="quick-wins-list">
              ${quickWins.map((win, idx) => `<li><span>0${idx + 1}</span><p>${win}</p></li>`).join("")}
            </ol>
          </div>
        </div>
      </section>

      <!-- Detailed Report Form & WhatsApp Card -->
      <section class="subpage-section section-black" id="detailed-report">
        <div class="container results-actions-grid">
          <!-- Cream Form Area -->
          <div class="audit-cream-form-card">
            <p class="eyebrow eyebrow-dark">Detailed Review</p>
            <h2>Get your detailed Growth Report</h2>
            <p class="enquiry-sub" style="margin-bottom:1.5rem;">
              Share a little more context and VibeNova will review your public links before sending tailored next steps.
            </p>

            <form id="detailed-report-form" class="audit-form" novalidate data-clarity-mask="true">
              <div class="hp-field" aria-hidden="true">
                <label for="rep-hp">Website</label>
                <input type="text" id="rep-hp" name="website_hp" tabindex="-1" autocomplete="off" />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="rep-name">Your name <span aria-hidden="true">*</span></label>
                  <input type="text" id="rep-name" name="name" required autocomplete="name" />
                </div>
                <div class="form-group">
                  <label for="rep-email">Business email <span aria-hidden="true">*</span></label>
                  <input type="email" id="rep-email" name="email" required autocomplete="email" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="rep-phone">Phone or WhatsApp number <span aria-hidden="true">*</span></label>
                  <input type="tel" id="rep-phone" name="phone" required autocomplete="tel" placeholder="+91 98765 43210" />
                </div>
                <div class="form-group">
                  <label for="rep-biz">Business name <span aria-hidden="true">*</span></label>
                  <input type="text" id="rep-biz" name="business_name" required />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="rep-website">Website URL</label>
                  <input type="url" id="rep-website" name="website_url" placeholder="https://yourbusiness.com" />
                </div>
                <div class="form-group">
                  <label for="rep-maps">Google Business Profile or Maps link</label>
                  <input type="url" id="rep-maps" name="google_maps_url" placeholder="https://maps.google.com/..." />
                </div>
              </div>

              <div class="form-group">
                <label for="rep-social">Instagram, LinkedIn or Facebook links</label>
                <textarea id="rep-social" name="social_links" rows="2" placeholder="Paste one or more profile links"></textarea>
              </div>

              <div class="form-group">
                <label for="rep-customer">Who is your ideal customer? <span aria-hidden="true">*</span></label>
                <textarea id="rep-customer" name="target_customer" rows="2" required placeholder="e.g. Car owners in South Bengaluru looking for PPF and detailing"></textarea>
              </div>

              <div class="form-group">
                <label for="rep-problem">What feels like your biggest growth problem right now? <span aria-hidden="true">*</span></label>
                <textarea id="rep-problem" name="main_problem" rows="3" required placeholder="Tell us what is slowing enquiries or conversions down"></textarea>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="rep-enquiries">Approximate monthly enquiries</label>
                  <select id="rep-enquiries" name="monthly_enquiries">
                    <option value="">Select range (optional)</option>
                    <option value="0-10">0-10</option>
                    <option value="11-30">11-30</option>
                    <option value="31-75">31-75</option>
                    <option value="76-150">76-150</option>
                    <option value="150+">150+</option>
                    <option value="Not sure">Not sure</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="rep-spend">Current monthly marketing investment</label>
                  <select id="rep-spend" name="marketing_spend">
                    <option value="">Select range (optional)</option>
                    <option value="Not investing currently">Not investing currently</option>
                    <option value="Under ₹15,000">Under ₹15,000</option>
                    <option value="₹15,000-₹50,000">₹15,000-₹50,000</option>
                    <option value="₹50,000-₹1,00,000">₹50,000-₹1,00,000</option>
                    <option value="₹1,00,000+">₹1,00,000+</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label for="rep-timeline">When would you like to improve this? <span aria-hidden="true">*</span></label>
                <select id="rep-timeline" name="timeline" required>
                  <option value="">Select timeline</option>
                  <option value="Immediately">Immediately</option>
                  <option value="Within 30 days">Within 30 days</option>
                  <option value="Within 3 months">Within 3 months</option>
                  <option value="Researching options">Researching options</option>
                </select>
              </div>

              <div class="form-check">
                <input type="checkbox" id="rep-consent" name="consent" required />
                <label for="rep-consent">I agree that VibeNova may review the links I provide and contact me about this report request.</label>
              </div>

              <button type="submit" class="btn btn-black btn-full" id="rep-submit-btn">Request My Detailed Report</button>
              <div id="rep-feedback" class="form-feedback" role="status" aria-live="polite" hidden></div>
            </form>
          </div>

          <!-- WhatsApp Draft Card (Dark Gold-Accented) -->
          <aside class="whatsapp-draft-card card-dark card-glow">
            <span class="contact-label">DIRECT WHATSAPP</span>
            <h3>Want a faster follow-up?</h3>
            <p style="color:var(--text-muted-light);font-size:0.95rem;margin:0.75rem 0 1.25rem;">
              Send your full audit summary to VibeNova on WhatsApp. Your score, priorities, business details and links will be included automatically.
            </p>
            <button type="button" class="btn btn-gold btn-full" id="wa-draft-btn">
              Send My Audit to WhatsApp &rarr;
            </button>
            <p id="wa-draft-status" class="automations-form-status" style="margin-top:0.65rem;" aria-live="polite"></p>
            <p style="color:var(--text-muted-light);font-size:0.8rem;margin-top:0.85rem;">
              Only information you entered into this audit will be included in the WhatsApp draft.
            </p>
          </aside>
        </div>
      </section>
    `;
  }

  renderResultsPage();

  const form = document.getElementById("detailed-report-form");
  const submitBtn = document.getElementById("rep-submit-btn");
  const feedbackEl = document.getElementById("rep-feedback");
  const waBtn = document.getElementById("wa-draft-btn");
  const waStatus = document.getElementById("wa-draft-status");

  let formStarted = false;
  let lastSavedReport = null;

  function collectFormFields() {
    if (!form) return {};
    const fd = new FormData(form);
    return {
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      business_name: String(fd.get("business_name") || "").trim(),
      website_url: String(fd.get("website_url") || "").trim(),
      google_maps_url: String(fd.get("google_maps_url") || "").trim(),
      social_links: String(fd.get("social_links") || "").trim(),
      target_customer: String(fd.get("target_customer") || "").trim(),
      main_problem: String(fd.get("main_problem") || "").trim(),
      monthly_enquiries: String(fd.get("monthly_enquiries") || "").trim(),
      marketing_spend: String(fd.get("marketing_spend") || "").trim(),
      timeline: String(fd.get("timeline") || "").trim(),
      website_hp: String(fd.get("website_hp") || ""),
      consent: Boolean(form.querySelector("#rep-consent")?.checked),
    };
  }

  form?.addEventListener("focusin", () => {
    if (!formStarted) {
      formStarted = true;
      window.track?.("detailed_report_form_started", {
        overall_score: session.overall_score,
        biggest_gap: session.biggest_gap,
      });
    }
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fields = collectFormFields();

    if (
      !fields.name ||
      !fields.email ||
      !fields.phone ||
      !fields.business_name ||
      !fields.target_customer ||
      !fields.main_problem ||
      !fields.timeline ||
      !fields.consent
    ) {
      feedbackEl.className = "form-feedback error";
      feedbackEl.textContent = "Please complete all required fields and confirm consent.";
      feedbackEl.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending Report Request…";
    feedbackEl.hidden = true;

    try {
      const res = await fetch("/api/audit-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          audit_session_id: auditId,
          result_token: token,
          sessionSnapshot: session,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not submit your detailed report request.");
      }

      lastSavedReport = fields;
      if (data.whatsappDraftUrl) {
        whatsappDraftUrl = data.whatsappDraftUrl;
        whatsappConfigured = Boolean(data.whatsappConfigured);
      }

      window.track?.("detailed_report_requested", {
        overall_score: session.overall_score,
        maturity_band: session.maturity_band,
        biggest_gap: session.biggest_gap,
        timeline: fields.timeline,
      });
      window.track?.("generate_lead", {
        lead_source: "growth_audit_report",
        business_type: session.business_type,
        overall_band: session.maturity_band,
      });
      if (data.emails?.visitorConfirmationSent) {
        window.track?.("visitor_confirmation_email_sent");
      }
      if (data.emails?.internalNotificationSent) {
        window.track?.("internal_notification_email_sent");
      }
      if (data.notion?.created) {
        window.track?.("notion_lead_created");
      }

      feedbackEl.className = "form-feedback success";
      feedbackEl.textContent =
        "Your report request is in. VibeNova will review your public digital presence and confirm the next step by email or WhatsApp.";
      feedbackEl.hidden = false;
      submitBtn.textContent = "Report Requested";
    } catch (err) {
      feedbackEl.className = "form-feedback error";
      feedbackEl.textContent =
        err.message || "Could not send your report request right now. You can use the WhatsApp draft button beside this form.";
      feedbackEl.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Retry Request My Detailed Report";
    }
  });

  waBtn?.addEventListener("click", async () => {
    const currentFields = collectFormFields();
    const hasDetailedForm = Boolean(
      lastSavedReport || currentFields.name || currentFields.business_name || currentFields.main_problem
    );

    waBtn.disabled = true;
    const origLabel = waBtn.textContent;
    waBtn.textContent = "Preparing WhatsApp Draft…";
    if (waStatus) {
      waStatus.textContent = "";
      waStatus.classList.remove("error");
    }

    try {
      let draftUrl = whatsappDraftUrl;
      const res = await fetch("/api/audit-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session,
          report: lastSavedReport || currentFields,
          resultUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.whatsappDraftUrl) {
        draftUrl = data.whatsappDraftUrl;
      }

      if (!draftUrl) {
        throw new Error(
          "WhatsApp number is not configured on the server yet (VIBENOVA_WHATSAPP_NUMBER)."
        );
      }

      window.track?.("whatsapp_audit_draft_opened", {
        has_detailed_form: hasDetailedForm,
      });
      window.track?.("whatsapp_click", { location: "audit_results" });

      window.open(draftUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      if (waStatus) {
        waStatus.textContent = err.message || "Could not open WhatsApp draft.";
        waStatus.classList.add("error");
      }
    } finally {
      waBtn.disabled = false;
      waBtn.textContent = origLabel;
    }
  });
});
