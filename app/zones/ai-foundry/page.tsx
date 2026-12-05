import type { Metadata } from "next";
import { ZonePageView } from "@/components/zones/ZonePageView";
import { zonePage } from "@/content/zonePages";

export const metadata: Metadata = {
  title: "AI Foundry",
  description: "The partner-driven engine for co-developing, deploying and scaling AI solutions, with MLOps, talent development and research built in.",
};

export default function Page() {
  return <ZonePageView page={zonePage("ai-foundry")} />;
}
