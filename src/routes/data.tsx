import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
export const Route=createFileRoute("/data")({component:DataPage});
function DataPage(){return <AppShell><div className="mx-auto max-w-[1600px] p-6 sm:p-8"><PageHeader eyebrow="NINJA DATA" title="Data & API" description="Ingestion, validation, normalization and future API infrastructure."/><div className="rounded-2xl border border-white/10 bg-white/[.025] p-8 text-sm text-slate-400">Module foundation initialized. Functional providers and real data connections will be added in subsequent implementation stages.</div></div></AppShell>}