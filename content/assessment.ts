/**
 * Readiness assessment (CLAUDE.md section 11). Questions and options are from the client's
 * original Velogic site, verbatim. The report is scored in the browser and maps the answers to a
 * recommended starting zone and journey stage. Where submissions should go is still open with
 * the client (section 10, item 7), so nothing is sent automatically.
 */
export const assessment = {
  title: "AI readiness assessment",
  intro: "7 questions. Instant personalized report. No call needed.",
  steps: [
    {
      id: "contact",
      title: "About you",
      fields: ["Company name", "Your name", "Work email"],
      role: ["Founder / CEO", "CTO / Technology leader", "VP / Director", "Product / Innovation leader"],
    },
    {
      id: "organization",
      title: "Organization type",
      options: [
        "Early-stage startup",
        "Growth startup (scaling)",
        "Mid-market enterprise (500–5,000)",
        "Large enterprise (5,000+)",
      ],
    },
    {
      id: "stage",
      title: "AI journey stage",
      options: [
        "Exploring: researching what AI could do",
        "Experimenting: running pilots or POCs",
        "Deploying: AI live in some areas",
        "Scaling: AI active across multiple functions",
      ],
    },
    {
      id: "data",
      title: "Data infrastructure",
      options: [
        "Fragmented: siloed, inconsistent",
        "Developing: some integration, uneven quality",
        "Structured: reliable pipelines and governance",
        "AI-ready: real-time, governed, ontologies in place",
      ],
    },
    {
      id: "legacy",
      title: "Legacy system impact",
      options: [
        "Severely: legacy is our biggest bottleneck",
        "Moderately: it slows us down",
        "Minimally: mostly modern stack",
        "Not at all: greenfield or cloud-native",
      ],
    },
    {
      id: "goal",
      title: "Primary AI goal (12 months)",
      options: [
        "Launch an AI-powered product fast",
        "Dramatically cut operational costs",
        "Build AI on top of legacy systems",
        "Train custom AI models for our domain",
      ],
    },
    {
      id: "barrier",
      title: "Biggest barrier to AI adoption",
      options: [
        "Cost and budget constraints",
        "Lack of AI talent and skills",
        "Data quality and readiness",
        "Unclear strategy and ROI",
      ],
    },
  ],
} as const;

/** Advice for each goal (option order as above). */
export const goalAdvice = [
  "Start in IdeaForge with a concept workshop and move the strongest idea to a working prototype, then into AI Studio to build it.",
  "Connect the work that costs the most to ServiceNow workflows, and use governed AI in NeuralOrg to route and automate the routine parts.",
  "Leave what works in place: connect your legacy systems through Palantir Foundry pipelines and model the business in the Ontology, then build AI on top.",
  "Use the AI Studio SLM pipeline: prepare your domain data, choose the right small model, fine-tune it and deploy it with monitoring.",
];

/** Advice for each barrier (option order as above). */
export const barrierAdvice = [
  "Start small and prove value early: a focused first use case in IdeaForge, with a working demo before any large commitment.",
  "Grow your team as you build: AI Foundry's learning paths, hands-on labs and mentorship run alongside the work.",
  "Fix the foundation first: connect and score your data in AI Studio before training models on it.",
  "Begin with a clear roadmap: the readiness assessment in week one, then a three-horizon roadmap with AI Foundry.",
];
