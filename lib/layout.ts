/** Narrow screens pull the floating fragments inward so they stay in view. */
export const scatterScaleX = (aspect: number) => Math.min(1, Math.max(0.42, aspect / 1.5));
