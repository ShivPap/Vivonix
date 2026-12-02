/**
 * Readiness assessment (CLAUDE.md section 11). Questions and options from the client's
 * original Velogic site. The scoring and report are built in a later step.
 */
export const assessment = {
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
