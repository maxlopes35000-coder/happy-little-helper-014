import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, FolderPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import {
  CREATIVE_ASPECT_SPECS,
  type CreativeAspectRatio,
  type CreativeFormat,
  type FunnelStage,
} from "@/services/creative-formats-20";
import { CREATIVE_FORMATS_ALL, formatLibraryOf } from "@/services/creative-formats-library";
import { generateCreativePromptPackage, type ProductContext } from "@/services/creative-offer-engine";
import { EMPTY_DOC } from "@/services/image-doc";

export function CreativePromptPanel({
  projectId,
  ctx,
  selectedFormat,
  onSelectFormat,
}: {
  projectId: string;
  ctx: ProductContext;
  selectedFormat: CreativeFormat;
  onSelectFormat: (f: CreativeFormat) => void;
}) {
  const [ratio, setRatio] = useState<CreativeAspectRatio>(selectedFormat.recommendedRatios[0] ?? "4:5");
  const [stage, setStage] = useState<FunnelStage>(selectedFormat.funnelStages[0] ?? "TOPO");
  const [textMode, setTextMode] = useState<"sem_texto_para_editor" | "com_texto_curto">("sem_texto_para_editor");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const pkg = useMemo(
    () =>
      generateCreativePromptPackage(ctx, selectedFormat, {
        ratio,
        funnelStage: stage,
        textInImageMode: textMode,
      }),
    [ctx, selectedFormat, ratio, stage, textMode],
  );

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(pkg.fullVisualPrompt);
      setCopied(true);
      toast.success("Prompt visual copiado.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Não foi possível copiar automaticamente. Selecione o texto manualmente.");
    }
  };

  const saveToVault = async () => {
    setSaving(true);
    try {
      const payload = {
        project_id: projectId,
        kind: "image",
        name: `${ctx.name} — #${selectedFormat.number} ${selectedFormat.shortName}`.slice(0, 120),
        aspect: ratio,
        format: selectedFormat.id,
        hook: pkg.headline.slice(0, 120),
        preset: selectedFormat.shortName.slice(0, 80),
        status: "draft",
        timeline: {
          ...EMPTY_DOC,
          creativeIntelligence: {
            formatId: selectedFormat.id,
            formatNumber: selectedFormat.number,
            funnelStage: stage,
            headline: pkg.headline,
            artCopy: pkg.artCopy,
            fullVisualPrompt: pkg.fullVisualPrompt,
            abVariations: pkg.abVariations,
            textInImageMode: textMode,
            originSeal: pkg.originSeal,
          },
        } as unknown as Json,
      };
      const { error } = await supabase.from("creator_projects").insert(payload);
      if (error) throw error;
      toast.success("Versão salva no Cofre de Criativos (Projetos).");
    } catch {
      toast.error("Não foi possível salvar no Cofre de Criativos. Verifique sua permissão no projeto.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Controles */}
      <section className="grid gap-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-xs text-slate-400">
          <span>Formato (43 fichas: 20 validados + 23 estratégicas)</span>
          <select
            value={selectedFormat.id}
            onChange={(e) => {
              const found = CREATIVE_FORMATS_ALL.find((f) => f.id === e.target.value);
              if (found) onSelectFormat(found);
            }}
            className="h-11 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white"
          >
            {CREATIVE_FORMATS_ALL.map((f) => (
              <option key={f.id} value={f.id}>
                #{String(f.number).padStart(2, "0")} — {f.name}
                {formatLibraryOf(f) === "ESTRATEGICA" ? " (hipótese)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs text-slate-400">
          <span>Proporção recomendada</span>
          <select
            value={ratio}
            onChange={(e) => setRatio(e.target.value as CreativeAspectRatio)}
            className="h-11 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white"
          >
            {(Object.keys(CREATIVE_ASPECT_SPECS) as CreativeAspectRatio[]).map((r) => (
              <option key={r} value={r}>
                {CREATIVE_ASPECT_SPECS[r].label} · {CREATIVE_ASPECT_SPECS[r].width}×{CREATIVE_ASPECT_SPECS[r].height}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs text-slate-400">
          <span>Etapa do funil</span>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as FunnelStage)}
            className="h-11 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white"
          >
            <option value="TOPO">TOPO — Descoberta</option>
            <option value="MEIO">MEIO — Consideração</option>
            <option value="FUNDO">FUNDO — Conversão</option>
          </select>
        </label>

        <label className="space-y-1 text-xs text-slate-400">
          <span>Texto dentro da imagem</span>
          <select
            value={textMode}
            onChange={(e) => setTextMode(e.target.value as "sem_texto_para_editor" | "com_texto_curto")}
            className="h-11 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white"
          >
            <option value="sem_texto_para_editor">Sem texto (aplicar no Editor)</option>
            <option value="com_texto_curto">Com headline curta na imagem</option>
          </select>
        </label>
      </section>

      {pkg.gatekeeperIssues.length > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Alerta do Porteiro de Anúncios:</strong> {pkg.gatekeeperIssues.join(" · ")}
          </div>
        </div>
      ) : null}

      {/* Entrega A–K */}
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Prompt visual completo · {pkg.originSeal}</p>
              <h3 className="text-sm font-semibold text-white">Pronto para IA de imagem ou composição no Editor</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copyPrompt()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copiado" : "Copiar prompt"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveToVault()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 text-xs font-medium text-slate-200 hover:bg-white/5 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderPlus className="h-3.5 w-3.5" />}
                Salvar no Cofre
              </button>
            </div>
          </div>

          <pre className="max-h-[360px] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#050508] p-3.5 font-mono text-xs leading-relaxed text-slate-200">
            {pkg.fullVisualPrompt}
          </pre>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#050508] p-3">
              <p className="text-[11px] font-semibold text-slate-300">D. Headline</p>
              <p className="mt-1 text-sm text-white">{pkg.headline}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#050508] p-3">
              <p className="text-[11px] font-semibold text-slate-300">E. Texto da arte</p>
              <p className="mt-1 text-xs text-slate-200">{pkg.artCopy}</p>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white">Entrega estratégica (A–K)</h3>
          <div className="space-y-2 text-xs text-slate-300">
            <p><strong className="text-white">A. Conceito:</strong> {pkg.concept}</p>
            <p><strong className="text-white">C. Justificativa:</strong> {pkg.strategicJustification}</p>
            <div>
              <strong className="text-white">I. Composição e áreas seguras:</strong>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-300">
                {pkg.compositionInstructions.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </div>
            <div>
              <strong className="text-white">J. Variações A/B:</strong>
              <ul className="mt-1 space-y-1">
                {pkg.abVariations.map((v) => (
                  <li key={v.label} className="rounded-lg border border-white/5 bg-[#050508] p-2">
                    <span className="font-medium text-white">{v.label}:</span> {v.headline}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <strong className="text-white">K. Checklist de qualidade:</strong>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-300">
                {pkg.qualityChecklist.map((q) => <li key={q}>{q}</li>)}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* Os 21 campos estruturados */}
      <details className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4">
        <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.15em] text-slate-300">
          Ver os 21 parâmetros estruturados do prompt
        </summary>
        <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(pkg.fields21).map(([k, v]) => (
            <div key={k} className="rounded-lg border border-white/5 bg-[#050508] p-2.5 text-xs">
              <dt className="font-medium text-slate-400">{k}</dt>
              <dd className="mt-0.5 text-slate-200">{v}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}