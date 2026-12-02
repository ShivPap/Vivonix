import type { Metadata } from "next";
import { ZonesView } from "@/components/zones/ZonesView";

export const metadata: Metadata = { title: "Zones and the 100-day journey" };

export default function Page() {
  return <ZonesView />;
}
