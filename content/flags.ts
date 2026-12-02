/**
 * Feature flags for content that still needs client sign-off (CLAUDE.md sections 8 and 10).
 */
export const flags = {
  /** Every statistic marked CONFIRM stays hidden until Vixonix verifies it. */
  showUnconfirmedStats: false,
  /** Hero stage captions (section 5). The client chose not to use them. */
  showHeroCaptions: false,
} as const;
