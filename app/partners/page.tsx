import type { Metadata } from "next";
import { PartnersOverview } from "@/components/partners/PartnerViews";

export const metadata: Metadata = { title: "Partners" };

export default function Page() {
  return <PartnersOverview />;
}
