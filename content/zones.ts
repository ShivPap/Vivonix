/** Zone overview (CLAUDE.md section 8). Order matters: each zone feeds the next. */
export type Zone = {
  slug: string;
  name: string;
  tagline: string;
  sentence: string;
  href: string;
};

export const zones: Zone[] = [
  {
    slug: "ideaforge",
    name: "IdeaForge",
    tagline: "Explore. Design. Experiment.",
    sentence: "Where AI concepts are generated, refined and turned into working prototypes.",
    href: "/zones/ideaforge",
  },
  {
    slug: "ai-studio",
    name: "AI Studio",
    tagline: "Build. Train. Deploy.",
    sentence: "The hands-on environment for data pipelines, model training and deployment.",
    href: "/zones/ai-studio",
  },
  {
    slug: "ai-foundry",
    name: "AI Foundry",
    tagline: "Partner. Scale. Lead.",
    sentence: "Joint development, MLOps and enterprise-grade AI delivery.",
    href: "/zones/ai-foundry",
  },
  {
    slug: "neuralorg",
    name: "NeuralOrg",
    tagline: "Connect. Govern. Evolve.",
    sentence:
      "The intelligent organizational nervous system connecting people, process, knowledge and AI.",
    href: "/zones/neuralorg",
  },
];

export const zonesIntro = {
  heading: "Four zones, one connected city",
  body: "Every district hands its work to the next, from first idea to an organization that runs on AI.",
};
