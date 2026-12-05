/**
 * Feature flags for content that still needs client sign-off (CLAUDE.md sections 8 and 10).
 */
export const flags = {
  /** Every statistic marked CONFIRM stays hidden until Vixonix verifies it. */
  showUnconfirmedStats: false,
  /** Hero stage captions (section 5). The client chose not to use them. */
  showHeroCaptions: false,
  /**
   * What happens at each zone on the home page:
   * "models"    the landmark building itself shapeshifts into the zone's sculpture (current);
   * "particles" a particle diagram rises from the landmark (the earlier version, kept as a
   *             checkpoint; also saved in git as the tag checkpoint-particle-diagrams).
   */
  zoneVisual: "models" as "models" | "particles",
} as const;
