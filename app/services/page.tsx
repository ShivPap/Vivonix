import type { Metadata } from "next";
import { StubPage } from "@/components/layout/StubPage";

export const metadata: Metadata = { title: "Services" };

export default function Page() {
  return <StubPage id="services" />;
}
