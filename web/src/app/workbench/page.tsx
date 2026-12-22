import { PageIntro } from "@/components/PageIntro";
import { IncidentView } from "@/components/samples/IncidentView";
import { getSamples } from "@/lib/samples";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Incident walkthrough",
  description: "Open three sample alerts, see the evidence, and work through what to check next.",
};

export default function WorkbenchPage() {
  return (
    <div className="site-container page-body">
      <PageIntro
        title="What an analyst sees"
        description="Three alerts that BLUSOC would open in DFIR-IRIS, with the evidence behind them and the first things to check. The events are made up."
        breadcrumb="Incident walkthrough"
        status="Sample alerts"
      />
      <IncidentView samples={getSamples()} />
    </div>
  );
}
