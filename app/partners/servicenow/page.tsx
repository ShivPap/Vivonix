import type { Metadata } from "next";
import { PartnerDetail } from "@/components/partners/PartnerViews";
import { partnerPages } from "@/content/partnerPages";

export const metadata: Metadata = { title: "ServiceNow" };

export default function Page() {
  return <PartnerDetail page={partnerPages.servicenow} />;
}
