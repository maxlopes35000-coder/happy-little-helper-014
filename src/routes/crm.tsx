import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
export const Route=createFileRoute("/crm")({component:CrmPage});
function CrmPage(){return <AppShell><div className="mx-auto max-w-[1600px] p-6 sm:p-8"><PageHeader eyebrow="NINJA CRM" title="Customer 360 & Funnels" description="Customer journey and funnel analysis foundation."/><div className="rounded-2xl border border-white/10 bg-white/[.025] p-8 text-sm text-slate-400">Module foundation initialized. Functional providers and real data connections will be added in subsequent implementation stages.</div></div></AppShell>}