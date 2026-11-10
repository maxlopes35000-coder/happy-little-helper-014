import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bot, CheckCircle2, Inbox, Loader2, Lock, RefreshCw, Send, ShieldAlert, XCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { decidirCaixa, listCaixa, runVigiaNow } from "../lib/caixa-ninja.functions";

const TITLE = "Caixa Ninja — vigia das IAs | NINJA PROMAX";
const DESCRIPTION = "O que as IAs resolveram sozinhas e o que é arriscado e espera sua decisão.";

export const Route = createFileRoute("/caixa-ninja")({
  head: () => ({
    meta: [
      { title: TITLE }, { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CaixaPage,
});

const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");
const STATUS: Record<string, string> = {
  aguardando: "Esperando você", auto_resolvido: "Resolvido pela IA", risco_assumido: "Risco assumido",
  enviado_lovable: "Enviado para a Lovable", descartado: "Descartado", falhou: "Falhou",
};
const PESO: Record<string, { label: string; cls: string }> = {
  leve: { label: "LEVE", cls: "border-border text-muted-foreground" },
  pesado: { label: "PESADO", cls: "border-[#FF6600]/50 text-[#FF6600]" },
  bloqueado: { label: "BLOQUEADO", cls: "border-[var(--radar-danger)]/60 text-[var(--radar-danger)]" },
};

type Item = Awaited<ReturnType<typeof listCaixa>>[number];

function CaixaPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const qc = useQueryClient();
  const list = useServerFn(listCaixa);
  const run = useServerFn(runVigiaNow);
  const decide = useServerFn(decidirCaixa);
  const q = useQuery({ queryKey: ["caixa-ninja", projectId], enabled: Boolean(projectId), queryFn: () => list({ data: { projectId: projectId! } }) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["caixa-ninja", projectId] });

  const vigia = useMutation({
    mutationFn: () => run({ data: { projectId: projectId! } }),
    onSuccess: (r) => { toast.success(`Vigia rodou: ${r.novos} novo(s), ${r.autoResolvidos} resolvido(s) sozinha.`); refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Falhou."),
  });
  const decisao = useMutation({
    mutationFn: (v: { id: string; decisao: "assumir" | "lovable" | "descartar" }) => decide({ data: { projectId: projectId!, ...v } }),
    onSuccess: async (r) => {
      if ("texto" in r && r.texto) {
        try { await navigator.clipboard.writeText(r.texto); toast.success("Texto copiado. Cole no chat da Lovable."); }
        catch { toast.message("Copie o texto abaixo e cole no chat da Lovable.", { description: r.texto }); }
      } else toast.success(r.resultado);
      refresh();
    },
    onError: (e) => { toast.error(e instanceof Error ? e.message : "Falhou."); refresh(); },
  });

  const items = q.data ?? [];
  const pendentes = items.filter((i) => i.status === "aguardando" || i.status === "falhou");
  const historico = items.filter((i) => !(i.status === "aguardando" || i.status === "falhou"));

  return (
    <AppShell>
      <PageHeader eyebrow="VIGIA DAS IAs" title="Caixa Ninja" description="As IAs vigiam a plataforma de hora em hora. O leve elas resolvem; o arriscado espera você aqui." />
      <div className="mx-auto max-w-5xl space-y-5 p-4">
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm">
          <Bot className="h-5 w-5 text-[var(--section-color,var(--radar-danger))]" />
          <div className="flex-1 text-muted-foreground">
            <b className="text-foreground">Leve:</b> tentar de novo uma coleta do globo que falhou (até 3x por dia).{" "}
            <b className="text-foreground">Pesado:</b> banco, código, chaves.{" "}
            <b className="text-foreground">Bloqueado sempre:</b> dinheiro e apagar dados.
          </div>
          <button onClick={() => vigia.mutate()} disabled={!projectId || vigia.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-foreground/40 disabled:opacity-50">
            {vigia.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Rodar vigia agora
          </button>
        </section>

        {q.isError && <p className="text-sm text-[#FF6600]">Não verificado: não consegui ler o Caixa agora.</p>}
        {q.isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}

        <section>
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Inbox className="h-4 w-4" /> Esperando sua decisão ({pendentes.length})</h2>
          {q.isSuccess && pendentes.length === 0 && <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">Nada arriscado pendente. As IAs seguem vigiando.</p>}
          <div className="space-y-3">
            {pendentes.map((i) => <Card key={i.id} i={i} busy={decisao.isPending} onDecide={(d) => decisao.mutate({ id: i.id, decisao: d })} />)}
          </div>
        </section>

        <section>
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="h-4 w-4" /> Histórico ({historico.length})</h2>
          <ul className="divide-y divide-border rounded-xl border border-border text-sm">
            {historico.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2 p-3">
                <span className="text-xs text-muted-foreground">{fmt(i.criado_em)}</span>
                <span className="flex-1">{i.titulo}</span>
                <span className="text-xs text-muted-foreground">{STATUS[i.status] ?? i.status}</span>
                {i.resultado && <span className="w-full text-xs text-muted-foreground">{i.resultado}</span>}
              </li>
            ))}
            {q.isSuccess && historico.length === 0 && <li className="p-3 text-muted-foreground">Ainda sem histórico.</li>}
          </ul>
        </section>
        <p className="text-xs text-muted-foreground">Abrir tarefa no GitHub exige o Nível 2 no <Link to="/cerebro-projeto" className="underline">Cérebro do Projeto</Link>. Dados: OBSERVADO, lidos da plataforma.</p>
      </div>
    </AppShell>
  );
}

function Card({ i, busy, onDecide }: { i: Item; busy: boolean; onDecide: (d: "assumir" | "lovable" | "descartar") => void }) {
  const peso = PESO[i.peso] ?? { label: "PESADO", cls: "border-[#FF6600]/50 text-[#FF6600]" };
  const bloqueado = i.peso === "bloqueado";
  const assumirLabel = i.acao === "tentar_coleta_de_novo" ? "Assumir o risco (tentar de novo)" : "Assumir o risco (abrir tarefa no GitHub)";
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${peso.cls}`}>{peso.label}</span>
        <span className="rounded-full border border-border px-2 py-0.5 text-[10px]">{i.selo}</span>
        <span className="text-xs text-muted-foreground">{i.area} · {fmt(i.criado_em)}</span>
        {i.status === "falhou" && <span className="text-xs text-[#FF6600]">Falhou: {i.resultado}</span>}
      </div>
      <h3 className="mt-2 font-semibold">{i.titulo}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{i.explicacao}</p>
      <p className="mt-1 text-sm"><b>Sugestão da IA:</b> {i.sugestao}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {bloqueado ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--radar-danger)]"><Lock className="h-3.5 w-3.5" /> Bloqueado por segurança — só a Lovable, com você.</span>
        ) : i.acao ? (
          <button disabled={busy} onClick={() => { if (confirm("Assumir o risco desta ação?")) onDecide("assumir"); }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF6600]/50 px-3 py-2 text-xs text-[#FF6600] disabled:opacity-50">
            <ShieldAlert className="h-3.5 w-3.5" /> {assumirLabel}
          </button>
        ) : null}
        <button disabled={busy} onClick={() => onDecide("lovable")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--radar-danger)] px-3 py-2 text-xs font-semibold text-background disabled:opacity-50">
          <Send className="h-3.5 w-3.5" /> Mandar para a Lovable
        </button>
        <button disabled={busy} onClick={() => onDecide("descartar")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground disabled:opacity-50">
          <XCircle className="h-3.5 w-3.5" /> Descartar
        </button>
      </div>
    </article>
  );
}
