import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { EvidenceBadge as Badge } from "@/services/radar/sources";

const TONE: Record<Badge, string> = {
  OBSERVADO: "border-radar-positive/40 text-radar-positive",
  MANUAL: "border-radar-info/40 text-radar-info",
  ESTIMADO: "border-radar-attention/40 text-radar-attention",
  "DEMONSTRAÇÃO": "border-radar-attention/60 text-radar-attention",
  "AGUARDANDO CONEXÃO": "border-radar-line text-radar-muted",
  "INDISPONÍVEL": "border-radar-line text-radar-muted",
  DESATUALIZADO: "border-radar-attention/40 text-radar-attention",
};

export type Provenance = {
  source: string;
  collectedAt?: string | null;
  window?: string | null;
  method?: string | null;
  confidence?: string | null;
  limitations?: string | null;
  url?: string | null;
};

const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

/** Evidence seal + "De onde vem este número" popover (fonte, coletado em, janela, método, confiança, limitações). */
export function EvidenceBadge({ badge, provenance }: { badge: Badge; provenance?: Provenance | undefined }) {
  const chip = <span className={`inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[9px] tracking-[.14em] ${TONE[badge]}`}>{badge}{provenance ? <Info size={10} aria-hidden /> : null}</span>;
  if (!provenance) return chip;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`${badge}: de onde vem este número`} className="inline-flex">{chip}</button>
      </PopoverTrigger>
      <PopoverContent className="w-80 border-radar-line bg-radar-surface text-xs text-radar-silver">
        <p className="font-mono text-[10px] tracking-[.18em] text-radar-muted">DE ONDE VEM ESTE NÚMERO</p>
        <dl className="mt-2 space-y-1.5">
          <Row k="Fonte" v={provenance.source} />
          <Row k="Coletado em" v={fmt(provenance.collectedAt)} />
          <Row k="Janela" v={provenance.window ?? "—"} />
          <Row k="Método" v={provenance.method ?? "—"} />
          <Row k="Confiança" v={provenance.confidence ?? "—"} />
          <Row k="Limitações" v={provenance.limitations ?? "—"} />
        </dl>
        {provenance.url ? <a href={provenance.url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-radar-silver-bright underline">Abrir a fonte</a> : null}
      </PopoverContent>
    </Popover>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="grid grid-cols-[88px_1fr] gap-2"><dt className="text-radar-muted">{k}</dt><dd className="text-radar-silver-bright">{v}</dd></div>;
}
