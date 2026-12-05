import type { Metadata } from "next";
import { ZonePageView } from "@/components/zones/ZonePageView";
import { zonePage } from "@/content/zonePages";

export const metadata: Metadata = {
  title: "NeuralOrg",
  description: "NeuralOrg connects people, processes, knowledge and AI into one organizational intelligence, so your business doesn't just use AI, it thinks with it.",
};

export default function Page() {
  return <ZonePageView page={zonePage("neuralorg")} />;
}
