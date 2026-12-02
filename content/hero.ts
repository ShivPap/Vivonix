export const hero = {
  headline: "Connect your data. Decide with AI. Get the work done.",
  subheadline:
    "Vixonix builds on Palantir Foundry and ServiceNow to connect your systems, put governed AI on live operational data, and turn every decision into work your teams actually complete, without ripping out what already works.",
  primary: { label: "Book a consultation", href: "/contact" },
  secondary: { label: "Take the readiness assessment", href: "/assessment" },
  skipLabel: "Skip intro",
  /** Section 5 captions. Hidden: flags.showHeroCaptions is false per the client. */
  captions: [
    "Your systems live in a dozen places.",
    "Vixonix connects them into one model of your business.",
    "Live data keeps it current.",
    "And every decision becomes work that gets done.",
  ],
} as const;
