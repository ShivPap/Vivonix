import type { Metadata } from "next";
import { ZonePageView } from "@/components/zones/ZonePageView";
import { zonePage } from "@/content/zonePages";

export const metadata: Metadata = {
  title: "AI Studio",
  description: "The hands-on environment for building, training and deploying AI, from data preparation to SLM fine-tuning to production.",
};

export default function Page() {
  return <ZonePageView page={zonePage("ai-studio")} />;
}
