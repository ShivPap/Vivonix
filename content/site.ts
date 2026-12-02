export type NavItem = { label: string; href: string };

export const site = {
  name: "Vixonix",
  legalName: "Vixonix Consulting Inc.",
  description:
    "Vixonix builds on Palantir Foundry and ServiceNow to connect your systems, put governed AI on live operational data, and turn every decision into work your teams complete.",
  email: "info@vixonix.ca",
  city: "Toronto, Ontario",
  primaryNav: [
    { label: "Zones", href: "/zones" },
    { label: "Services", href: "/services" },
    { label: "Industries", href: "/industries" },
    { label: "Partners", href: "/partners" },
    { label: "About", href: "/about" },
  ] satisfies NavItem[],
  cta: { label: "Book a consultation", href: "/contact" },
  footerNav: [
    {
      heading: "Zones",
      items: [
        { label: "IdeaForge", href: "/zones/ideaforge" },
        { label: "AI Studio", href: "/zones/ai-studio" },
        { label: "AI Foundry", href: "/zones/ai-foundry" },
        { label: "NeuralOrg", href: "/zones/neuralorg" },
      ],
    },
    {
      heading: "Partners",
      items: [
        { label: "Palantir", href: "/partners/palantir" },
        { label: "ServiceNow", href: "/partners/servicenow" },
      ],
    },
    {
      heading: "Company",
      items: [
        { label: "Services", href: "/services" },
        { label: "Industries", href: "/industries" },
        { label: "Readiness assessment", href: "/assessment" },
        { label: "About", href: "/about" },
        { label: "Contact", href: "/contact" },
      ],
    },
  ] satisfies { heading: string; items: NavItem[] }[],
} as const;
