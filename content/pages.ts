/**
 * Placeholder page intros for routes built in later steps (CLAUDE.md section 12, step 7).
 * Copy is taken from the spec; full pages replace these stubs.
 */
export type StubPage = { title: string; intro: string };

export const stubPages: Record<string, StubPage> = {
  zones: {
    title: "Four zones, one path to production AI",
    intro:
      "IdeaForge, AI Studio, AI Foundry and NeuralOrg take an idea from concept to an organization that runs on it.",
  },
  ideaforge: {
    title: "IdeaForge",
    intro:
      "Your creative engine: the structured environment where AI concepts are generated, refined, prototyped and evolved into solutions.",
  },
  "ai-studio": {
    title: "AI Studio",
    intro:
      "The hands-on environment for building, training and deploying AI, from data preparation to SLM fine-tuning to production.",
  },
  "ai-foundry": {
    title: "AI Foundry",
    intro:
      "The partner-driven engine for co-developing, deploying and scaling AI solutions, with MLOps, talent development and research built in.",
  },
  neuralorg: {
    title: "NeuralOrg",
    intro:
      "NeuralOrg connects people, processes, knowledge and AI into one organizational intelligence, so your business doesn't just use AI, it thinks with it.",
  },
  services: {
    title: "Services",
    intro:
      "Workflow, security, risk and AI capabilities delivered on the platforms your teams already use.",
  },
  industries: {
    title: "Industries",
    intro:
      "Financial services, insurance, telecom, the public sector, energy and utilities, manufacturing, healthcare, retail and logistics.",
  },
  partners: {
    title: "Partners",
    intro:
      "Palantir connects the data and decides what to do. ServiceNow turns decisions into assigned, tracked work. Vixonix designs, builds and runs the whole path.",
  },
  palantir: {
    title: "Palantir",
    intro:
      "Foundry and AIP are where we connect a client's scattered systems into one governed model of the business that agents and applications reason over.",
  },
  servicenow: {
    title: "ServiceNow",
    intro:
      "ServiceNow is where decisions become assigned, tracked, accountable work. We build and modernize workflows on the Now Platform and connect them to the intelligence coming out of Foundry.",
  },
  assessment: {
    title: "AI readiness assessment",
    intro: "7 questions. Instant personalized report. No call needed.",
  },
  about: {
    title: "About Vixonix",
    intro:
      "Vixonix Consulting Inc. is a Toronto consultancy that designs, builds and runs the path from connected data to completed work.",
  },
  contact: {
    title: "Book a consultation",
    intro: "Tell us where your systems live and what you want them to do.",
  },
};
