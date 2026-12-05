/**
 * Services and industries, from the client's original Velogic site (its Services and Industries
 * pages), adapted for Vixonix: Palantir, ServiceNow and MongoDB in place of the old partners, and
 * without the "zero platform licenses" and "no new infrastructure cost" claims (CLAUDE.md 7:
 * Palantir and ServiceNow are licensed platforms). Vixonix's own platform services (section 10,
 * item 4) follow the capability blocks. Every figure is CONFIRM: shown only when
 * flags.showUnconfirmedStats is true.
 */

export type Capability = {
  id: string;
  tab: string;
  title: string;
  summary: string;
  deliverables: string[];
  /** Optional detail shown with the block. */
  extra?:
    | { kind: "integration"; title: string; systems: string[]; hub: string }
    | { kind: "roadmap"; title: string; steps: { when: string; title: string; body: string }[] };
};

export const servicesPage = {
  title: "Services",
  heading: "AI capability blocks built to stack",
  intro: "Modular, outcome-mapped services you activate based on where you are in your AI journey.",
  capabilities: [
    {
      id: "launch",
      tab: "100-day AI",
      title: "100-day AI capability launch",
      summary:
        "From zero to live AI capability in 100 days, including custom SLMs trained to perform tasks like domain professionals.",
      deliverables: [
        "AI readiness assessment and launch plan in week one",
        "Custom SLM selection, fine-tuning and domain training",
        "Enterprise and consumer version configuration",
        "Integration with existing workflows and platforms",
        "Live deployment with monitoring and an iteration framework",
      ],
    },
    {
      id: "legacy",
      tab: "Legacy platform",
      title: "Legacy platform AI integration",
      summary:
        "Layer AI onto the platforms you already run. We make your existing systems intelligent, not obsolete.",
      deliverables: [
        "Legacy platform AI readiness audit",
        "API and event-driven AI trigger architecture",
        "Agentic workflow orchestration within existing systems",
        "Real-time data flow between legacy apps and AI, through Palantir Foundry and MongoDB Atlas",
        "An incremental migration path to AI-native architecture, in stages rather than one big move",
      ],
      extra: {
        kind: "integration",
        title: "Integration map",
        systems: ["ERP", "CRM", "ITSM (ServiceNow)", "Data warehouse"],
        hub: "Vixonix AI",
      },
    },
    {
      id: "agents",
      tab: "No-code agents",
      title: "No-code agents",
      summary:
        "Deploy test, DevOps and solution agents with no-code tooling, built on open foundations alongside your existing platforms.",
      deliverables: [
        "No-code agent builder for test, DevOps and operations",
        "Open foundations that work alongside your current platforms",
        "Agent orchestration and multi-agent coordination",
        "Automated CI/CD pipelines through agentic workflows",
        "Ongoing agent monitoring and improvement loops",
      ],
    },
    {
      id: "slm",
      tab: "Custom SLM",
      title: "Custom SLM training",
      summary:
        "Small language models trained on your domain data: expert performance at a fraction of the cost of large general models.",
      deliverables: [
        "Domain data curation and preparation pipeline",
        "SLM architecture selection and fine-tuning",
        "Enterprise and consumer version differentiation",
        "Model evaluation, red-teaming and safety testing",
        "Deployment, versioning and continuous retraining",
      ],
    },
    {
      id: "strategy",
      tab: "AI strategy",
      title: "AI strategy and roadmap",
      summary:
        "Define your AI operating model, build your roadmap, and align your organization to work with AI as a core capability.",
      deliverables: [
        "AI maturity baseline and opportunity mapping",
        "A three-horizon roadmap aligned to business priorities",
        "Operating model redesign for AI-native working",
        "Build, buy or partner decision framework",
        "Responsible AI governance and policy foundation",
      ],
      extra: {
        kind: "roadmap",
        title: "AI maturity roadmap",
        steps: [
          { when: "Now", title: "Assess and baseline", body: "Map AI maturity, data readiness and the top opportunities." },
          { when: "Months 1–2", title: "Strategy and operating model", body: "Define the AI roadmap, governance and org model." },
          { when: "Months 3–6", title: "Activate use cases", body: "Launch the highest-value use cases with clear metrics." },
          { when: "Months 6–12", title: "Scale and embed", body: "Scale AI across units and embed it in how you operate." },
        ],
      },
    },
    {
      id: "foundry",
      tab: "AI Foundry",
      title: "AI Foundry joint development",
      summary:
        "Co-develop, deploy and scale joint AI and ML solutions, with full MLOps, talent development and innovation research.",
      deliverables: [
        "Proof-of-concept and custom solution engineering",
        "Co-creation workshops with customers and partners",
        "MLOps: CI/CD, versioning and monitoring",
        "AI and ML skill development and knowledge transfer",
        "Collaborative research into emerging AI technologies",
      ],
    },
  ] satisfies Capability[],
  /** Vixonix's own platform services (CLAUDE.md 10, item 4; confirm with the client). */
  platform: {
    title: "Platform services",
    intro: "Workflow, security and risk services on the platforms your teams already use.",
    groups: [
      {
        title: "Workflows on ServiceNow",
        href: "/partners/servicenow",
        items: ["IT workflows", "Employee workflows", "Customer workflows", "Creator workflows"],
      },
      {
        title: "Security and risk",
        items: ["Enterprise security threat management", "Proactive vulnerability protection", "Strategic risk management"],
      },
      {
        title: "AI and data on Palantir",
        href: "/partners/palantir",
        items: ["AI-powered workflow assistant", "Smart workflow data network", "Customer engagement solutions"],
      },
    ],
  },
};

export type UseCase = { title: string; body: string; /** CONFIRM */ stat: string };
export type Industry = { name: string; cases: UseCase[] };

export const industriesPage = {
  title: "Industries",
  heading: "AI transformation across every industry",
  intro: "Vixonix adapts to the unique data, compliance and operational demands of each industry.",
  also: "We also work with insurance, the public sector and logistics.",
  industries: [
    {
      name: "Automotive",
      cases: [
        { title: "Predictive maintenance for fleets", body: "AI monitors vehicle telemetry in real time to predict failures before they happen, reducing downtime and repair costs.", stat: "40% reduction in unplanned downtime" },
        { title: "AI-powered supply chain optimization", body: "Demand forecasting and supplier risk monitoring keep production lines moving without costly delays.", stat: "30% inventory cost reduction" },
        { title: "Connected vehicle data platform", body: "Ingest, normalize and analyze telematics data at scale to power new services and improve vehicle performance.", stat: "Real-time insights across the entire fleet" },
      ],
    },
    {
      name: "Telecommunications",
      cases: [
        { title: "Network anomaly detection", body: "AI agents monitor network traffic around the clock and isolate faults before customers are affected.", stat: "60% faster fault resolution" },
        { title: "Churn prediction and retention", body: "Custom SLMs trained on subscriber behavior identify at-risk customers and trigger retention workflows.", stat: "−28% churn rate" },
        { title: "AI-native BSS/OSS automation", body: "Automate order management, provisioning and assurance workflows with agentic AI on your existing stack.", stat: "70% reduction in manual ops tickets" },
      ],
    },
    {
      name: "Healthcare",
      cases: [
        { title: "Clinical documentation AI", body: "Ambient AI captures and structures clinical notes in real time, freeing clinicians from administrative work.", stat: "2 hours saved per clinician per day" },
        { title: "Predictive patient risk scoring", body: "ML models analyze patient data to flag high-risk individuals before deterioration, enabling proactive care.", stat: "35% reduction in adverse events" },
        { title: "AI-powered prior authorization", body: "Automate prior authorization workflows with AI that understands clinical criteria and payer policies.", stat: "85% faster authorization turnaround" },
      ],
    },
    {
      name: "Law",
      cases: [
        { title: "Contract review and risk flagging", body: "Custom SLMs trained on legal text review contracts in minutes, flagging non-standard clauses and risk areas.", stat: "90% faster contract review" },
        { title: "Legal research automation", body: "AI agents search case law, statutes and precedents, surfacing the most relevant authorities for any matter.", stat: "10x faster legal research" },
        { title: "Matter intake and triage", body: "Automate client intake, conflict checking and initial triage with AI trained on your firm's processes.", stat: "60% reduction in intake time" },
      ],
    },
    {
      name: "Financials",
      cases: [
        { title: "Fraud detection agents", body: "Real-time monitoring of transactions flags anomalies and triggers investigation workflows.", stat: "85% faster fraud detection" },
        { title: "Autonomous financial reporting", body: "AI agents ingest, reconcile and draft financial reports, shortening the close cycle.", stat: "Month-end close 3x faster" },
        { title: "Investment research SLM", body: "A domain model trained on financial data surfaces insights and drafts research notes.", stat: "Analyst capacity doubled" },
      ],
    },
    {
      name: "Manufacturing",
      cases: [
        { title: "Quality inspection AI", body: "Computer vision detects defects on the production line in real time, at a scale manual inspection can't match.", stat: "99.2% defect detection rate" },
        { title: "Production scheduling optimization", body: "AI adjusts production schedules to demand signals, machine availability and material supply.", stat: "18% throughput improvement" },
        { title: "Digital twin integration", body: "Connect physical assets to AI-powered digital twins for real-time simulation, monitoring and optimization.", stat: "25% reduction in maintenance costs" },
      ],
    },
    {
      name: "Energy",
      cases: [
        { title: "Grid demand forecasting", body: "ML models predict energy demand accurately, enabling smarter dispatch and lower balancing costs.", stat: "Forecast accuracy +94%" },
        { title: "Renewable asset optimization", body: "AI tunes the operation of wind and solar assets to weather, grid signals and equipment state.", stat: "8% increase in energy yield" },
        { title: "ESG and emissions reporting automation", body: "Automated data collection and AI-structured reporting reduce the manual burden of ESG and regulatory compliance.", stat: "80% faster ESG reporting" },
      ],
    },
    {
      name: "Real estate",
      cases: [
        { title: "AI-powered property valuation", body: "ML models trained on transactions, market signals and property attributes deliver instant valuations.", stat: "Valuation accuracy within 2%" },
        { title: "Lease abstraction and management", body: "Custom SLMs extract key terms from leases automatically, cutting manual review and errors.", stat: "95% faster lease abstraction" },
        { title: "Tenant experience automation", body: "AI agents handle maintenance requests, communication and renewals, improving tenant satisfaction.", stat: "+40% tenant satisfaction score" },
      ],
    },
    {
      name: "Retail",
      cases: [
        { title: "Personalized recommendation engine", body: "Custom SLMs trained on purchase and browsing behavior deliver personalized product recommendations.", stat: "+34% conversion lift" },
        { title: "Demand forecasting and inventory AI", body: "AI predicts demand at SKU level across locations, reducing overstock, stockouts and wasted working capital.", stat: "30% reduction in stockouts" },
        { title: "AI-powered customer service agents", body: "Front-line AI agents handle returns, order queries and complaints end to end.", stat: "55% query deflection rate" },
      ],
    },
  ] satisfies Industry[],
};
