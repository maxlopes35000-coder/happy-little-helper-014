import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, Radar, Library, Search, RefreshCw } from "lucide-react";
import { useAdReferenceItems } from "@/lib/ad-collections";
import { useIncomeOpportunities } from "@/lib/income-data";
import { STATUS_LABEL } from "@/services/income-discovery";
import { SeloDado } from "@/components/comando/PainelComando";
import { Botao } from "@/components/ninja-ui/Botao";
import { LogoMarca } from "@/components/ninja-ui/LogoMarca";
import { useOpportunityScores } from "@/lib/global-intelligence-data";
import { loadActivity } from "@/lib/activity-load";
import { ACTIVITY_CATEGORIES, type ActivityCategory } from "@/services/activity-feed";
import { PainelComando, Esqueleto } from "@/components/comando/PainelComando";
import { Led } from "@/components/ninja-ui/Led";
import { EstadoVazio } from "@/components/ninja-ui/EstadoVazio";

/** D6 · nível de demanda a partir da nota real (0–100). Sem nota = sem demanda medida. */
export function nivelDemanda(nota: number | null | undefined): "alta" | "média" | "baixa" | null {
  if (nota == null || !Number.isFinite(nota)) return null;
  return nota >= 70 ? "alta" : nota >= 40 ? "média" : "baixa";
}
const ESTADO = { alta: "ok", "média": "aviso", baixa: "desligado" } as const;
const btn = "inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-accent";

function AtualizarResumo({ nome, ativo, carregando, atualizar }: { nome: string; ativo: boolean; carregando: boolean; atualizar: () => void }) {
  return <Botao tamanho="icone" aria-label={`Atualizar ${nome}`} title={`Atualizar ${nome}`} disabled={!ativo || carregando} onClick={atualizar}><RefreshCw aria-hidden className={`size-4 ${carregando ? "animate-spin" : ""}`} /></Botao>;
}

const fontesAtividade = { orders: "Pedidos", customers: "Clientes", campaigns: "Campanhas", alerts: "Alertas", aiAudit: "Auditoria da Ninja AI", creatorProjects: "Projetos do editor", organic: "Fila de publicação", affiliate: "Comissões de afiliados", integrations: "Registro de integrações", seoPages: "Páginas de SEO" };

export function EmAltaAgora({ projectId }: { projectId?: string }) {
  const q = useOpportunityScores(projectId);
  const top = (q.data ?? []).filter((o) => o.score).slice(0, 5);
  return <PainelComando titulo="Em alta agora" rotulo="Radar" {...(top.length ? { selo: "ESTIMADO" as const } : {})} acao={<AtualizarResumo nome="Radar" ativo={Boolean(projectId)} carregando={q.isFetching} atualizar={() => { void q.refetch(); }} />}>
    {!projectId ? <Led id="emalta-projeto" estado="espera" rotulo="Aguardando projeto" /> : q.isPending ? <Esqueleto linhas={4} /> : q.isError ? <Led id="emalta-erro" estado="erro" rotulo="Radar não verificado" />
      : !top.length ? <EstadoVazio icone={Radar} titulo="Radar ainda sem ofertas" texto="Nenhuma oferta com nota foi encontrada neste projeto." acao={<Link to="/integrations" className={btn}>Conectar</Link>} />
      : <ol className="space-y-2">{top.map((o) => { const n = nivelDemanda(o.score?.value); return <li key={o.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
          <span className="min-w-0 flex-1 break-words text-sm font-medium text-foreground">{o.offerName}</span>
          <span className="rounded border border-border px-1.5 text-[11px] font-semibold text-muted-foreground">{/fisic|físic|physical/i.test(o.offerType ?? "") ? "FÍSICO" : "DIGITAL"}</span>
          {n && <Led id={`demanda-${o.id}`} estado={ESTADO[n]} rotulo={`Demanda ${n}`} />}
          <p className="w-full break-words text-xs text-muted-foreground">Fonte: {o.score?.sourcesUsed.join(", ") || "Origem não informada"} · Nota calculada: {o.score?.value} · {o.score?.calculatedAt ? new Date(o.score.calculatedAt).toLocaleString("pt-BR", { timeZone: "UTC" }) + " UTC" : "Data não informada"}</p>
          <Link to="/radar" className={btn}>Dossiê</Link>
          <Link to="/ninja-produtora" className={btn}>Testar</Link>
        </li>; })}</ol>}
  </PainelComando>;
}

export function LinhaDoTempo({ projectId }: { projectId?: string }) {
  const since = useMemo(() => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - 29); return d.toISOString(); }, []);
  const q = useQuery({ enabled: Boolean(projectId), queryKey: ["activity-feed", projectId, since], staleTime: 60_000, queryFn: () => { if (!projectId) throw new Error("Projeto não selecionado"); return loadActivity(projectId, since); } });
  const [cat, setCat] = useState<"all" | ActivityCategory>("all");
  const ev = q.data?.events ?? [];
  const cats = [...new Set(ev.map((e) => e.category))];
  const vis = (cat === "all" ? ev : ev.filter((e) => e.category === cat)).slice(0, 6);
  const falhas = (q.data?.status ?? []).filter((s) => !s.ok).length;
  return <PainelComando titulo="Linha do tempo" rotulo="Últimos 30 dias" {...(ev.length ? { selo: "OBSERVADO" as const } : {})} acao={<div className="flex flex-wrap gap-2"><AtualizarResumo nome="atividade" ativo={Boolean(projectId)} carregando={q.isFetching} atualizar={() => { void q.refetch(); }} /><Link to="/atividade" className={btn}>Ver mais</Link></div>}>
    {!projectId ? <Led id="tempo-projeto" estado="espera" rotulo="Aguardando projeto" /> : q.isPending ? <Esqueleto linhas={4} /> : q.isError ? <Led id="tempo-erro" estado="erro" rotulo="Atividade não verificada" /> : <>
      {falhas > 0 && <div className="mb-2"><Led id="tempo-parcial" estado="aviso" rotulo="Parcial" detalhe={`${falhas} fonte(s) não verificada(s)`} /></div>}
      {!!q.data?.status.length && <details className="mb-3 text-xs text-muted-foreground"><summary className="min-h-11 cursor-pointer py-3 text-foreground">Fontes consultadas</summary><ul className="space-y-2">{q.data.status.map(s => <li key={s.key} className="flex flex-wrap justify-between gap-2"><span>{fontesAtividade[s.key]}</span><span>{s.ok ? `${s.rows} registros lidos${s.capped ? " · limite da leitura atingido" : ""}` : "Não verificado"}</span></li>)}</ul></details>}
      {cats.length > 0 && <div role="group" aria-label="Filtrar eventos" className="mb-3 flex flex-wrap gap-1.5">{(["all", ...cats] as const).map((c) => <Botao key={c} aria-pressed={cat === c} onClick={() => setCat(c)} nivel={cat === c ? "primario" : "fantasma"}>{c === "all" ? "Tudo" : ACTIVITY_CATEGORIES[c]}</Botao>)}</div>}
      {!vis.length ? <EstadoVazio icone={Activity} titulo={falhas ? "Atividade parcialmente verificada" : cat !== "all" ? "Nenhum evento nesta categoria" : "Nenhum evento nos últimos 30 dias"} texto={falhas ? "Não foram encontrados eventos nas fontes lidas. As demais continuam não verificadas." : "Nenhum registro corresponde a este período e filtro."} acao={<Link to="/atividade" className={btn}>Ver atividade</Link>} />
        : <ul className="space-y-4">{vis.map((e) => <li key={e.id} className="grid min-w-0 gap-2 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><Led id={`ev-${e.id}`} estado={e.category === "alertas" ? "aviso" : "desligado"} rotulo={ACTIVITY_CATEGORIES[e.category]} /><time dateTime={e.at} className="text-xs text-muted-foreground">{new Date(e.at).toLocaleDateString("pt-BR", { timeZone: "UTC" })} UTC</time></div><Link to={e.href as "/atividade"} className="min-w-0 break-words text-foreground hover:text-primary">{e.title}</Link><p className="text-xs text-muted-foreground">Fonte: {e.source}</p></li>)}</ul>}
    </>}
  </PainelComando>;
}

const linkAcao = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-accent";

export function BibliotecaResumo({ projectId }: { projectId?: string }) {
  const q = useAdReferenceItems(projectId);
  const items = (q.data ?? []).slice(0, 3);
  return <PainelComando titulo="Biblioteca de anúncios" rotulo="Referências salvas" acao={<div className="flex flex-wrap gap-2"><AtualizarResumo nome="biblioteca" ativo={Boolean(projectId)} carregando={q.isFetching} atualizar={() => { void q.refetch(); }} /><Link to="/ad-library" search={{ aba: "colecoes" }} className={linkAcao}>Ver biblioteca</Link></div>}>
    {!projectId ? <Led id="biblioteca-projeto" estado="espera" rotulo="Aguardando projeto" /> : q.isPending ? <Esqueleto linhas={3} /> : q.isError ? <Led id="biblioteca-erro" estado="erro" rotulo="Biblioteca não verificada" /> : !items.length ? <EstadoVazio icone={Library} titulo="Nenhuma referência salva" texto="Sua biblioteca ainda está vazia." acao={<Link to="/ad-library" search={{ aba: "colecoes" }} className={linkAcao}>Adicionar referência</Link>} /> : <ul className="grid gap-3">{items.map(item => <li key={item.id} className="rounded-lg border border-border p-3">
      <div className="flex items-start gap-2"><LogoMarca id={item.source === "meta_ad_library" ? "meta" : "manual"} /><h3 className="min-w-0 flex-1 break-words text-sm font-semibold text-foreground">{item.page_name || "Referência sem título"}</h3><SeloDado selo="MANUAL" /></div>
      <p className="mt-2 text-xs text-muted-foreground">Fonte: referência salva · {new Date(item.created_at).toLocaleDateString("pt-BR", { timeZone: "UTC" })}</p>
      <div className="mt-3 flex flex-wrap gap-2"><Link to="/ad-library" search={{ aba: "colecoes" }} className={linkAcao}>Abrir coleção</Link><Link to="/ad-library" search={{ aba: "modelar" }} className={linkAcao}>Modelar estrutura</Link></div>
    </li>)}</ul>}
  </PainelComando>;
}

export function OportunidadesResumo({ projectId }: { projectId?: string }) {
  const q = useIncomeOpportunities(projectId);
  const items = (q.data ?? []).slice(0, 3);
  return <PainelComando titulo="Oportunidades de renda" rotulo="Registros do projeto" acao={<div className="flex flex-wrap gap-2"><AtualizarResumo nome="oportunidades" ativo={Boolean(projectId)} carregando={q.isFetching} atualizar={() => { void q.refetch(); }} /><Link to="/oportunidades-renda" className={linkAcao}>Ver oportunidades</Link></div>}>
    {!projectId ? <Led id="oportunidades-projeto" estado="espera" rotulo="Aguardando projeto" /> : q.isPending ? <Esqueleto linhas={3} /> : q.isError ? <Led id="oportunidades-erro" estado="erro" rotulo="Oportunidades não verificadas" /> : !items.length ? <EstadoVazio icone={Search} titulo="Nenhuma oportunidade cadastrada" texto="Nenhuma oportunidade foi registrada neste projeto." acao={<Link to="/oportunidades-renda" className={linkAcao}>Investigar oportunidade</Link>} /> : <ul className="grid gap-3">{items.map(item => <li key={item.id} className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-start gap-2"><h3 className="min-w-0 flex-1 break-words text-sm font-semibold text-foreground">{item.name}</h3><SeloDado selo="MANUAL" /></div>
      <div className="mt-2"><Led id={`renda-${item.id}`} estado={item.riskLevel === "alto" ? "erro" : item.riskLevel === "atencao" ? "aviso" : "espera"} rotulo={STATUS_LABEL[item.status]} detalhe={item.riskLevel === "baixo" ? "Checklist registrado; resultado financeiro não verificado" : "Revisão de risco necessária"} /></div>
      <p className="mt-2 text-xs text-muted-foreground">Fonte: cadastro manual · {new Date(item.updatedAt).toLocaleDateString("pt-BR", { timeZone: "UTC" })}</p>
      <div className="mt-3 flex flex-wrap gap-2"><Link to="/oportunidades-renda" className={linkAcao}>Revisar ficha</Link><Link to="/oportunidades-renda" className={linkAcao}>Conferir riscos</Link></div>
    </li>)}</ul>}
  </PainelComando>;
}
