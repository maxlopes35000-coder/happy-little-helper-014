import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { radarKeys, useCustomDates, useRadarAttentionCounts, useRadarCountries, useRadarCountryDates } from "@/lib/radar-data";
import { SUGGESTION_RULE, buildDateSuggestions, type WindowKind } from "@/services/radar/date-suggestions";
import { EvidenceBadge } from "./EvidenceBadge";
import { EmptyState, FILLED_BY_DATABASE, FieldLabel, Panel, btnCls, inputCls } from "./radar-ui";

const WINDOW_TONE: Record<WindowKind, string> = {
  planejar: "border-radar-line text-radar-silver",
  ideal: "border-radar-positive/50 text-radar-positive",
  curta: "border-radar-attention/50 text-radar-attention",
  tarde: "border-radar-line text-radar-muted",
};
const WINDOW_LABEL: Record<WindowKind, string> = { planejar: "PLANEJAR", ideal: "JANELA IDEAL", curta: "JANELA CURTA", tarde: "TARDE" };

export function RadarDatesTab({ projectId }: { projectId?: string }) {
  const qc = useQueryClient();
  const countries = useRadarCountries();
  const [iso, setIso] = useState("BR");
  const official = useRadarCountryDates(iso);
  const mine = useCustomDates(projectId);
  const attention = useRadarAttentionCounts();
  const [form, setForm] = useState({ date: "", name: "" });
  const [busy, setBusy] = useState(false);
  // reference time = last successful read of either list (recomputed when they refresh)
  const now = useMemo(() => new Date(Math.max(official.dataUpdatedAt, mine.dataUpdatedAt) || Date.now()), [official.dataUpdatedAt, mine.dataUpdatedAt]);

  const items = useMemo(() => [...(official.data ?? []), ...(mine.data ?? []).filter((d) => d.countryCode === iso)], [official.data, mine.data, iso]);
  const suggestions = useMemo(() => buildDateSuggestions({ dates: items, attentionByCountry: attention.data ?? {}, now }), [items, attention.data, now]);
  const collectedAt = new Map((official.data ?? []).map((d) => [d.id, d.collectedAt]));
  const countryName = countries.data?.find((c) => c.iso2 === iso)?.name_pt ?? iso;

  const add = async () => {
    if (!projectId) return;
    if (!form.date || form.name.trim().length < 2) { toast.error("Informe a data e o nome."); return; }
    setBusy(true);
    const { error } = await supabase.from("radar_custom_dates").insert({ project_id: projectId, workspace_id: FILLED_BY_DATABASE, country_code: iso, date: form.date, name: form.name.trim() });
    setBusy(false);
    if (error) { toast.error(error.message.includes("row-level security") ? "Seu papel neste projeto só permite ver." : "Não foi possível salvar a data."); return; }
    toast.success("Data adicionada.");
    setForm({ date: "", name: "" });
    void qc.invalidateQueries({ queryKey: radarKeys.customDates(projectId) });
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("radar_custom_dates").delete().eq("id", id);
    if (error) { toast.error("Não foi possível apagar."); return; }
    void qc.invalidateQueries({ queryKey: radarKeys.customDates(projectId) });
  };

  return (
    <div className="space-y-4">
      <Panel kicker="DATAS POR PAÍS" title={`Próximos 90 dias · ${countryName}`} actions={
        <select aria-label="País" value={iso} onChange={(e) => setIso(e.target.value)} className={`${inputCls} w-56`}>
          {(countries.data ?? []).map((c) => <option key={c.iso2} value={c.iso2}>{c.name_pt}</option>)}
        </select>
      }>
        <p className="mb-3 text-[11px] text-radar-muted">{SUGGESTION_RULE}</p>
        {official.isLoading ? <p className="text-xs text-radar-muted">Carregando datas…</p> : official.error ? <p role="alert" className="text-xs text-radar-danger">Não foi possível ler as datas agora.</p> : !suggestions.length ? (
          <EmptyState title="Nenhuma data nos próximos 90 dias para este país.">A Nager.Date pode não cobrir este país. Você pode adicionar suas próprias datas abaixo.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {suggestions.map((s) => (
              <li key={s.item.id} className="radar-cut-sm border border-radar-line bg-radar-bg p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-radar-silver-bright">{s.item.name}</p>
                    <p className="text-[11px] text-radar-muted">{new Date(`${s.item.date}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "long" })} · faltam {s.daysLeft} dia(s)</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {s.item.source === "nager"
                      ? <EvidenceBadge badge="OBSERVADO" provenance={{ source: "Nager.Date (feriados oficiais)", collectedAt: collectedAt.get(s.item.id) ?? null, method: "Feriado nacional publicado pela Nager.Date.", url: `https://date.nager.at/PublicHoliday/Country/${iso}` }} />
                      : <EvidenceBadge badge="MANUAL" provenance={{ source: "Data cadastrada por você", method: "Informada no projeto." }} />}
                    <span className={`border px-1.5 py-0.5 font-mono text-[9px] tracking-[.12em] ${WINDOW_TONE[s.window]}`}>{WINDOW_LABEL[s.window]}</span>
                    {s.item.source === "meu" ? <button type="button" aria-label={`Apagar ${s.item.name}`} onClick={() => void remove(s.item.id)} className="text-radar-muted hover:text-radar-danger"><Trash2 size={13} /></button> : null}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                  <EvidenceBadge badge="ESTIMADO" provenance={{ source: "Regra do NINJA", method: s.rule, limitations: "Sugestão de momento, não de produto específico nem de venda." }} />
                  <span className="text-radar-silver">{s.headline}</span>
                  <span className="text-radar-muted">· atenção observada no país: {attention.isLoading ? "…" : s.attentionSignals ? `${s.attentionSignals} sinal(is)` : "nenhum sinal ainda"}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel kicker="MINHAS DATAS" title={`Adicionar uma data sua em ${countryName}`}>
        {!projectId ? <p className="text-xs text-radar-muted">Entre na sua conta para cadastrar datas.</p> : (
          <div className="grid gap-2 sm:grid-cols-[160px_1fr_auto]">
            <FieldLabel label="Data"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} /></FieldLabel>
            <FieldLabel label="Nome"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} placeholder="Ex.: Black Friday, aniversário da loja" className={inputCls} /></FieldLabel>
            <div className="flex items-end"><button type="button" onClick={add} disabled={busy} className={btnCls}><CalendarPlus size={12} />{busy ? "Salvando…" : "Adicionar"}</button></div>
          </div>
        )}
      </Panel>
    </div>
  );
}
