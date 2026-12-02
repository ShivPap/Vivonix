/**
 * The home page story, in the same order as the original Velogic home page:
 * hero (with stats), four zones, platform architecture, the 100-day journey, partners, footer.
 * Copy comes from the spec (CLAUDE.md sections 5 to 9) and the Velogic site.
 * Statistics marked CONFIRM are only shown when flags.showUnconfirmedStats is true.
 */

/** Legacy systems the floating towers stand for (hero, before assembly). */
export const systems = [
  "ERP",
  "CRM",
  "Mainframe",
  "Data warehouse",
  "File shares",
  "Partner APIs",
  "Spreadsheets",
  "Ticketing",
  "HR system",
  "Billing",
  "IoT feeds",
  "Email archives",
];

/** Velogic hero stats. "0 platform licenses" is deliberately left out (CLAUDE.md 7). */
export const heroStats: { value: string; label: string; confirm?: boolean }[] = [
  { value: "100", label: "Days to AI launch" },
  { value: "4", label: "Innovation zones" },
  { value: "40%", label: "Average operational cost reduction", confirm: true },
];

export type ZoneStory = {
  slug: string;
  name: string;
  tagline: string;
  /** One sentence (CLAUDE.md 8, zone overview). */
  line: string;
  href: string;
  cta: string;
  /** Platform architecture: the zone's role and the modules it runs. */
  role: string;
  modules: string[];
};

export const zoneStories: ZoneStory[] = [
  {
    slug: "ideaforge",
    name: "IdeaForge",
    tagline: "Explore. Design. Experiment.",
    line: "Where AI concepts are generated, refined and turned into working prototypes.",
    href: "/zones/ideaforge",
    cta: "Explore IdeaForge",
    role: "Explore and ideate",
    modules: ["Concept Canvas"],
  },
  {
    slug: "ai-studio",
    name: "AI Studio",
    tagline: "Build. Train. Deploy.",
    line: "The hands-on environment for data pipelines, model training and deployment.",
    href: "/zones/ai-studio",
    cta: "Explore AI Studio",
    role: "Build and train",
    modules: ["SLM Training"],
  },
  {
    slug: "ai-foundry",
    name: "AI Foundry",
    tagline: "Partner. Scale. Lead.",
    line: "Joint development, MLOps and enterprise-grade AI delivery.",
    href: "/zones/ai-foundry",
    cta: "Explore AI Foundry",
    role: "Partner and scale",
    modules: ["MLOps", "No-Code Agents"],
  },
  {
    slug: "neuralorg",
    name: "NeuralOrg",
    tagline: "Connect. Govern. Evolve.",
    line: "The intelligent organizational nervous system connecting people, process, knowledge and AI.",
    href: "/zones/neuralorg",
    cta: "Explore NeuralOrg",
    role: "Govern and connect",
    modules: ["Org Intelligence", "Knowledge Graph"],
  },
];

export const zonesIntro = {
  title: "Four innovation zones, one connected platform",
  body: "Each zone is a dedicated environment. Together they form a continuous pipeline from idea to autonomous operation.",
};

export const architecture = {
  title: "How the platform connects",
  body: "Every zone feeds the next: IdeaForge generates concepts, AI Studio builds them, AI Foundry scales them, and NeuralOrg governs the whole organization.",
};

export type JourneyStage = {
  days: string;
  zone: string;
  title: string;
  body: string;
  /** Zone index whose district lights up for this stage. */
  focus: number;
};

export const journey = {
  title: "From zero to AI-native",
  body: "Every enterprise AI journey follows a structured path. Here is how Vixonix gets you there in 100 days.",
  stages: [
    {
      days: "Days 1–7",
      zone: "IdeaForge",
      title: "AI readiness assessment",
      body: "Map AI maturity, the data landscape and the highest-impact opportunities. Leave week one with a roadmap.",
      focus: 0,
    },
    {
      days: "Days 8–30",
      zone: "AI Studio",
      title: "Foundation and data pipeline",
      body: "Connect systems through Foundry, stand up the live data layer, and begin first model training.",
      focus: 1,
    },
    {
      days: "Days 31–60",
      zone: "AI Studio and AI Foundry",
      title: "Model training and integration",
      body: "Fine-tune models, build enterprise integrations, and deploy the first agents with human approval.",
      focus: 2,
    },
    {
      days: "Days 61–85",
      zone: "AI Foundry",
      title: "Production deployment and MLOps",
      body: "Go live with monitoring, versioning and CI/CD, upskilling the team throughout.",
      focus: 2,
    },
    {
      days: "Days 86–100",
      zone: "NeuralOrg",
      title: "Organizational AI activation",
      body: "Connect AI to the org structure, governance and ServiceNow workflows.",
      focus: 3,
    },
  ] satisfies JourneyStage[],
};

export type PartnerStory = {
  name: string;
  role: string;
  summary: string;
  capabilities: string[];
  powers: string;
  href: string;
};

export const partners = {
  title: "The technology behind Vixonix",
  body: "Vixonix brings the methodology, the build and the delivery. Palantir and ServiceNow are the enterprise platforms underneath.",
  together:
    "Together, clients get decisions made on trusted, connected data, carried out as real work in the systems their teams already use, without stitching the platforms together themselves.",
  equation: [
    { name: "Palantir", role: "Data integration, Ontology and governed AI" },
    { name: "Vixonix", role: "Methodology, build and delivery" },
    { name: "ServiceNow", role: "Workflows across IT, employees, customers and app creation" },
  ],
  list: [
    {
      name: "Palantir",
      role: "Data integration, Ontology and governed AI",
      summary:
        "Foundry and AIP are where we connect a client's scattered systems into one governed model of the business that agents and applications reason over.",
      capabilities: [
        "Ontology design: business objects, relationships and actions",
        "Workshop applications, including consumer-facing apps with secure, restricted access",
        "AIP agents grounded in governed context, with a human approving each action",
        "Live operational data from MongoDB Atlas, alongside ERP, CRM and legacy systems",
      ],
      powers: "Powers AI Studio (data and integration) and NeuralOrg (knowledge graph).",
      href: "/partners/palantir",
    },
    {
      name: "ServiceNow",
      role: "Workflows across IT, employees, customers and app creation",
      summary:
        "ServiceNow is where decisions become assigned, tracked, accountable work. We build and modernize workflows on the Now Platform and connect them to the intelligence coming out of Foundry.",
      capabilities: [
        "IT workflows: service management, operations and incident response",
        "Employee workflows: HR service delivery and onboarding",
        "Customer workflows: case management and service operations",
        "Creator workflows: low-code apps on App Engine",
      ],
      powers: "Powers NeuralOrg (workflow execution and governance) and AI Foundry (delivery).",
      href: "/partners/servicenow",
    },
  ] satisfies PartnerStory[],
};

export const outro = {
  title: "Start with seven questions.",
  body: "7 questions. Instant personalized report. No call needed.",
  primary: { label: "Take the readiness assessment", href: "/assessment" },
  secondary: { label: "Book a consultation", href: "/contact" },
};
