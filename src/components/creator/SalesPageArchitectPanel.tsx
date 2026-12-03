import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Check, Copy, ExternalLink, FileCode2, Layers, Loader2, Monitor, Smartphone } from "lucide-react";
import { toast } from "sonner";
import type { ProductContext } from "@/services/creative-offer-engine";
import {
  SALES_PAGE_MODELS,
  blueprintToSalesDocument,
  buildExportableLandingPagePrompt,
  buildSalesPageBlueprint,
  routeSalesPageModel,
  type SalesPageModel,
} from "@/services/sales-page-architect";
import { createDraftSalesPageFromBlueprint } from "@/lib/creative-intelligence.functions";

export function SalesPageArchitectPanel({
  projectId,
  productId,
  ctx,
}: {
  projectId: string;
  productId: string | null;
  ctx: ProductContext;
}) {
  const autoRoute = useMemo(() => routeSalesPageModel(ctx), [ctx]);
  const [overrideModel, setOverrideModel] = useState<SalesPageModel | "AUTO">("AUTO");
  const [upsellMode, setUpsellMode] = useState<"upsell_direto" | "roleta_opcional_etica" | "desligado">("upsell_direto");
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [contact, setContact] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createdPage, setCreatedPage] = useState<{ pageId: string; block: string[]; warn: string[] } | null>(null);

  const createDraftFn = useServerFn(createDraftSalesPageFromBlueprint);

  const blueprint = useMemo(
    () =>
      buildSalesPageBlueprint(ctx, {
        ...(overrideModel !== "AUTO" ? { overrideModel } : {}),
        upsellMode,
      }),
    [ctx, overrideModel, upsellMode],
  );

  const exportPrompt = useMemo(
    () => buildExportableLandingPagePrompt(ctx, blueprint, { contactEmail: contact }),
    [ctx, blueprint, contact],
  );

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(exportPrompt);
      setCopiedPrompt(true);
      toast.success("Prompt completo para Claude / IA externa copiado.");
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      toast.error("Não foi possível copiar automaticamente.");
    }
  };

  const handleCreateInternalDraft = async () => {
    setCreating(true);
    try {
      const { document } = blueprintToSalesDocument(ctx, blueprint, { contact });
      const res = await createDraftFn({
        data: {
          projectId,
          productId,
          requestId: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
          document,
        },
      });
      if (res.status !== "ok") {
        toast.error(res.message);
        return;
      }
      setCreatedPage({ pageId: res.pageId, block: res.block, warn: res.warn });
      toast.success("Rascunho interno de página criado (não publicado).");
    } catch {
      toast.error("Falha ao salvar o rascunho da página.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Roteador e controles */}
      <section className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
              Roteador inteligente de páginas · {blueprint.originSeal}
            </p>
            <h2 className="mt-1 text-base font-semibold text-white">{blueprint.modelLabel}</h2>
            <p className="mt-1 text-xs text-slate-300">{blueprint.routingJustification}</p>
          </div>
          <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-slate-300">
            Sugestão automática: {autoRoute.model}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1 text-xs text-slate-400">
            <span>Modelo comercial da página</span>
            <select
              value={overrideModel}
              onChange={(e) => setOverrideModel(e.target.value as SalesPageModel | "AUTO")}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white"
            >
              <option value="AUTO">Automático ({SALES_PAGE_MODELS[autoRoute.model].label})</option>
              {(Object.keys(SALES_PAGE_MODELS) as SalesPageModel[]).map((m) => (
                <option key={m} value={m}>
                  {SALES_PAGE_MODELS[m].label}
                </option>
              ))}
            </select>
          </label>

          {blueprint.model === "LOW_TICKET" ? (
            <label className="space-y-1 text-xs text-slate-400">
              <span>Pop-up de upsell (Seção 10)</span>
              <select
                value={upsellMode}
                onChange={(e) => setUpsellMode(e.target.value as "upsell_direto" | "roleta_opcional_etica" | "desligado")}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white"
              >
                <option value="upsell_direto">Upsell direto transparente (recomendado)</option>
                <option value="roleta_opcional_etica">Roleta visual opcional (sem sorteio falso)</option>
                <option value="desligado">Desativado</option>
              </select>
            </label>
          ) : null}

          <label className="space-y-1 text-xs text-slate-400">
            <span>Contato público no rodapé (opcional)</span>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="ex.: suporte@seudominio.com"
              className="h-11 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white placeholder:text-slate-500"
            />
          </label>
        </div>

        {/* Ações Modo A e Modo B */}
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateInternalDraft()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
            Modo A · Criar rascunho interno no NINJA PROMAX
          </button>
          <button
            type="button"
            onClick={() => void copyPrompt()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-[#050508] px-4 text-xs font-semibold text-slate-200 hover:bg-white/5"
          >
            {copiedPrompt ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            Modo B · {copiedPrompt ? "Prompt copiado" : "Copiar prompt completo para Claude / IA"}
          </button>
        </div>

        {createdPage ? (
          <div className="mt-4 space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>Rascunho interno salvo com sucesso (privado, ainda não publicado).</strong>
              <Link
                to="/previa-pagina/$id"
                params={{ id: createdPage.pageId }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 font-medium text-white hover:bg-emerald-500/30"
              >
                Abrir prévia interna <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
            {createdPage.block.length > 0 ? (
              <p className="text-amber-200">
                <strong>Pendências antes de publicar (Porteiro):</strong> {createdPage.block.join(" · ")}
              </p>
            ) : null}
          </div>
        ) : null}

        {blueprint.warnings.length > 0 || blueprint.missingData.length > 0 ? (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              {blueprint.warnings.map((w) => <p key={w}>{w}</p>)}
              {blueprint.missingData.length > 0 ? (
                <p><strong>Dados faltantes (mantidos como placeholder):</strong> {blueprint.missingData.join(", ")}.</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      {/* Visualização Mobile / Desktop da Arquitetura */}
      <section className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Arquitetura da página ({blueprint.sections.length} seções + etapa própria de Checkout)
            </h3>
            <p className="text-xs text-slate-400">
              Pré-visualização estrutural fiel ao contexto real — provas e preços ausentes nunca são inventados.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-white/10 bg-[#050508] p-1">
            <button
              type="button"
              onClick={() => setPreviewDevice("mobile")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${
                previewDevice === "mobile" ? "bg-white/15 text-white" : "text-slate-400"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> Celular
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("desktop")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${
                previewDevice === "desktop" ? "bg-white/15 text-white" : "text-slate-400"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" /> Desktop
            </button>
          </div>
        </div>

        <div
          className={`mx-auto mt-4 space-y-2.5 rounded-2xl border border-white/10 bg-[#050508] p-4 transition-all ${
            previewDevice === "mobile" ? "max-w-[420px]" : "max-w-full"
          }`}
        >
          {blueprint.sections.map((sec) => (
            <article key={sec.id} className="rounded-xl border border-white/10 bg-[#0D0E12] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-white">{sec.title}</h4>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    sec.placeholder
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                  }`}
                >
                  {sec.placeholder ? "PLACEHOLDER" : "CONTEXTO REAL"}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{sec.purpose}</p>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-slate-200">{sec.content}</pre>
              {sec.ctaLabel ? (
                <div className="mt-2.5 inline-flex rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white">
                  CTA: {sec.ctaLabel}
                </div>
              ) : null}
              {sec.optionalRule ? <p className="mt-1.5 text-[10px] text-slate-400">Regra: {sec.optionalRule}</p> : null}
            </article>
          ))}

          {/* Checkout como etapa funcional própria */}
          <article className="rounded-xl border border-white/20 bg-white/[0.04] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-white">Etapa funcional própria: Checkout conectado às ofertas</h4>
              <span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] text-slate-200">SEPARADO</span>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-200">
              {blueprint.checkout.plans.map((p) => (
                <li key={p.planName}>
                  • <strong>{p.planName}</strong> — {p.priceLabel} ({p.status === "conectado" ? "HTTPS conectado" : "placeholder pendente"})
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-slate-400">{blueprint.checkout.paymentMethodsNote}</p>
          </article>
        </div>
      </section>

      {/* Modo B: Prompt técnico exportável */}
      <section className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-slate-300" />
            <div>
              <h3 className="text-sm font-semibold text-white">Modo B · Prompt técnico exportável (24 itens)</h3>
              <p className="text-xs text-slate-400">Autocontido para colar no Claude ou outra IA sem expor credenciais internas.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void copyPrompt()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20"
          >
            {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedPrompt ? "Copiado" : "Copiar prompt"}
          </button>
        </div>
        <pre className="mt-3 max-h-[340px] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#050508] p-3.5 font-mono text-xs leading-relaxed text-slate-200">
          {exportPrompt}
        </pre>
      </section>
    </div>
  );
}