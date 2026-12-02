import type { FormId } from "@/lib/forms";

/**
 * Partner pages (CLAUDE.md 9): the overview at /partners, then one full page per partner.
 * Tier labels and official logos wait for the client (section 10, item 1); certifications are
 * added when supplied. Industry examples describe the kind of solution Vixonix builds; they are
 * not case studies. The Palantir–ServiceNow handoff is described as something Vixonix builds,
 * never as a native product integration.
 */
export type Engage = { title: string; body: string };
export type Example = { industry: string; body: string };

export type PartnerPage = {
  slug: "palantir" | "servicenow";
  name: string;
  role: string;
  summary: string;
  form: FormId;
  capabilities: { title: string; body: string; form: FormId }[];
  powers: { zone: string; href: string; what: string }[];
  engage: Engage[];
  examples: Example[];
};

export const partnersOverview = {
  title: "Partners",
  intro:
    "Palantir connects the data and decides what to do. ServiceNow turns decisions into assigned, tracked work. Vixonix designs, builds and runs the whole path between them.",
  equationTitle: "How the partnership works",
  equation: [
    { name: "Palantir", role: "Data integration, Ontology and governed AI", form: "palantir" as FormId },
    { name: "Vixonix", role: "Methodology, build and delivery", form: "mark" as FormId },
    { name: "ServiceNow", role: "Workflows across IT, employees, customers and app creation", form: "servicenow" as FormId },
  ],
  together:
    "Together, clients get decisions made on trusted, connected data, carried out as real work in the systems their teams already use, without stitching the platforms together themselves.",
  liveData: {
    title: "Live data underneath",
    body: "MongoDB Atlas serves as the live operational data layer: fast reads and writes, real-time data and vector search. Its modernization tooling moves legacy systems over in stages rather than in one big migration.",
  },
};

const engageSteps = (platform: string, build: string, run: string): Engage[] => [
  { title: "Assess", body: `Map your systems, data and decisions, and pick the first use case worth building on ${platform}.` },
  { title: "Build", body: build },
  { title: "Deploy", body: "Roll out with permissions, human approval where it matters, and monitoring from day one." },
  { title: "Operate", body: run },
];

export const partnerPages: Record<PartnerPage["slug"], PartnerPage> = {
  palantir: {
    slug: "palantir",
    name: "Palantir",
    role: "Data integration, Ontology and governed AI",
    summary:
      "Foundry and AIP are where we connect a client's scattered systems into one governed model of the business that agents and applications reason over.",
    form: "palantir",
    capabilities: [
      {
        title: "Ontology design",
        body: "Business objects, relationships and actions, modelled once and used by every application and agent.",
        form: "palantir",
      },
      {
        title: "Workshop applications",
        body: "Operational apps on the Ontology, including consumer-facing apps for customers and partners with secure, restricted access.",
        form: "ai-studio",
      },
      {
        title: "AIP agents",
        body: "Agents grounded in governed enterprise context, with a human approving each action.",
        form: "neuralorg",
      },
      {
        title: "Live operational data",
        body: "MongoDB Atlas connected alongside ERP, CRM and legacy systems, so decisions run on data that is current.",
        form: "mongodb",
      },
    ],
    powers: [
      { zone: "AI Studio", href: "/zones/ai-studio", what: "Data and integration" },
      { zone: "NeuralOrg", href: "/zones/neuralorg", what: "Knowledge graph" },
    ],
    engage: engageSteps(
      "Foundry",
      "Pipelines from your source systems into Foundry, the Ontology objects and actions, then the first Workshop app or AIP agent.",
      "Run it, extend the Ontology to new parts of the business, and add use cases as they prove out.",
    ),
    examples: [
      { industry: "Financial services", body: "A governed view of customer and counterparty exposure, with agents drafting reviews for a person to approve." },
      { industry: "Insurance", body: "Claims triage that reads policy, claim and third-party data together before routing." },
      { industry: "Energy and utilities", body: "Asset health from sensor feeds and maintenance history, used to prioritize crews." },
      { industry: "Public sector", body: "Case data joined across departments, with access limited to the people who need it." },
    ],
  },
  servicenow: {
    slug: "servicenow",
    name: "ServiceNow",
    role: "Workflows across IT, employees, customers and app creation",
    summary:
      "ServiceNow is where decisions become assigned, tracked, accountable work. We build and modernize workflows on the Now Platform and connect them to the intelligence coming out of Foundry.",
    form: "servicenow",
    capabilities: [
      {
        title: "IT workflows",
        body: "Service management, operations and incident response.",
        form: "servicenow",
      },
      {
        title: "Employee workflows",
        body: "HR service delivery and onboarding.",
        form: "neuralorg",
      },
      {
        title: "Customer workflows",
        body: "Case management and service operations.",
        form: "journey",
      },
      {
        title: "Creator workflows",
        body: "Low-code apps on App Engine.",
        form: "ai-foundry",
      },
    ],
    powers: [
      { zone: "NeuralOrg", href: "/zones/neuralorg", what: "Workflow execution and governance" },
      { zone: "AI Foundry", href: "/zones/ai-foundry", what: "Delivery" },
    ],
    engage: engageSteps(
      "the Now Platform",
      "Workflows on the Now Platform, and the connection Vixonix builds so decisions from Foundry arrive as incidents, cases, tasks and approvals.",
      "Run and modernize the workflows, and keep every decision tracked to completion.",
    ),
    examples: [
      { industry: "Telecom", body: "Network incidents opened with full context and routed to the right team automatically." },
      { industry: "Healthcare", body: "Employee onboarding and access requests handled in one tracked workflow." },
      { industry: "Retail", body: "Customer cases tied to orders and returns, so service teams see the whole story." },
      { industry: "Manufacturing", body: "Maintenance work orders raised from signals in Foundry and tracked to the fix." },
    ],
  },
};
