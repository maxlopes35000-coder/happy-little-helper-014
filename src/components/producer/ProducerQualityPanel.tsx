import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clapperboard, FileCheck2, ShieldAlert } from "lucide-react";
import type { Blocks } from "@/services/offer-plan";
import type { KitDoc } from "@/services/deliverable-kit";
import {
  CREATIVE_BLUEPRINTS, EXPORT_FORMATS, buildCreativeScript, evaluateDeliverableQuality, evaluateOfferQuality,
} from "@/services/producer-hooks";

function statusTone(status: "VERDE" | "AMARELO" | "VERMELHO") {
  if (status === "VERDE") return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
  if (status === "AMARELO") return "border-amber-500/40 bg-amber-500/10 text-amber-200";
  return "border-destructive/50 bg-destructive/10 text-destructive";
}

export function OfferQualityBanner({ blocks }: { blocks: Blocks }) {
  const audit = useMemo(() => evaluateOfferQuality(blocks), [blocks]);
  return (
    <section aria-label="Avaliação de qualidade da oferta" className="mt-4 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {audit.status === "VERDE" ? <CheckCircle2 className="size-4 text-emerald-400" /> : audit.blockedByClaims ? <ShieldAlert className="size-4 text-destructive" /> : <AlertTriangle className="size-4 text-amber-400" />}
          <h2 className="text-sm font-semibold text-foreground">Avaliação automática da oferta</h2>
        </div>
        <span className={`rounded border px-2 py-0.5 text-xs font-medium ${statusTone(audit.status)}`}>
          {audit.status} · {audit.score}/100
        </span>
      </div>
      {audit.problems.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-destructive">
          {audit.problems.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      )}
      {audit.suggestions.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          {audit.suggestions.map((s, i) => <li key={i}>{s}</li>)}
        </ul>
      )}
    </section>
  );
}

export function DeliverableQualityBanner({ doc, promiseText }: { doc: KitDoc; promiseText: string }) {
  const audit = useMemo(() => evaluateDeliverableQuality(doc, promiseText), [doc, promiseText]);
  return (
    <section aria-label="Qualidade do entregável e formatos disponíveis" className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCheck2 className="size-4 text-producer-kit" />
          <h2 className="text-sm font-semibold text-foreground">Revisão de profundidade e exportação</h2>
        </div>
        <span className={`rounded border px-2 py-0.5 text-xs font-medium ${statusTone(audit.status)}`}>
          {audit.status} · {audit.score}/100
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded border border-border bg-background p-2">Profundidade: <strong>{audit.dimensions.depth}/25</strong></div>
        <div className="rounded border border-border bg-background p-2">Clareza: <strong>{audit.dimensions.clarity}/25</strong></div>
        <div className="rounded border border-border bg-background p-2">Originalidade: <strong>{audit.dimensions.originality}/25</strong></div>
        <div className="rounded border border-border bg-background p-2">Consistência: <strong>{audit.dimensions.consistency}/25</strong></div>
      </div>
      {audit.problems.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-xs text-destructive">
          {audit.problems.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      )}
      <div className="border-t border-border pt-2">
        <p className="text-xs font-medium text-foreground">Formatos de exportação reais:</p>
        <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
          {EXPORT_FORMATS.map((f) => (
            <span key={f.id} className={`rounded border px-2 py-1 ${f.available ? "border-emerald-500/40 text-emerald-300" : "border-border text-muted-foreground"}`} title={f.note}>
              {f.label}: {f.available ? "Disponível" : "Planejado"}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CreativeBlueprintsPanel({ offerName, blocks }: { offerName: string; blocks: Blocks }) {
  const [selectedId, setSelectedId] = useState<string>(CREATIVE_BLUEPRINTS[0]?.id ?? "video-curto");
  const script = useMemo(() => buildCreativeScript(selectedId, offerName, blocks), [selectedId, offerName, blocks]);

  return (
    <section aria-label="Estruturas profissionais de criativos" className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Clapperboard className="size-4 text-producer-creative" />Estruturas de roteiro ({CREATIVE_BLUEPRINTS.length} formatos)
        </h2>
        <span className="text-[11px] text-muted-foreground">{script.blueprint.channelHint}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {CREATIVE_BLUEPRINTS.map((bp) => (
          <button key={bp.id} type="button" onClick={() => setSelectedId(bp.id)} className={`rounded-md border px-2.5 py-1 text-xs ${selectedId === bp.id ? "border-producer-creative bg-producer-creative/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>
            {bp.label}
          </button>
        ))}
      </div>
      <ol className="space-y-1.5 rounded-md border border-border bg-background p-3 text-xs">
        {script.steps.map((s) => (
          <li key={s.step}><strong className="text-foreground">{s.step}:</strong> <span className="text-muted-foreground">{s.text}</span></li>
        ))}
      </ol>
      <p className="text-[11px] text-muted-foreground">{script.notice}</p>
    </section>
  );
}