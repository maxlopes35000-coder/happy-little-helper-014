import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BookmarkPlus, ExternalLink, FolderPlus, Image as ImageIcon, Import, KeyRound, Layers, Loader2, RefreshCw, Search, Trash2, Video, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { AdDetailDrawer } from "../components/ad-library/AdDetailDrawer";
import { LibrarySourcesWizard } from "../components/ad-library/LibrarySourcesWizard";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "../integrations/supabase/client";
import { classifySaturation } from "../services/meta-ad-library-intelligence";
import {
  analyzeObservedAd, buildModelingBrief, clampSaturationRange, DEFAULT_SATURATION_RANGE, longevityRank,
  parseAdLibraryReference, publicAdLibraryUrl, type ModelingStructure, type SaturationRange,
} from "../services/ad-library-reference";
import {
  useAdCollections, useAdReferenceItems, useAddAdReference, useCreateAdCollection, useDeleteAdCollection,
  useDeleteAdReference, useUpdateAdReferenceStructure, type AdReferenceItem,
} from "../lib/ad-collections";

type Tab = "em-alta" | "colecoes" | "modelar";

export const Route = createFileRoute("/ad-library")({
  validateSearch: (search: Record<string, unknown>): { aba?: Tab } => {
    const aba = search.aba;
    return aba === "colecoes" || aba === "modelar" ? { aba } : {};
  },
  head: () => ({
    meta: [
      { title: "Biblioteca de Anúncios — NINJA PROMAX" },
      { name: "description", content: "Pesquise anúncios públicos da Meta, salve referências em coleções e modele a estrutura para criar um criativo original." },
      { property: "og:title", content: "Biblioteca de Anúncios — NINJA PROMAX" },
      { property: "og:description", content: "Referências de anúncios com fonte, saturação estimada e modelagem de estrutura." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdLibraryPage,
});

type Offer = {
  offerId: string;
  offerName: string;
  libraryId: string;
  sourceUrl: string;
  deliveryStart: string | null;
  saturation: { activeDistinctAds: number | null; label: string; explanation: string };
  longevity: string;
  platforms: string[];
  mediaType: string | null;
  ninjaScore: number;
  analysis: { gatilhos: string[]; formatoCriativo: string; estruturaOferta: string; entrega: string };
  firstSeenAt: string;
  lastSeenAt: string;
};
type SearchResponse = { connected?: boolean; message?: string; setup?: { metaAppConfigured?: boolean }; offers?: Offer[] };
type Filters = { query: string; country: string; mediaType: string; activeStatus: string };
type ModelSource = { libraryId?: string | null; pageName?: string | null; itemId?: string; structure?: Partial<ModelingStructure>; mediaType?: string | null; platforms?: string[] };

const SAT_KEY = "ninja.adLibrary.saturation";
const MODEL_KEY = "ninja.adLibrary.modelSource";
const MEDIA_LABEL: Record<string, string> = { VIDEO: "Vídeo", IMAGE: "Imagem", MEME: "Meme", NONE: "Sem mídia" };

function friendlyError(error: unknown): string {
  const msg = error instanceof Error ? error.message : "";
  if (/row-level security|permission|42501/i.test(msg)) return "Seu papel neste projeto não permite editar coleções.";
  if (/coleção|anúncio|projeto|nome/i.test(msg)) return msg;
  return msg ? `Não foi possível concluir. Causa: ${msg.slice(0, 160)}. Se continuar, copie esta mensagem e cole no chat.` : "Não foi possível concluir: o servidor não informou o motivo. Confira a internet e repita; se continuar, avise no chat.";
}

function useProjectId() {
  return useQuery({
    queryKey: ["current-project-id"],
    queryFn: async () => {
      const { data } = await supabase.from("projects").select("id").order("created_at", { ascending: true }).limit(1).maybeSingle();
      return data?.id ?? null;
    },
  });
}

function AdLibraryPage() {
  const { aba } = Route.useSearch();
  const tab: Tab = aba ?? "em-alta";
  const navigate = useNavigate();
  const project = useProjectId();
  const projectId = project.data ?? undefined;
  const [modelSource, setModelSource] = useState<ModelSource>();

  function goTab(next: Tab) {
    void navigate({ to: "/ad-library", search: next === "em-alta" ? {} : { aba: next } });
  }
  function startModeling(source: ModelSource) {
    setModelSource(source);
    // Kept for the session so the chosen reference survives the tab switch / a reload.
    try { window.sessionStorage.setItem(MODEL_KEY, JSON.stringify(source)); } catch { /* ignore */ }
    goTab("modelar");
  }
  useEffect(() => {
    if (modelSource) return;
    try {
      const raw = window.sessionStorage.getItem(MODEL_KEY);
      if (raw) setModelSource(JSON.parse(raw) as ModelSource);
    } catch { /* ignore */ }
  }, [tab, modelSource]);
  function chooseSource(source: ModelSource) {
    setModelSource(source);
    try { window.sessionStorage.setItem(MODEL_KEY, JSON.stringify(source)); } catch { /* ignore */ }
  }

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader eyebrow="BIBLIOTECA DE ANÚNCIOS" title="Referências de anúncios" description="Anúncios públicos da Biblioteca da Meta, com fonte e data. Salve referências em coleções e modele só a estrutura para criar um criativo original seu." />
        {!project.isLoading && !projectId && tab !== "em-alta" ? (
          <Notice tone="warn" className="mt-5">Nenhum projeto encontrado na sua conta. Conclua o onboarding para salvar coleções.</Notice>
        ) : null}
        <div className="mt-5">
          {tab === "em-alta" ? <TrendingTab projectId={projectId} onModel={startModeling} /> : null}
          {tab === "colecoes" ? <CollectionsTab projectId={projectId} onModel={startModeling} /> : null}
          {tab === "modelar" ? <ModelTab projectId={projectId} source={modelSource} onSource={chooseSource} /> : null}
        </div>
      </main>
    </AppShell>
  );
}

/* ---------------------------------- EM ALTA ---------------------------------- */

function TrendingTab({ projectId, onModel }: { projectId?: string | undefined; onModel: (s: ModelSource) => void }) {
  const [draft, setDraft] = useState<Filters>({ query: "", country: "BR", mediaType: "ALL", activeStatus: "ACTIVE" });
  const [filters, setFilters] = useState<Filters>(draft);
  const [sortBy, setSortBy] = useState<"score" | "saturation" | "longevity">("score");
  const [range, setRange] = useState<SaturationRange>(DEFAULT_SATURATION_RANGE);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAT_KEY);
      if (raw) { const v = JSON.parse(raw) as SaturationRange; setRange(clampSaturationRange(v.healthyMin, v.healthyMax)); }
    } catch { /* ignore */ }
  }, []);
  function updateRange(min: unknown, max: unknown) {
    const next = clampSaturationRange(min, max);
    setRange(next);
    try { window.localStorage.setItem(SAT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  const search = useQuery({
    queryKey: ["offer-mining", filters],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<SearchResponse> => {
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token;
      const response = await fetch("/api/offer-mining/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ searchTerms: filters.query, country: filters.country, mediaType: filters.mediaType, activeStatus: filters.activeStatus, adType: "ALL", ...range }),
      });
      const data = (await response.json().catch(() => ({}))) as SearchResponse;
      if (!response.ok && !Array.isArray(data.offers)) throw new Error(data.message || "Falha ao consultar a Meta.");
      return { ...data, offers: Array.isArray(data.offers) ? data.offers : [] };
    },
  });

  const offers = search.data?.offers ?? [];
  const visible = useMemo(() => {
    const term = draft.query.trim().toLowerCase();
    const list = offers
      .map((o) => ({ ...o, sat: classifySaturation(o.saturation.activeDistinctAds, range) }))
      .filter((o) => !term || o.offerName.toLowerCase().includes(term) || o.analysis.gatilhos.join(" ").toLowerCase().includes(term));
    return list.sort((a, b) =>
      sortBy === "saturation" ? (b.sat.index ?? -1) - (a.sat.index ?? -1)
      : sortBy === "longevity" ? longevityRank(b.longevity) - longevityRank(a.longevity) || (a.deliveryStart ?? "9").localeCompare(b.deliveryStart ?? "9")
      : b.ninjaScore - a.ninjaScore);
  }, [offers, draft.query, sortBy, range]);

  const metaPublicSearch = `https://www.facebook.com/ads/library/?active_status=${draft.activeStatus === "ALL" ? "all" : draft.activeStatus.toLowerCase()}&ad_type=all&country=${draft.country}&media_type=${draft.mediaType.toLowerCase()}&q=${encodeURIComponent(draft.query)}`;
  const connected = search.data?.connected === true;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <LibrarySourcesWizard facts={{ metaLibraryConnected: search.isSuccess ? connected : undefined, metaLibraryError: search.isError ? friendlyError(search.error) : undefined, metaAppConfigured: search.data?.setup?.metaAppConfigured === true }} publicUrl={metaPublicSearch} onImport={() => setImportOpen(true)} />
        <span className="text-xs text-muted-foreground">Ranking de SINAIS, não de lucro.</span>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setFilters(draft); }} className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_repeat(3,auto)_auto]">
        <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-background px-3 sm:col-span-2 lg:col-span-1">
          <Search size={16} className="text-muted-foreground" aria-hidden />
          <span className="sr-only">Palavra-chave</span>
          <input value={draft.query} onChange={(e) => setDraft({ ...draft, query: e.target.value })} placeholder="Palavra-chave, nicho ou nome da página" className="w-full bg-transparent text-sm outline-none" />
        </label>
        <Select label="País" value={draft.country} onChange={(v) => setDraft({ ...draft, country: v })} options={[["BR", "Brasil"], ["US", "Estados Unidos"], ["PT", "Portugal"], ["ES", "Espanha"], ["MX", "México"], ["ALL", "Todos"]]} />
        <Select label="Mídia" value={draft.mediaType} onChange={(v) => setDraft({ ...draft, mediaType: v })} options={[["ALL", "Toda mídia"], ["VIDEO", "Vídeo"], ["IMAGE", "Imagem"], ["MEME", "Meme"]]} />
        <Select label="Status" value={draft.activeStatus} onChange={(v) => setDraft({ ...draft, activeStatus: v })} options={[["ACTIVE", "Ativos"], ["ALL", "Todos"], ["INACTIVE", "Inativos"]]} />
        <div className="flex gap-2">
          <button type="submit" className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
            {search.isFetching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} Buscar
          </button>
          <button type="button" onClick={() => void search.refetch()} aria-label="Atualizar resultados" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-3 text-muted-foreground hover:text-foreground"><RefreshCw size={15} /></button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm">
        <Select label="Ordenar por" value={sortBy} onChange={(v) => setSortBy(v as typeof sortBy)} options={[["score", "Nota NINJA"], ["saturation", "Saturação"], ["longevity", "Tempo no ar"]]} />
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>Faixa saudável de saturação:</span>
          <input aria-label="Mínimo de anúncios ativos" type="number" min={1} value={range.healthyMin} onChange={(e) => updateRange(e.target.value, range.healthyMax)} className="h-9 w-16 rounded-md border border-border bg-background px-2 text-center text-foreground" />
          <span>a</span>
          <input aria-label="Máximo de anúncios ativos" type="number" min={1} value={range.healthyMax} onChange={(e) => updateRange(range.healthyMin, e.target.value)} className="h-9 w-16 rounded-md border border-border bg-background px-2 text-center text-foreground" />
          <span>anúncios ativos</span>
          <Badge>ESTIMATIVA</Badge>
        </div>
        <button type="button" onClick={() => setImportOpen((v) => !v)} className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-foreground hover:border-primary/50"><Import size={15} /> Importar anúncio</button>
      </div>

      {importOpen ? <ImportPanel projectId={projectId} onDone={() => setImportOpen(false)} /> : null}

      {search.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl border border-border bg-card" />)}</div>
      ) : search.isError ? (
        <Notice tone="error">Não foi possível consultar a Biblioteca da Meta agora. Tente atualizar em alguns instantes.</Notice>
      ) : !connected ? (
        <ConnectMetaPanel message={search.data?.message} metaAppConfigured={search.data?.setup?.metaAppConfigured === true} publicSearchUrl={metaPublicSearch} onImport={() => setImportOpen(true)} />
      ) : visible.length === 0 ? (
        <Notice>
          A Meta não retornou anúncios para estes filtros{search.data?.message ? ` (${search.data.message})` : ""}. Tente outra palavra-chave, outro país ou “Todos” no status.{" "}
          <a href={metaPublicSearch} target="_blank" rel="noreferrer" className="underline">Abrir a mesma busca na Biblioteca pública da Meta</a>.
        </Notice>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">{visible.length} oferta(s) agrupada(s) · fonte: API oficial da Biblioteca de Anúncios da Meta (OBSERVADO). Nota NINJA e saturação são ESTIMATIVA.</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((offer) => (
              <OfferCard key={offer.offerId} offer={offer} sat={offer.sat} projectId={projectId}
                onModel={() => onModel({ libraryId: offer.libraryId, pageName: offer.offerName, mediaType: offer.mediaType, platforms: offer.platforms, structure: offer.analysis })} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ConnectMetaPanel({ message, metaAppConfigured, publicSearchUrl, onImport }: { message?: string | undefined; metaAppConfigured: boolean; publicSearchUrl: string; onImport: () => void }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2"><KeyRound size={18} className="text-primary" /><h2 className="font-semibold">A busca automática ainda não está ligada</h2></div>
      <p className="mt-2 text-sm text-muted-foreground">{message ?? "Meta Ad Library aguardando autorização."} Por isso nenhum anúncio aparece aqui — não mostramos anúncios inventados.</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
        <li>Na Meta, a API da Biblioteca de Anúncios exige conta de desenvolvedor com identidade verificada.</li>
        <li>Com o acesso liberado, a chave de acesso da Biblioteca é salva com segurança no servidor do NINJA PROMAX.{metaAppConfigured ? " O app da Meta já está configurado; falta só essa autorização." : ""}</li>
        <li>Depois disso, “Buscar” traz os anúncios públicos com data, plataformas e saturação estimada.</li>
      </ol>
      <div className="mt-5 flex flex-wrap gap-2">
        <a href={publicSearchUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"><ExternalLink size={15} /> Buscar na Biblioteca pública da Meta</a>
        <button type="button" onClick={onImport} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm hover:border-primary/50"><Import size={15} /> Importar um anúncio pelo link</button>
        <Link to="/integrations" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm hover:border-primary/50">Ver integrações</Link>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Enquanto isso, você pode abrir a Biblioteca pública da Meta, copiar o link de um anúncio e importá-lo para uma coleção.</p>
    </section>
  );
}

function OfferCard({ offer, sat, projectId, onModel }: { offer: Offer; sat: ReturnType<typeof classifySaturation>; projectId?: string | undefined; onModel: () => void }) {
  const [saveOpen, setSaveOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  const MediaIcon = offer.mediaType === "VIDEO" ? Video : offer.mediaType === "IMAGE" ? ImageIcon : Layers;
  const satTone = sat.label === "SATURADO" ? "text-warning" : sat.label === "FAIXA SAUDÁVEL" ? "text-foreground" : "text-muted-foreground";
  return (
    <article className="flex flex-col rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-background"><MediaIcon size={18} className="text-primary" aria-hidden /></div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold" title={offer.offerName}>{offer.offerName}</h3>
          <p className="text-xs text-muted-foreground">#{offer.libraryId} · {offer.mediaType ? MEDIA_LABEL[offer.mediaType] ?? offer.mediaType : "formato não informado"} · {offer.platforms.join(", ") || "plataforma não informada"}</p>
        </div>
        <div className="text-right"><p className="text-lg font-bold">{offer.ninjaScore}</p><Badge>ESTIMADO</Badge></div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-border p-2"><dt className="text-muted-foreground">Saturação <Badge>ESTIMATIVA</Badge></dt><dd className={`mt-1 font-semibold ${satTone}`}>{sat.index ?? "—"} · {sat.label}</dd></div>
        <div className="rounded-lg border border-border p-2"><dt className="text-muted-foreground">Tempo no ar</dt><dd className="mt-1 font-semibold">{offer.longevity}{offer.deliveryStart ? ` · desde ${new Date(offer.deliveryStart).toLocaleDateString("pt-BR")}` : ""}</dd></div>
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">{sat.explanation} Contagem feita sobre os anúncios retornados nesta busca.</p>
      <p className="mt-2 text-xs"><span className="text-muted-foreground">Gatilhos:</span> {offer.analysis.gatilhos.join(", ")}</p>
      <div className="mt-4 flex flex-wrap gap-2 pt-1">
        <button type="button" onClick={() => setDetail(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs hover:border-primary/50">Detalhes</button>
        <a href={offer.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs hover:border-primary/50"><ExternalLink size={13} /> Ver na Meta</a>
        <button type="button" onClick={() => setSaveOpen((v) => !v)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs hover:border-primary/50"><BookmarkPlus size={13} /> Salvar</button>
        <button type="button" onClick={onModel} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"><WandSparkles size={13} /> Modelar</button>
      </div>
      {saveOpen ? (
        <SaveToCollection projectId={projectId} onSaved={() => setSaveOpen(false)} reference={{
          source: "meta_ad_library", libraryId: offer.libraryId, libraryUrl: publicAdLibraryUrl(offer.libraryId), pageName: offer.offerName,
          mediaType: offer.mediaType, platforms: offer.platforms, structure: offer.analysis,
        }} />
      ) : null}
      {detail ? <AdDetailDrawer onClose={() => setDetail(false)} onModel={onModel} ad={{ title: offer.offerName, libraryId: offer.libraryId, libraryUrl: offer.sourceUrl, seal: "OBSERVADO", mediaType: offer.mediaType ? MEDIA_LABEL[offer.mediaType] ?? offer.mediaType : null, platforms: offer.platforms, deliveryStart: offer.deliveryStart, activeVariations: offer.saturation.activeDistinctAds, triggers: offer.analysis.gatilhos, offerStructure: offer.analysis.estruturaOferta }} /> : null}
    </article>
  );
}

/* --------------------------------- IMPORTAR --------------------------------- */

function ImportPanel({ projectId, onDone }: { projectId?: string | undefined; onDone: () => void }) {
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState("");
  const parsed = link.trim() ? parseAdLibraryReference(link) : null;
  const invalid = link.trim().length > 0 && !parsed;
  return (
    <section className="rounded-xl border border-primary/30 bg-card p-4">
      <h2 className="font-semibold">Importar anúncio pelo link</h2>
      <p className="mt-1 text-xs text-muted-foreground">Cole o link de um anúncio da Biblioteca pública da Meta (facebook.com/ads/library/?id=…) ou só o número do anúncio. Guardamos o link e suas anotações — nunca o arquivo ou o texto do anúncio.</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="text-xs text-muted-foreground">Link ou ID
          <input value={link} onChange={(e) => setLink(e.target.value)} aria-invalid={invalid} placeholder="https://www.facebook.com/ads/library/?id=…" className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
          {invalid ? <span className="mt-1 block text-destructive">Link inválido. Use um link da Biblioteca de Anúncios da Meta com “?id=”.</span> : null}
        </label>
        <label className="text-xs text-muted-foreground">Anotações (opcional)
          <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder="Ex.: gancho forte nos 3 primeiros segundos" className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
        </label>
      </div>
      {parsed ? (
        <SaveToCollection projectId={projectId} onSaved={() => { setLink(""); setNotes(""); onDone(); }}
          reference={{ source: "manual_import", libraryId: parsed.libraryId, libraryUrl: parsed.libraryUrl, notes }} />
      ) : null}
    </section>
  );
}

function SaveToCollection({ projectId, reference, onSaved }: { projectId?: string | undefined; reference: Omit<Parameters<ReturnType<typeof useAddAdReference>["mutate"]>[0], "collectionId">; onSaved: () => void }) {
  const collections = useAdCollections(projectId);
  const create = useCreateAdCollection(projectId);
  const add = useAddAdReference(projectId);
  const [selected, setSelected] = useState("");
  const [newName, setNewName] = useState("");
  const busy = create.isPending || add.isPending;

  if (!projectId) return <Notice tone="warn" className="mt-3">Entre na sua conta e tenha um projeto para salvar referências.</Notice>;

  async function save() {
    try {
      let collectionId = selected;
      if (!collectionId) {
        if (!newName.trim()) { toast.error("Escolha uma coleção ou dê nome a uma nova."); return; }
        collectionId = (await create.mutateAsync(newName)).id;
      }
      await add.mutateAsync({ ...reference, collectionId });
      toast.success("Anúncio salvo na coleção.");
      onSaved();
    } catch (error) {
      toast.error(friendlyError(error));
    }
  }

  return (
    <div className="mt-3 grid gap-2 rounded-lg border border-border bg-background p-3 sm:grid-cols-[1fr_1fr_auto]">
      <label className="text-xs text-muted-foreground">Coleção
        <select value={selected} onChange={(e) => setSelected(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-border bg-card px-2 text-sm text-foreground">
          <option value="">+ Nova coleção</option>
          {(collections.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {!selected ? (
        <label className="text-xs text-muted-foreground">Nome da nova coleção
          <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} placeholder="Ex.: Ganchos de emagrecimento" className="mt-1 h-10 w-full rounded-md border border-border bg-card px-2 text-sm text-foreground" />
        </label>
      ) : <div />}
      <button type="button" disabled={busy} onClick={() => void save()} className="inline-flex min-h-10 items-center justify-center gap-2 self-end rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
        {busy ? <Loader2 size={14} className="animate-spin" /> : <BookmarkPlus size={14} />} Salvar
      </button>
    </div>
  );
}

/* --------------------------------- COLEÇÕES --------------------------------- */

function CollectionsTab({ projectId, onModel }: { projectId?: string | undefined; onModel: (s: ModelSource) => void }) {
  const collections = useAdCollections(projectId);
  const items = useAdReferenceItems(projectId);
  const create = useCreateAdCollection(projectId);
  const removeCollection = useDeleteAdCollection(projectId);
  const removeItem = useDeleteAdReference(projectId);
  const [name, setName] = useState("");
  const [importOpen, setImportOpen] = useState(false);

  if (!projectId) return null;

  async function createCollection() {
    try { await create.mutateAsync(name); setName(""); toast.success("Coleção criada."); } catch (error) { toast.error(friendlyError(error)); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-4">
        <label className="min-w-0 flex-1"><span className="sr-only">Nome da coleção</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Nome da nova coleção" className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm" />
        </label>
        <button type="button" disabled={create.isPending || !name.trim()} onClick={() => void createCollection()} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"><FolderPlus size={15} /> Criar coleção</button>
        <button type="button" onClick={() => setImportOpen((v) => !v)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm hover:border-primary/50"><Import size={15} /> Importar anúncio</button>
      </div>
      {importOpen ? <ImportPanel projectId={projectId} onDone={() => setImportOpen(false)} /> : null}

      {collections.isLoading || items.isLoading ? (
        <div className="h-40 animate-pulse rounded-xl border border-border bg-card" aria-busy="true" />
      ) : collections.isError || items.isError ? (
        <Notice tone="error">Não foi possível carregar suas coleções.</Notice>
      ) : (collections.data ?? []).length === 0 ? (
        <Notice>Você ainda não tem coleções. Crie uma acima ou salve um anúncio pela aba “Em alta” ou por “Importar anúncio”.</Notice>
      ) : (
        <div className="space-y-4">
          {(collections.data ?? []).map((collection) => {
            const list = (items.data ?? []).filter((i) => i.collection_id === collection.id);
            return (
              <section key={collection.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold">{collection.name} <span className="text-xs font-normal text-muted-foreground">· {list.length} referência(s)</span></h2>
                  <button type="button" aria-label={`Excluir coleção ${collection.name}`} onClick={() => { if (window.confirm(`Excluir a coleção “${collection.name}” e suas referências?`)) removeCollection.mutate(collection.id, { onError: (e) => toast.error(friendlyError(e)) }); }} className="rounded-md p-2 text-muted-foreground hover:text-destructive"><Trash2 size={15} /></button>
                </div>
                {list.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Coleção vazia.</p> : (
                  <ul className="mt-3 divide-y divide-border">
                    {list.map((item) => <ReferenceRow key={item.id} item={item} onModel={() => onModel({ itemId: item.id, libraryId: item.library_id, pageName: item.page_name, mediaType: item.media_type, platforms: item.platforms, structure: item.structure })} onDelete={() => removeItem.mutate(item.id, { onError: (e) => toast.error(friendlyError(e)) })} />)}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ReferenceRow({ item, onModel, onDelete }: { item: AdReferenceItem; onModel: () => void; onDelete: () => void }) {
  const [detail, setDetail] = useState(false);
  return (
    <li className="flex flex-wrap items-center gap-3 py-3 text-sm">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{item.page_name || (item.library_id ? `Anúncio #${item.library_id}` : "Referência")}</p>
        <p className="text-xs text-muted-foreground">
          {item.source === "manual_import" ? "Importado pelo link" : "Meta Ad Library (OBSERVADO)"} · {new Date(item.created_at).toLocaleDateString("pt-BR")}
          {item.structure?.gatilhos?.length ? ` · gatilhos: ${item.structure.gatilhos.join(", ")}` : " · estrutura ainda não modelada"}
        </p>
        {item.notes ? <p className="mt-1 text-xs text-muted-foreground">“{item.notes}”</p> : null}
      </div>
      <button type="button" onClick={() => setDetail(true)} className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-xs hover:border-primary/50">Detalhes</button>
      {detail ? <AdDetailDrawer onClose={() => setDetail(false)} onModel={onModel} ad={{ title: item.page_name || (item.library_id ? `Anúncio #${item.library_id}` : "Referência"), libraryId: item.library_id, libraryUrl: item.library_url, seal: item.source === "manual_import" ? "MANUAL" : "OBSERVADO", mediaType: item.media_type, platforms: item.platforms, deliveryStart: null, activeVariations: null, triggers: item.structure?.gatilhos ?? [], offerStructure: item.structure?.estruturaOferta, notes: item.notes }} /> : null}
      {item.library_url ? <a href={item.library_url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs hover:border-primary/50"><ExternalLink size={13} /> Abrir</a> : null}
      <button type="button" onClick={onModel} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"><WandSparkles size={13} /> Modelar</button>
      <button type="button" aria-label="Remover referência" onClick={onDelete} className="rounded-md p-2 text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
    </li>
  );
}

/* --------------------------------- MODELAR --------------------------------- */

const FORMAT_OPTIONS: Array<[string, string]> = [["", "Detectar pelo anúncio"], ["Vídeo curto vertical (9:16)", "Vídeo curto vertical (9:16)"], ["Imagem única", "Imagem única"], ["Carrossel", "Carrossel"], ["Vídeo horizontal (16:9)", "Vídeo horizontal (16:9)"]];

function ModelTab({ projectId, source, onSource }: { projectId?: string | undefined; source?: ModelSource | undefined; onSource: (s: ModelSource) => void }) {
  const navigate = useNavigate();
  const items = useAdReferenceItems(projectId);
  const saveStructure = useUpdateAdReferenceStructure(projectId);
  const [observed, setObserved] = useState("");
  const [format, setFormat] = useState("");
  const [structure, setStructure] = useState<ModelingStructure | undefined>();

  useEffect(() => {
    const s = source?.structure;
    setStructure(s?.gatilhos && s.formatoCriativo ? { gatilhos: s.gatilhos, formatoCriativo: s.formatoCriativo, estruturaOferta: s.estruturaOferta ?? "não determinada", entrega: s.entrega ?? "não informada" } : undefined);
    setObserved("");
  }, [source]);

  function analyze() {
    if (!observed.trim() && !format) { toast.error("Descreva o que viu no anúncio ou escolha o formato."); return; }
    setStructure(analyzeObservedAd({ observedText: observed, format, platforms: source?.platforms ?? [] }));
    setObserved(""); // the third-party text is discarded right after the analysis
  }

  function openEditor() {
    if (!structure) return;
    const brief = buildModelingBrief({ libraryId: source?.libraryId ?? null, pageName: source?.pageName ?? null }, structure);
    void navigate({ to: "/creator", search: { brief } });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">1. Escolha a referência</h2>
        <label className="mt-3 block text-xs text-muted-foreground">Referência salva
          <select value={source?.itemId ?? ""} onChange={(e) => {
            const item = (items.data ?? []).find((i) => i.id === e.target.value);
            if (item) onSource({ itemId: item.id, libraryId: item.library_id, pageName: item.page_name, mediaType: item.media_type, platforms: item.platforms, structure: item.structure });
          }} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground">
            <option value="">{source?.libraryId && !source.itemId ? `Anúncio #${source.libraryId} (da busca)` : "Selecione…"}</option>
            {(items.data ?? []).map((i) => <option key={i.id} value={i.id}>{i.page_name || `Anúncio #${i.library_id ?? "?"}`}</option>)}
          </select>
        </label>
        {!source && (items.data ?? []).length === 0 ? <p className="mt-2 text-xs text-muted-foreground">Nenhuma referência salva ainda. Salve um anúncio em “Em alta” ou importe pelo link em “Coleções salvas”.</p> : null}
        {source?.libraryId ? <a href={publicAdLibraryUrl(source.libraryId)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs underline"><ExternalLink size={12} /> Ver anúncio na Meta</a> : null}

        <h2 className="mt-6 font-semibold">2. Leia a estrutura</h2>
        <label className="mt-3 block text-xs text-muted-foreground">Formato
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground">
            {FORMAT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="mt-3 block text-xs text-muted-foreground">O que você viu no anúncio (opcional)
          <textarea value={observed} onChange={(e) => setObserved(e.target.value)} maxLength={3000} rows={5} placeholder="Descreva ou cole o texto que viu. Ele é usado só para identificar gatilhos e é descartado — não é salvo nem enviado ao Editor." className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground" />
        </label>
        <button type="button" onClick={analyze} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm hover:border-primary/50"><WandSparkles size={15} /> Analisar estrutura</button>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2"><h2 className="font-semibold">3. Estrutura identificada</h2><Badge>ESTIMATIVA NINJA</Badge></div>
        {!structure ? (
          <p className="mt-3 text-sm text-muted-foreground">Escolha uma referência e clique em “Analisar estrutura”. Anúncios vindos da busca já trazem a leitura feita sobre os sinais públicos.</p>
        ) : (
          <>
            <dl className="mt-3 space-y-3 text-sm">
              <Row label="Gatilhos">{structure.gatilhos.join(", ")}</Row>
              <Row label="Formato">{structure.formatoCriativo}</Row>
              <Row label="Oferta">{structure.estruturaOferta}</Row>
              <Row label="Entrega">{structure.entrega}</Row>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">O Editor recebe só esta estrutura. Crie um criativo ORIGINAL seu: não baixe nem reutilize arquivo ou texto de terceiros.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={openEditor} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"><WandSparkles size={15} /> Abrir no Editor</button>
              {source?.itemId ? (
                <button type="button" disabled={saveStructure.isPending} onClick={() => saveStructure.mutate({ id: source.itemId!, structure }, { onSuccess: () => toast.success("Estrutura salva na referência."), onError: (e) => toast.error(friendlyError(e)) })} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm hover:border-primary/50 disabled:opacity-50">Salvar estrutura na coleção</button>
              ) : null}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------- UI bits ---------------------------------- */

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<[string, string]> }) {
  return (
    <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent text-foreground outline-none">
        {options.map(([v, l]) => <option key={v} value={v} className="bg-background">{l}</option>)}
      </select>
    </label>
  );
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="ml-1 inline-block rounded border border-border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground">{children}</span>;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="rounded-lg border border-border p-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1">{children}</dd></div>;
}

function Notice({ children, tone, className = "" }: { children: ReactNode; tone?: "warn" | "error"; className?: string }) {
  const border = tone === "error" ? "border-destructive/40" : tone === "warn" ? "border-warning/40" : "border-border";
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border ${border} bg-card p-4 text-sm text-muted-foreground ${className}`}>{children}</div>;
}
