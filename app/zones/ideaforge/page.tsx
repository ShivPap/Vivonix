import type { Metadata } from "next";
import { ZonePageView } from "@/components/zones/ZonePageView";
import { zonePage } from "@/content/zonePages";

export const metadata: Metadata = {
  title: "IdeaForge",
  description: "Your creative engine: the structured environment where AI concepts are generated, refined, prototyped and evolved into solutions.",
};

export default function Page() {
  return <ZonePageView page={zonePage("ideaforge")} />;
}
