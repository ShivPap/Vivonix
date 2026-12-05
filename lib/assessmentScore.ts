import { barrierAdvice, goalAdvice } from "@/content/assessment";
import { journey } from "@/content/story";
import { zonePages } from "@/content/zonePages";

/**
 * Turns the assessment answers (option indexes) into the report: a readiness score, where to
 * start, and the first stage of the 100-day journey. Runs entirely in the browser.
 */
export type Answers = { stage: number; data: number; legacy: number; goal: number; barrier: number; organization: number };

export function scoreAssessment(a: Answers) {
  // Three measures, 0..100 each: how far along with AI, how ready the data is, and how
  // flexible the existing systems are (legacy impact runs from "severely" to "not at all").
  const maturity = Math.round((a.stage / 3) * 100);
  const dataReady = Math.round((a.data / 3) * 100);
  const flexibility = Math.round((a.legacy / 3) * 100);
  const overall = Math.round(maturity * 0.4 + dataReady * 0.35 + flexibility * 0.25);
  const level = overall < 35 ? "Getting started" : overall < 70 ? "Building momentum" : "Ready to scale";

  // Where to start follows the AI journey stage, but never past the data foundation:
  // with fragmented or developing data, the first job is in AI Studio.
  const byStage = [0, 1, 2, 3][a.stage];
  let zone = byStage;
  let because = [
    "You are exploring what AI could do, so the first step is shaping and prioritizing the ideas worth building.",
    "You are running pilots, so the next step is building them properly on connected data, ready for production.",
    "AI is live in places, so the next step is scaling it with MLOps, delivery capacity and a skilled team.",
    "AI is active across functions, so the next step is connecting it to how the organization decides and works.",
  ][a.stage];
  if (a.data <= 1 && zone > 1) {
    zone = 1;
    because = "Your data is not yet connected and reliable enough to scale on, so the first job is the data foundation.";
  } else if (a.legacy === 0 && zone === 0) {
    because += " Legacy systems are your biggest bottleneck, so connecting them comes straight after.";
  }

  // The matching first stage of the 100-day journey.
  const stageForZone = [0, 1, 3, 4][zone];
  const firstStage = journey.stages[stageForZone];

  return {
    overall,
    level,
    measures: [
      { label: "AI maturity", value: maturity },
      { label: "Data readiness", value: dataReady },
      { label: "Legacy flexibility", value: flexibility },
    ],
    zone: zonePages[zone],
    because,
    firstStage,
    goal: goalAdvice[a.goal],
    barrier: barrierAdvice[a.barrier],
  };
}
