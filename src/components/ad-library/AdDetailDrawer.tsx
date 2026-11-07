import { useState, type ReactNode } from "react";
import { ChevronDown, ExternalLink, X } from "lucide-react";
import { daysLiveSince, evaluateValidated } from "../../services/ad-library-sources";

export type DrawerAd = {
  title: string;
  libraryId: string | null;
  libraryUrl: string | null;
  seal: "OBSERVADO" | "MANUAL";
  mediaType: string | null;
  platforms: string[];
  deliveryStart: string | null;
  activeVariations: number | null;
  triggers: string[];
  offerStructure?: string | undefined;
  notes?: string | null | undefined;
};

function Section({ title, children, open: initial = true }: { title: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className="rounded-xl border border-border bg-background">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold">
        {title}<ChevronDown size={16} className={open ? "rotate-180 transition" : "transition"} />
      </button>
      {open ? <div className="space-y-2 px-4 pb-4 text-sm text-muted-foreground">{children}</div> : null}
    </section>
  );
}

function Seal({ children }: { children: ReactNode }) {
  return <span className="ml-1 rounded border border-border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</span>;
}

export function AdDetailDrawer({ ad, onClose, onModel }: { ad: DrawerAd; onClose: () => void; onModel: () => void }) {
  const days = daysLiveSince(ad.deliveryStart);
  const validated = evaluateValidated({ daysLive: days, activeVariations: ad.activeVariations, repeatedElsewhere: null });
  return (
    <div role="dialog" aria-modal="true" aria-label={`Detalhes: ${ad.title}`} className="fixed inset-0 z-50 flex justify-end bg-background/80">
      <div className="h-full w-full overflow-y-auto border-l border-border bg-card p-5 sm:max-w-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Anúncio{ad.libraryId ? ` #${ad.libraryId}` : ""}<Seal>{ad.seal}</Seal></p>
            <h2 className="mt-1 text-lg font-semibold text-foreground">{ad.title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-md p-1 text-muted-foreground hover:text-foreground"><X size={18} /></button>
        </div>

        <div className="mt-4 space-y-3">
          <Section title="Resumo e peça">
            <p>Formato: {ad.mediaType ?? "não informado"} · Plataformas: {ad.platforms.join(", ") || "não informadas"}</p>
            <p>No ar há: {days != null ? `${days} dias` : "não sei (data de início não informada)"}{days != null ? <Seal>{ad.seal}</Seal> : null}</p>
            <p>Variações ativas: {ad.activeVariations ?? "não sei"}</p>
            {ad.libraryUrl ? <a href={ad.libraryUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-foreground underline"><ExternalLink size={13} /> Abrir no site da Meta</a> : null}
          </Section>

          <Section title="Para quem e onde">
            <p>Países, idioma e alcance: só aparecem quando a API oficial da Meta entrega. Para este anúncio: <strong className="text-foreground">INDISPONÍVEL</strong>.</p>
          </Section>

          <Section title="Orçamento">
            <p><strong className="text-foreground">Gasto diário do concorrente: INDISPONÍVEL.</strong> Nenhuma fonte oficial gratuita informa isso para anúncio comercial.</p>
            <p className="text-xs">Faixa estimada por dia só aparece quando houver alcance observado e o seu CPM de referência (fórmula: alcance ÷ dias no ar × CPM ÷ 1.000, de metade ao dobro). Hoje falta o alcance, então nada é mostrado.</p>
          </Section>

          <Section title="Validado? (ESTIMADO)">
            <p className="font-semibold text-foreground">{validated.validated ? "Validado" : "Não validado"}</p>
            <ul className="space-y-1">
              {validated.conditions.map((c) => (
                <li key={c.label}>{c.met === true ? "✓" : c.met === false ? "✗" : "?"} {c.label}{c.met === null ? " — não sei" : ""}</li>
              ))}
            </ul>
            <p className="text-xs">"Validado" quer dizer que alguém continua investindo neste anúncio. NÃO quer dizer que dá lucro.</p>
          </Section>

          <Section title="Compensa ou não?" open={false}>
            <p>Sem produto ligado no Radar, não há procura, tendência nem concorrência para dar um veredito. Semáforo: <strong className="text-foreground">cinza (dados insuficientes)</strong>.</p>
            <p className="text-xs">O que eu NÃO sei: gasto, vendas, lucro, alcance e países reais deste anúncio.</p>
          </Section>

          <Section title="A oferta" open={false}>
            {ad.triggers.length ? <p>Gatilhos percebidos: {ad.triggers.join(", ")}</p> : <p>Estrutura ainda não analisada.</p>}
            {ad.offerStructure ? <p>Estrutura da oferta: {ad.offerStructure}</p> : null}
            {ad.notes ? <p>Sua nota: “{ad.notes}”</p> : null}
          </Section>

          <Section title="Modelar" open={false}>
            <p>Use como referência, crie o seu. Não copie criativo, texto nem marca de ninguém.</p>
            <button type="button" onClick={() => { onClose(); onModel(); }} className="mt-1 inline-flex min-h-9 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground">Modelar este anúncio</button>
          </Section>
        </div>
      </div>
    </div>
  );
}
