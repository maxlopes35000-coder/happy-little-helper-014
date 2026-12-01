import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Activity, ArrowUpRight, Bot, Building2, CircleHelp, Loader2, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { loadActivity, ACTIVITY_LIMIT } from "@/lib/activity-load";
import { useCurrentProject } from "@/lib/ninja-data";
import { useSignedIn } from "@/lib/session-retry";
import { filterTurboAgents, turboActivity, turboReadCoverage } from "@/services/ninja-turbo";

export const Route = createFileRoute("/ninja-turbo")({
  ssr: false,
  head: () => ({ meta: [
    { title: "NINJA TURBO — Escritório de inteligência | NINJA PROMAX" },
    { name: "description", content: "Estações de estratégia, pesquisa, produção e operações com atividade rastreável do seu projeto." },
    { property: "og:title", content: "NINJA TURBO — Escritório de inteligência" },
    { property: "og:description", content: "Ferramentas e responsabilidades em um escritório operacional com fontes e revisão humana." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: TurboPage,
});

function TurboPage() {
  const signedIn = useSignedIn();
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const [search, setSearch] = useState("");
  const [since] = useState(() => new Date(Date.now() - 30 * 86_400_000).toISOString());
  // Matches the shell's selected-project read pattern; never fetch before the session is known.
  const feed = useQuery({
    queryKey: ["turbo-activity", projectId, since],
    enabled: signedIn === true && Boolean(projectId),
    staleTime: 60_000,
    retry: 1,
    queryFn: () => {
      if (!projectId) throw new Error("Escolha um projeto.");
      return loadActivity(projectId, since);
    },
  });
  const agents = filterTurboAgents(search);
  const events = turboActivity(feed.data?.events ?? []);
  const coverage = turboReadCoverage(feed.data?.status ?? []);

  return <AppShell>
    <main className="mx-auto max-w-7xl space-y-7 p-4 text-foreground sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-5 border-b border-border pb-6">
        <div className="min-w-0 max-w-2xl">
          <p className="flex items-center gap-2 text-xs text-muted-foreground"><Building2 size={16} /> ESCRITÓRIO DE INTELIGÊNCIA</p>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">NINJA TURBO</h1>
          <p className="mt-3 text-sm text-muted-foreground">{project.data?.projectName ?? "Seu projeto"} · Operação guiada · Revisão humana</p>
        </div>
        <Button asChild variant="outline"><Link to="/radar" search={{ aba: "fontes" }}><ShieldCheck />Fontes e autorizações</Link></Button>
      </header>

      <Tabs defaultValue="stations" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="h-auto max-w-full flex-wrap">
            <TabsTrigger value="stations">Estações</TabsTrigger>
            <TabsTrigger value="agents">Agentes</TabsTrigger>
            <TabsTrigger value="activity">Atividade</TabsTrigger>
          </TabsList>
          <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck size={14} /> Sem execução autônoma</p>
        </div>

        <TabsContent value="stations" className="space-y-5">
          <div className="relative max-w-md">
            <Search size={16} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Buscar estação" placeholder="Buscar setor ou ferramenta" className="h-11 pl-10" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {agents.map((agent) => <article key={agent.id} className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3"><Building2 size={20} className="text-muted-foreground" /><span className="text-xs text-muted-foreground">Operação guiada</span></div>
              <div><h2 className="text-xl font-medium">{agent.sector}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{agent.responsibility}</p></div>
              <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-4">{agent.tools.map((tool) => <Button asChild key={tool.href} variant="outline" size="sm" className="h-auto min-h-11 whitespace-normal py-2"><Link to={tool.href}>{tool.label}<ArrowUpRight /></Link></Button>)}</div>
            </article>)}
          </div>
          {!agents.length && <p role="status" className="py-8 text-muted-foreground">Nenhuma estação encontrada.</p>}
        </TabsContent>

        <TabsContent value="agents" className="space-y-4">
          <p className="text-sm text-muted-foreground">Responsabilidades definidas; execução e histórico próprios dos agentes ainda planejados.</p>
          {agents.map((agent) => <article key={agent.id} className="rounded-lg border border-border bg-card p-5">
            <h2 className="flex items-start gap-2 break-words text-base font-medium"><Bot size={18} className="shrink-0" />{agent.name}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{agent.responsibility}</p>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-muted-foreground">Entrada</dt><dd className="mt-1">{agent.input}</dd></div>
              <div><dt className="text-muted-foreground">Saída</dt><dd className="mt-1">{agent.output}</dd></div>
              <div><dt className="text-muted-foreground">Fontes no módulo</dt><dd className="mt-1">{agent.sources.join(" · ")}</dd></div>
            </dl>
            <p className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-xs leading-5 text-muted-foreground"><ShieldCheck size={16} className="shrink-0" />{agent.limit}</p>
          </article>)}
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-medium">Atividade do projeto</h2><p className="mt-1 text-xs text-muted-foreground">Últimos 30 dias · Registros existentes, não execuções dos agentes</p></div>
            <Button variant="outline" size="icon" title="Atualizar atividade" aria-label="Atualizar atividade" disabled={!projectId || feed.isFetching} onClick={() => void feed.refetch()}><RefreshCw className={feed.isFetching ? "animate-spin motion-reduce:animate-none" : ""} /></Button>
          </div>
          {project.isError || feed.isError ? <p role="alert" className="text-warning">Não foi possível verificar a atividade. Tente atualizar.</p>
            : !projectId ? <p role="status" className="text-muted-foreground">{project.isPending ? "Verificando projeto…" : "Escolha um projeto para consultar a atividade."}</p>
            : feed.isPending ? <p role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="animate-spin motion-reduce:animate-none" size={16} />Verificando registros…</p>
            : <>
              <p role="status" className={coverage.state === "observed" ? "text-xs text-muted-foreground" : "text-xs text-warning"}>{coverage.state === "observed" ? "OBSERVADO · Leitura dos registros do projeto" : "NÃO VERIFICADO INTEGRALMENTE · Algumas fontes não puderam ser lidas"}</p>
              {coverage.capped && <p className="text-xs text-warning">Cobertura limitada aos {ACTIVITY_LIMIT} registros mais recentes por fonte; não representa todos os eventos.</p>}
              {events.length ? <ol className="divide-y divide-border">{events.map((event) => <li key={event.id} className="py-4">
                <Link to={event.href} className="flex min-w-0 items-start gap-3 text-sm hover:underline"><Activity size={17} className="mt-1 shrink-0 text-muted-foreground" /><div className="min-w-0"><p className="break-words">{event.title}</p><p className="mt-2 text-xs text-muted-foreground">Fonte: {event.source} · {new Date(event.at).toLocaleString("pt-BR", { timeZone: "UTC" })} UTC</p></div><ArrowUpRight size={15} className="ml-auto shrink-0" /></Link>
              </li>)}</ol> : <p className="border-y border-border py-8 text-muted-foreground">Nenhuma atividade operacional nos registros lidos deste período.</p>}
            </>}
          <Button asChild variant="outline"><Link to="/atividade">Abrir histórico completo<ArrowUpRight /></Link></Button>
        </TabsContent>
      </Tabs>

      <details className="border-t border-border pt-5 text-sm text-muted-foreground">
        <summary className="flex cursor-pointer items-center gap-2"><CircleHelp size={16} />O que está disponível nesta etapa?</summary>
        <p className="mt-3 leading-6">Estações abertas nas ferramentas existentes e leitura de atividade do projeto. Escritório 3D, tarefas entre agentes e produção via Canva ainda não estão disponíveis.</p>
      </details>
    </main>
  </AppShell>;
}