import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { CommandPalette } from "../components/ui/CommandPalette";
import { PageHeader } from "../components/ui/PageHeader";
import { commandCenterService } from "../services/command-center-service";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Database,
  Radar,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";

export const Route = createFileRoute("/")({ component: Index });

const modules = [
  ["NINJA TRACK", "Event architecture and tracking signals", "/track", Activity],
  ["NINJA DATA", "Ingestion, validation and normalization", "/data", Database],
  ["ATTRIBUTION", "Journey and credit foundation", "/campaigns", Target],
  ["INTELLIGENCE", "Analysis, diagnosis and recommendations", "/intelligence", BrainCircuit],
  ["MARKET RADAR", "Opportunity and market intelligence", "/radar", Radar],
] as const;

function Index() {
  const metrics = commandCenterService.getMetrics();

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] p-6 sm:p-8">
        <div className="mb-5 flex justify-end">
          <CommandPalette />
        </div>

        <PageHeader
          eyebrow="NINJA PROMAX — EXECUTIVE INTELLIGENCE"
          title="Command Center"
          description="The operational command layer connecting tracking, data, attribution, intelligence and action."
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <div
              key={metric.id}
              className="rounded-xl border border-white/10 bg-black/30 p-5 backdrop-blur"
            >
              <p className="text-xs uppercase tracking-[.14em] text-slate-500">
                {metric.label}
              </p>
              <p className="mt-4 text-lg font-semibold text-white">{metric.value}</p>
              <p className="mt-2 text-xs text-red-300">{metric.status}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
          <div className="rounded-2xl border border-red-400/15 bg-gradient-to-br from-red-500/[.08] via-black/30 to-black/30 p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs tracking-[.18em] text-red-300">NINJA CORE SIGNAL</p>
                <h2 className="mt-3 text-2xl font-semibold">Platform architecture online</h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
                  The command layer is being assembled around the platform flow:
                  Tracking → Data → Attribution → Analytics → Intelligence → AI → Action → Results.
                </p>
              </div>
              <ShieldCheck className="text-red-300" size={28} />
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                ["CORE FOUNDATION", "READY"],
                ["MODULE ROUTES", "ACTIVE"],
                ["PROVIDER BOUNDARIES", "ISOLATED"],
              ].map(([label, value]) => (
                <div key={label} className="border-l border-red-400/30 pl-3">
                  <p className="text-[10px] tracking-[.14em] text-slate-500">{label}</p>
                  <p className="mt-2 text-sm text-white">{value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="text-red-300" />
              <div>
                <h3 className="font-semibold">Data integrity</h3>
                <p className="text-xs text-slate-500">Source classification required</p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {[
                ["Observed data", "Verified when connected", "text-emerald-300"],
                ["NINJA estimate", "Must be labeled", "text-amber-300"],
                ["Demo data", "Must be labeled", "text-amber-300"],
              ].map(([label, value, color]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-white/8 pb-3"
                >
                  <span className="text-sm text-slate-300">{label}</span>
                  <span className={color}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {modules.map(([name, description, to, Icon]) => (
            <Link
              key={name}
              to={to}
              className="group rounded-xl border border-white/10 bg-black/25 p-5 transition hover:border-red-400/35 hover:bg-red-500/[.04]"
            >
              <Icon className="text-red-300" size={20} />
              <h3 className="mt-4 font-semibold text-white">{name}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
              <span className="mt-5 flex items-center gap-2 text-xs text-red-300">
                Open module <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
