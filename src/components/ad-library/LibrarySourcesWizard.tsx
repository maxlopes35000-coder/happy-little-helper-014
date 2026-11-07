import { useState } from "react";
import { ExternalLink, HelpCircle, Import, PlugZap, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { librarySources, type SourceFacts, type SourceState } from "../../services/ad-library-sources";

const STATE_LABEL: Record<SourceState, string> = {
  conectada: "Conectada",
  aguardando: "Aguardando conexão",
  erro: "Erro",
  sempre_disponivel: "Disponível agora",
};
const STATE_CLASS: Record<SourceState, string> = {
  conectada: "border-success/40 text-success",
  aguardando: "border-border text-muted-foreground",
  erro: "border-destructive/50 text-destructive",
  sempre_disponivel: "border-primary/40 text-foreground",
};

export function LibrarySourcesWizard({ facts, publicUrl, onImport }: { facts: SourceFacts; publicUrl: string; onImport: () => void }) {
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState(false);
  const sources = librarySources(facts);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm hover:border-primary/50">
        <PlugZap size={15} /> Conectar fontes da Biblioteca
      </button>
      {open ? (
        <div role="dialog" aria-modal="true" aria-label="Conectar fontes da Biblioteca" className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-0 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-border bg-card p-5 sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold">Conectar fontes da Biblioteca</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar" className="rounded-md p-1 text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>

            <button type="button" onClick={() => setWhy((v) => !v)} className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <HelpCircle size={15} /> O que é isso? Por que não puxa direto do meu navegador?
            </button>
            {why ? (
              <p className="mt-2 rounded-lg border border-border bg-background p-3 text-sm text-muted-foreground">
                Ler a sua sessão ou a página aberta no seu navegador por uma extensão que coleta sozinha é o mesmo que raspar: viola as regras da Meta, pode bloquear a sua conta e quebra fácil. Por isso a plataforma usa só os caminhos permitidos abaixo, que levam ao mesmo resultado.
              </p>
            ) : null}

            <ul className="mt-4 space-y-3">
              {sources.map((s) => (
                <li key={s.id} className="rounded-xl border border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-medium">{s.title}</h3>
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${STATE_CLASS[s.state]}`}>{STATE_LABEL[s.state]}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{s.reason}</p>
                  <p className="mt-1 text-xs text-muted-foreground"><strong className="text-foreground">Traz:</strong> {s.covers}</p>
                  <p className="text-xs text-muted-foreground"><strong className="text-foreground">Não traz:</strong> {s.doesNotCover}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {s.id === "captura_assistida" ? (
                      <button type="button" onClick={() => { setOpen(false); onImport(); }} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground"><Import size={14} /> Colar link de um anúncio</button>
                    ) : (
                      <Link to="/integrations" className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm hover:border-primary/50">Ver passo a passo em Integrações</Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <a href={publicUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm hover:border-primary/50">
              <ExternalLink size={15} /> Abrir a Biblioteca pública da Meta
            </a>
          </div>
        </div>
      ) : null}
    </>
  );
}
