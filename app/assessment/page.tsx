import type { Metadata } from "next";
import { StubPage } from "@/components/layout/StubPage";

export const metadata: Metadata = { title: "AI readiness assessment" };

export default function Page() {
  return <StubPage id="assessment" />;
}
