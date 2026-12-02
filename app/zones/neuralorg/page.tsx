import type { Metadata } from "next";
import { StubPage } from "@/components/layout/StubPage";

export const metadata: Metadata = { title: "NeuralOrg" };

export default function Page() {
  return <StubPage id="neuralorg" />;
}
