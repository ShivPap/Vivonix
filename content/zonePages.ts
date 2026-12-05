/**
 * Zone pages (CLAUDE.md section 8). Copy follows the spec; statistics marked CONFIRM are only
 * shown when flags.showUnconfirmedStats is true. "AI Foundry" is kept until the client decides
 * on the name (section 10, item 2).
 */
export type Capability = {
  title: string;
  /** One-sentence summary (from the original Velogic zone page). */
  summary: string;
  items: string[];
  /** CONFIRM: hidden unless flags.showUnconfirmedStats. */
  stat?: string;
  /** A sentence that follows the list, where the spec gives one. */
  note?: string;
};

export type Sequence = {
  title: string;
  intro?: string;
  steps: { title: string; body: string }[];
};

export type ZonePage = {
  slug: "ideaforge" | "ai-studio" | "ai-foundry" | "neuralorg";
  index: number;
  name: string;
  tagline: string;
  /** Velogic's headline line for the zone. */
  headline: string;
  intro: string;
  /** Velogic's call to action for the zone. */
  cta: { label: string; href: string };
  /** Heading over the capabilities (Velogic: "Four pillars of innovation", ...). */
  capabilitiesTitle: string;
  capabilities: Capability[];
  /** A numbered sequence: IdeaForge's journey, AI Studio's SLM pipeline. */
  sequence?: Sequence;
  /** AI Foundry's teams. */
  structure?: { title: string; intro?: string; units: { title: string; body: string }[]; note?: string };
  /** AI Studio's SLM vs general LLM comparison (every figure is CONFIRM). */
  comparison?: { title: string; rows: { label: string; value: string }[] };
  /** Partner platforms behind this zone (CLAUDE.md 9, "Powers"). */
  builtOn?: { name: string; href: string; what: string }[];
};

export const zonePages: ZonePage[] = [
  {
    slug: "ideaforge",
    index: 0,
    name: "IdeaForge",
    tagline: "Explore. Design. Experiment.",
    headline: "Where AI ideas become reality",
    intro:
      "Your creative engine: the structured environment where AI concepts are generated, refined, prototyped and evolved into solutions.",
    cta: { label: "Start ideating", href: "/contact" },
    capabilitiesTitle: "Four pillars of innovation",
    capabilities: [
      {
        title: "Explore and ideate",
        summary: "Generate AI solution concepts using structured frameworks before committing to a build.",
        items: [
          "AI-assisted concept workshops",
          "Opportunity scoring against business priorities",
          "Feasibility mapping against your data and tech stack, including your Palantir, ServiceNow and MongoDB footprint",
          "Stakeholder alignment",
        ],
        stat: "8–12 opportunities per session",
      },
      {
        title: "Design and develop",
        summary: "Co-create and prototype AI solutions, moving from concept to working prototype in days.",
        items: [
          "Collaborative design sprints",
          "Rapid prototyping in a sandbox",
          "Feedback loops with real users",
          "Handoff-ready specs for AI Studio",
        ],
        stat: "4x faster from concept to prototype",
      },
      {
        title: "Experiment and innovate",
        summary: "Explore new AI technologies in a safe sandbox, without risk to production.",
        items: [
          "Isolated sandboxes",
          "Access to the latest models and APIs",
          "A/B testing for AI concepts",
          "Fully logged experimentation",
        ],
        stat: "91% POC success rate",
      },
      {
        title: "Foster knowledge",
        summary: "Share insights and build a community of AI innovators across your organization.",
        items: [
          "A shared knowledge base",
          "Innovation challenges and hackathons",
          "AI literacy for non-technical staff",
          "Office hours",
        ],
        stat: "+72% team AI literacy after 90 days",
      },
    ],
    sequence: {
      title: "From spark to prototype",
      intro: "The IdeaForge journey.",
      steps: [
        { title: "AI concept workshop", body: "Structured ideation surfaces the highest-impact AI opportunities for your business." },
        { title: "Feasibility and prioritization", body: "Each concept is scored on impact, feasibility and data readiness. The best move to rapid prototyping." },
        { title: "Rapid prototype", body: "Working prototypes are built in the sandbox, tested, iterated and validated before handoff to AI Studio." },
      ],
    },
  },
  {
    slug: "ai-studio",
    index: 1,
    name: "AI Studio",
    tagline: "Build. Train. Deploy.",
    headline: "Where AI models come to life",
    intro:
      "The hands-on environment for building, training and deploying AI, from data preparation to SLM fine-tuning to production.",
    cta: { label: "Start building", href: "/contact" },
    capabilitiesTitle: "Everything you need to build AI",
    capabilities: [
      {
        title: "Model development",
        summary: "Train, fine-tune and evaluate AI models, including custom SLMs on your domain data.",
        items: [
          "Data pipelines and preprocessing",
          "SLM and LLM fine-tuning on domain data",
          "Evaluation dashboards for accuracy, latency and cost",
          "Built-in red-teaming",
        ],
        stat: "94% task accuracy",
      },
      {
        title: "Pre-trained models and APIs",
        summary: "Use leading models and APIs from major providers, without building from scratch.",
        items: [
          "One API layer across major providers",
          "Routing by task and cost",
          "Prompt libraries and versioning",
          "Usage controls",
        ],
        stat: "−87% inference cost",
      },
      {
        title: "Data and integration",
        summary: "Connect and prepare your data, so models get the quality inputs they need.",
        items: [
          "Source systems connected through Palantir Foundry pipelines",
          "The business modelled in the Ontology",
          "Live operational data served from MongoDB Atlas",
          "Lineage from source to model, and data quality scoring",
        ],
        stat: "91% data quality improvement",
      },
      {
        title: "Deploy and manage",
        summary: "Deploy to cloud or on-premise, monitor performance, manage versions and keep improving.",
        items: [
          "Deploy to AWS, Azure, GCP or on-prem",
          "Versioning and rollback",
          "Live monitoring",
          "Retraining on drift",
        ],
        note: "Workshop applications, including consumer-facing apps with restricted access, ship from here.",
        stat: "99.4% uptime",
      },
    ],
    sequence: {
      title: "From raw data to expert model",
      intro: "The SLM training pipeline.",
      steps: [
        { title: "Data ingestion and preparation", body: "Raw data is ingested, cleaned and structured. Quality scoring finds gaps before training begins." },
        { title: "Model selection and architecture", body: "The right SLM architecture is chosen for the use case, data volume, latency needs and privacy constraints." },
        { title: "Fine-tuning and evaluation", body: "Domain fine-tuning with continuous evaluation against accuracy, safety and performance benchmarks." },
        { title: "Production deployment", body: "Deployed with monitoring, version control and automated retraining pipelines." },
      ],
    },
    comparison: {
      title: "Why custom beats generic",
      rows: [
        { label: "Domain accuracy", value: "+28%" },
        { label: "Cost", value: "−87%" },
        { label: "Latency", value: "−74%" },
        { label: "Data privacy compliance", value: "100%" },
      ],
    },
    builtOn: [{ name: "Palantir", href: "/partners/palantir", what: "data and integration" }],
  },
  {
    slug: "ai-foundry",
    index: 2,
    name: "AI Foundry",
    tagline: "Partner. Scale. Lead.",
    headline: "Where enterprise AI gets forged",
    intro:
      "The partner-driven engine for co-developing, deploying and scaling AI solutions, with MLOps, talent development and research built in.",
    cta: { label: "Engage the Foundry", href: "/contact" },
    capabilitiesTitle: "Five ways we work together",
    capabilities: [
      {
        title: "Joint solution development",
        summary: "Co-develop custom AI and ML solutions, from rapid POCs to production-ready systems.",
        items: [
          "Embedded Vixonix engineers",
          "A first working demo in 2 weeks",
          "Custom enterprise integration",
          "Co-creation workshops",
        ],
        stat: "93% POC to production",
      },
      {
        title: "AI strategy and consulting",
        summary: "Build your AI roadmap, data strategy and model selection framework.",
        items: [
          "Maturity assessment",
          "A three-horizon roadmap",
          "Data strategy and governance",
          "A build, buy or partner framework",
        ],
        stat: "96% executive buy-in",
      },
      {
        title: "MLOps and deployment",
        summary: "Full MLOps: CI/CD, versioning, automated testing, monitoring and ongoing maintenance.",
        items: ["CI/CD for models", "Experiment tracking", "Drift detection", "SLA-backed monitoring"],
        stat: "99.4% uptime SLA",
      },
      {
        title: "Talent development",
        summary: "Structured upskilling, knowledge transfer and mentorship, so your team grows with the platform.",
        items: [
          "Role-based learning paths",
          "Hands-on labs",
          "Mentorship",
          "Certification programs, including Palantir and ServiceNow certification paths",
        ],
        stat: "85% upskill completion",
      },
      {
        title: "Research and innovation",
        summary: "Stay ahead with joint research into emerging AI technologies.",
        items: ["A research pipeline", "Early access to new model architectures", "Quarterly roadmap reviews"],
        stat: "Partner NPS 89/100",
      },
    ],
    structure: {
      title: "How the Foundry is organized",
      intro: "The enterprise AI delivery engine.",
      units: [
        { title: "Solution Engineering", body: "POC to production." },
        { title: "MLOps and DevOps", body: "Deploy and monitor." },
        { title: "Talent and Research", body: "Grow and innovate." },
      ],
      note: "Supported by the Palantir and ServiceNow partnerships.",
    },
    builtOn: [{ name: "ServiceNow", href: "/partners/servicenow", what: "delivery" }],
  },
  {
    slug: "neuralorg",
    index: 3,
    name: "NeuralOrg",
    tagline: "Connect. Govern. Evolve.",
    headline: "The intelligent organizational nervous system",
    intro:
      "NeuralOrg connects people, processes, knowledge and AI into one organizational intelligence, so your business doesn't just use AI, it thinks with it.",
    cta: { label: "Activate NeuralOrg", href: "/contact" },
    capabilitiesTitle: "AI that thinks with your organization",
    capabilities: [
      {
        title: "Organizational intelligence",
        summary: "AI maps your org structure, decision flows and knowledge networks.",
        items: ["Org mapping", "Decision flow and bottleneck analysis", "Expertise location", "Health scoring"],
        stat: "3.2x decision speed",
      },
      {
        title: "Knowledge graph",
        summary: "Connects institutional knowledge, processes, people and AI outputs into a living, queryable graph.",
        items: [
          "Built on the Palantir Ontology: business objects, relationships and actions, queryable across the organization",
          "Automated knowledge capture",
          "Gap detection",
          "Expertise retention",
        ],
        stat: "−65% knowledge loss",
      },
      {
        title: "AI governance",
        summary: "Responsible AI controls, audit trails and guardrails embedded at the organizational level.",
        items: [
          "Policy enforcement across models and agents",
          "A full audit trail for every AI-assisted decision",
          "Human approval on actions",
          "Bias monitoring",
          "Compliance mapping (GDPR, ISO 42001)",
        ],
        stat: "99% compliance",
      },
      {
        title: "Decision support",
        summary: "Real-time intelligence brings the right information to the right people at the right moment.",
        items: ["Context-aware briefings", "Scenario analysis", "Risk flagging with evidence", "Outcome tracking"],
      },
      {
        title: "Workflow execution",
        summary: "Decisions become tracked work in the systems your teams already use.",
        items: [
          "Decisions become ServiceNow work items: incidents, cases, tasks and approvals",
          "Routed to the right team",
          "Tracked to completion",
        ],
      },
      {
        title: "Cross-zone integration",
        summary: "The connective layer across all four Vixonix zones.",
        items: [
          "Bi-directional flows between zones",
          "Unified identity and access",
          "A shared ontology",
          "Cross-zone ROI dashboards",
        ],
      },
    ],
    structure: {
      title: "How the nervous system is wired",
      intro: "NeuralOrg is the organizational AI nervous system, in four layers.",
      units: [
        { title: "Knowledge layer", body: "Graph and memory." },
        { title: "Decision layer", body: "Intelligence and support." },
        { title: "Governance layer", body: "Policy and audit." },
        { title: "Integration layer", body: "All zones and apps." },
      ],
    },
    builtOn: [
      { name: "Palantir", href: "/partners/palantir", what: "the knowledge graph" },
      { name: "ServiceNow", href: "/partners/servicenow", what: "workflow execution and governance" },
    ],
  },
];

export const zonePage = (slug: ZonePage["slug"]) => zonePages.find((z) => z.slug === slug)!;
