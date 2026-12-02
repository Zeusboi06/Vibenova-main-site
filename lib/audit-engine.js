// Shared VibeNova Growth Audit Scoring Engine, Copy & WhatsApp Draft Builder

export const PILLAR_LABELS = {
  website: "Website & Conversion",
  search: "Search & Visibility",
  social: "Content & Social",
  enquiries: "Enquiry Handling",
};

export const SCORE_BANDS = [
  {
    min: 0,
    max: 39,
    label: "Foundation Gap",
    message:
      "The highest-value next step is building a clear, credible digital foundation before adding more marketing activity.",
  },
  {
    min: 40,
    max: 69,
    label: "Activity Without a System",
    message:
      "You have useful pieces in place, but they are not yet working together as a reliable growth system.",
  },
  {
    min: 70,
    max: 100,
    label: "Ready to Optimise",
    message:
      "You have a strong base. The opportunity is to measure, refine and scale the areas already producing signals.",
  },
];

export const QUICK_WINS = {
  website: [
    "Make one primary action obvious on every page.",
    "Clarify your offer, trust signals and contact path.",
    "Review your mobile experience before adding more traffic.",
  ],
  search: [
    "Complete your Google Business Profile.",
    "Make business information consistent across search and social profiles.",
    "Build a simple review-request process.",
  ],
  social: [
    "Choose three repeatable content themes.",
    "Create a simple monthly publishing plan.",
    "Use real proof, customer questions and behind-the-scenes work.",
  ],
  enquiries: [
    "Create one clear destination for every enquiry.",
    "Set a response-time target.",
    "Track lead source, response status and outcome.",
  ],
};

export const RECOMMENDATIONS = {
  website: {
    service: "Websites",
    path: "/#pricing",
    starting_price: "Starting from ₹12,000–₹18,000 (Starter) or ₹25,000–₹45,000 (Business Website)",
    summary:
      "Focus on a fast, mobile-first site with clear service positioning and one-tap WhatsApp or form capture before spending on traffic.",
  },
  search: {
    service: "Local Growth & Search",
    path: "/#pricing",
    starting_price: "Starting from ₹4,500–₹7,500 (GBP Launch) or ₹8,000–₹12,000/month",
    summary:
      "Tighten your Google Business Profile categories, location signals, and review workflow so buyers searching nearby can find and trust you.",
  },
  social: {
    service: "Social Media Marketing",
    path: "/#pricing",
    starting_price: "Starting from ₹12,000–₹15,000/month (Starter) or ₹20,000–₹28,000/month (Growth)",
    summary:
      "Replace ad-hoc posting with three repeatable content themes, proof of real work, and clear calls to action into WhatsApp or your site.",
  },
  enquiries: {
    service: "Business Setups & Automations",
    path: "/#enquiry",
    starting_price: "Custom workflow scope based on tools and lead volume",
    summary:
      "Route enquiries from your website, Google profile, and Instagram into one tracked sheet or CRM with fast WhatsApp follow-up.",
  },
};

// Tie-break order: enquiries, website, search, social
export const BIGGEST_GAP_ORDER = ["enquiries", "website", "search", "social"];

export function clampScore(val) {
  const n = Number(val);
  if (!Number.isInteger(n) || n < 0 || n > 3) return null;
  return n;
}

export function getScoreBand(overallScore) {
  return (
    SCORE_BANDS.find((b) => overallScore >= b.min && overallScore <= b.max) ||
    SCORE_BANDS[0]
  );
}

export function calculateAuditResult(input) {
  const business_type = String(input.business_type || "").trim();
  const primary_goal = String(input.primary_goal || "").trim();
  const website_score = clampScore(input.website_score);
  const search_score = clampScore(input.search_score);
  const social_score = clampScore(input.social_score);
  const enquiries_score = clampScore(input.enquiries_score);

  if (
    !business_type ||
    !primary_goal ||
    website_score === null ||
    search_score === null ||
    social_score === null ||
    enquiries_score === null
  ) {
    return { error: "All 6 audit questions must be answered with valid options." };
  }

  const scores = {
    website: website_score,
    search: search_score,
    social: social_score,
    enquiries: enquiries_score,
  };

  const total_score = website_score + search_score + social_score + enquiries_score;
  const overall_score = Math.round((total_score / 12) * 100);
  const band = getScoreBand(overall_score);

  const minVal = Math.min(enquiries_score, website_score, search_score, social_score);
  const biggest_gap_key =
    BIGGEST_GAP_ORDER.find((key) => scores[key] === minVal) || "enquiries";

  const biggest_gap = PILLAR_LABELS[biggest_gap_key];
  const quick_wins = QUICK_WINS[biggest_gap_key] || QUICK_WINS.enquiries;
  const baseRec = RECOMMENDATIONS[biggest_gap_key] || RECOMMENDATIONS.enquiries;

  const recommendation = {
    pillar_key: biggest_gap_key,
    pillar_label: biggest_gap,
    primary_goal,
    ...baseRec,
  };

  return {
    business_type,
    primary_goal,
    website_score,
    search_score,
    social_score,
    enquiries_score,
    total_score,
    overall_score,
    maturity_band: band.label,
    band_message: band.message,
    biggest_gap,
    biggest_gap_key,
    quick_wins,
    recommendation,
  };
}

export function normalizeOptionalUrl(raw) {
  const val = String(raw || "").trim();
  if (!val) return { ok: true, value: "" };
  try {
    const withScheme = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return { ok: false, value: "" };
    }
    return { ok: true, value: u.href };
  } catch {
    return { ok: false, value: "" };
  }
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
}

export function buildWhatsAppDraftUrl({ whatsappNumber, session, report, resultUrl }) {
  const cleanDigits = String(whatsappNumber || "").replace(/[^\d]/g, "");
  if (!cleanDigits) return null;

  const valOrNotProvided = (v) => {
    const s = String(v || "").trim();
    return s || "Not provided";
  };

  const lines = [
    "Hi VibeNova, I completed the Growth Audit and would like a detailed report.",
    "",
    "--- BUSINESS DETAILS ---",
    `Business: ${valOrNotProvided(report?.business_name)}`,
    `Name: ${valOrNotProvided(report?.name)}`,
    `Email: ${valOrNotProvided(report?.email)}`,
    `Phone: ${valOrNotProvided(report?.phone)}`,
    `Business type: ${valOrNotProvided(session?.business_type)}`,
    "",
    "--- GROWTH GOAL ---",
    `Primary goal: ${valOrNotProvided(session?.primary_goal)}`,
    `Ideal customer: ${valOrNotProvided(report?.target_customer)}`,
    `Biggest stated problem: ${valOrNotProvided(report?.main_problem)}`,
    `Timeline: ${valOrNotProvided(report?.timeline)}`,
    `Monthly enquiries: ${valOrNotProvided(report?.monthly_enquiries)}`,
    `Marketing investment: ${valOrNotProvided(report?.marketing_spend)}`,
    "",
    "--- AUDIT SNAPSHOT ---",
    `Overall score: ${session?.overall_score ?? 0}/100`,
    `Score band: ${valOrNotProvided(session?.maturity_band)}`,
    `Biggest gap: ${valOrNotProvided(session?.biggest_gap)}`,
    `Website & Conversion: ${session?.website_score ?? 0}/3`,
    `Search & Visibility: ${session?.search_score ?? 0}/3`,
    `Content & Social: ${session?.social_score ?? 0}/3`,
    `Enquiry Handling: ${session?.enquiries_score ?? 0}/3`,
    "",
    "--- PUBLIC LINKS ---",
    `Website: ${valOrNotProvided(report?.website_url)}`,
    `Google Maps: ${valOrNotProvided(report?.google_maps_url)}`,
    `Social links: ${valOrNotProvided(report?.social_links)}`,
    "",
    "--- VIBENOVA NEXT STEP ---",
    "I would like VibeNova to review this and send a detailed Growth Report.",
    `Audit result: ${valOrNotProvided(resultUrl)}`,
  ];

  const encoded = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${cleanDigits}?text=${encoded}`;
}
