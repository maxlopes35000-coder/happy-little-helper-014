import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { MarketCompare } from "../components/market/MarketCompare";

export const Route = createFileRoute("/radar")({
  component: RadarPage,
});

function RadarPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] p-6 sm:p-8">
        <PageHeader
          eyebrow="GLOBAL MARKET RADAR"
          title="Opportunity Intelligence"
          description="Market opportunities will distinguish observed sources, NINJA estimates and demo data."
        />

        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <ModuleBoard
            actionLabel="Enable layer"
            items={[
              {
                name: "Opportunity scoring",
                detail: "Scoring contract and explainability foundation.",
                status: "ready",
              },
              {
                name: "Market signals",
                detail: "Requires authorized data sources.",
                status: "pending",
              },
              {
                name: "Global visualization",
                detail: "Visualization shell prepared for real geographic signals.",
                status: "pending",
              },
            ]}
          />
          <RunPanel
            title="Radar readiness"
            description="Checks local module readiness while external market sources remain unconfigured."
          />
        </div>

        <div className="mt-6">
          <MarketCompare />
        </div>
      </div>
    </AppShell>
  );
}