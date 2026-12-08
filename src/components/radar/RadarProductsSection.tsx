import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Languages, Package, Plus } from "lucide-react";
import { listRadarProducts, saveRadarProduct, translateText } from "@/lib/radar-products.functions";
import { withSessionRetry } from "@/lib/session-retry";
import { researchKeywords } from "@/lib/google-ads.functions";
import { DEFAULT_LOW_TICKET_MAX, PLATFORM_LABEL, PRODUCT_PLATFORMS, adLibraryUrl, competitionFor, isLowTicket, rankProducts, type ProductPlatform } from "@/services/radar/product-heat";

const CONNECTED: ProductPlatform[] = []; // No affiliate platform account is connected yet — shown honestly as "aguardando conexão".

export function RadarProductsSection({ projectId, iso2, demandSignals, searchTerm }: { projectId?: string | undefined; iso2: string; demandSignals: number; searchTerm: string }) {
  const list = useServerFn(listRadarProducts);
  const save = useServerFn(saveRadarProduct);
  const qc = useQueryClient();
  const [lowOnly, setLowOnly] = useState(true);
  const [max, setMax] = useState(DEFAULT_LOW_TICKET_MAX);
  const [adding, setAdding] = useState(false);
  const q = useQuery({ queryKey: ["radar-products", projectId, iso2], enabled: !!projectId, retry: false, queryFn: withSessionRetry(() => list({ data: { projectId: projectId!, iso2 } })) });
  const all = q.data?.products ?? [];
  const shown = rankProducts(lowOnly ? all.filter((p) => isLowTicket(p, max)) : all);
  const comp = competitionFor(demandSignals, all.length);

  return (
    <section className="mt-4 border-t border-radar-line pt-3">
      <h4 className="mb-2 flex items-center gap-1.5 font-mono text-[10px] tracking-[.18em] text-radar-muted"><Package size={13} />PRODUTOS VENDENDO BEM</h4>
      <p className={`mb-2 text-[11px] ${comp.state === "pouca" ? "text-radar-positive" : "text-radar-muted"}`}>
        {comp.state === "pouca" ? "Pouca concorrência · " : comp.state === "alta" ? "Concorrência alta · " : ""}{comp.reason}
      </p>
      <label className="mb-2 flex items-center gap-2 text-[11px] text-radar-silver">
        <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
        Só low ticket até
        <input type="number" min={1} value={max} onChange={(e) => setMax(Number(e.target.value) || DEFAULT_LOW_TICKET_MAX)} className="w-14 border border-radar-line bg-transparent px-1" aria-label="Preço máximo low ticket" />
        <span className="text-radar-muted">(na moeda do produto)</span>
      </label>
      {!projectId ? <p className="text-xs text-radar-muted">Escolha um projeto para ver e cadastrar produtos.</p>
        : q.isLoading ? <p className="text-xs text-radar-muted">Carregando…</p>
        : q.isError ? <p role="alert" className="text-xs text-radar-danger">Não foi possível ler os produtos do Radar agora (sessão ou permissão). Nenhum produto foi inventado. <button type="button" onClick={() => void q.refetch()} className="underline">Tentar de novo</button></p>
        : q.data?.error ? <p role="alert" className="text-xs text-radar-danger">{q.data.error}</p>
        : shown.length ? <ul className="space-y-2">{shown.slice(0, 12).map((p) => (
          <li key={p.id} className="border border-radar-line p-2 text-xs">
            <div className="flex justify-between gap-2"><span className="text-radar-silver-bright"><Translatable text={p.title} /></span><span className="shrink-0 font-mono text-[10px] text-radar-muted">{p.origin}</span></div>
            <p className="mt-1 text-radar-muted">{PLATFORM_LABEL[p.platform as ProductPlatform] ?? p.platform} · {p.product_kind === "info" ? "Infoproduto" : "Físico"}{p.price != null ? ` · ${p.price} ${p.currency ?? ""}` : " · sem preço"}{p.commission_pct != null ? ` · comissão ${p.commission_pct}%` : ""}</p>
            {p.affiliate_url ? <a href={p.affiliate_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-radar-silver-bright underline"><ExternalLink size={11} />Abrir para vender</a> : null}
          </li>))}</ul>
        : <p className="text-xs text-radar-muted">{all.length ? "Nenhum produto dentro do filtro low ticket." : "Nenhum produto registrado neste país ainda."}</p>}

      <ul className="mt-2 flex flex-wrap gap-1">{PRODUCT_PLATFORMS.filter((p) => p !== "outro").map((p) => (
        <li key={p} className="border border-radar-line px-1.5 py-0.5 text-[10px] text-radar-muted">{PLATFORM_LABEL[p]}: {CONNECTED.includes(p) ? "conectado" : "aguardando conexão"}</li>
      ))}</ul>
      {CONNECTED.length < PRODUCT_PLATFORMS.length - 1 ? <Link to="/conexoes" className="mt-1 inline-block text-[11px] text-radar-silver underline">Conectar plataformas depois</Link> : null}

      <a href={adLibraryUrl(searchTerm, iso2)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] text-radar-silver underline"><ExternalLink size={11} />Ver anúncios ativos (Biblioteca de Anúncios da Meta) para "{searchTerm}"</a>

      {projectId ? (adding ? <AddForm iso2={iso2} onDone={async (row) => {
        if (!row) return setAdding(false);
        const r = await save({ data: { projectId, row } });
        if (r.ok) { setAdding(false); await qc.invalidateQueries({ queryKey: ["radar-products", projectId, iso2] }); }
        return r.message;
      }} /> : <button type="button" onClick={() => setAdding(true)} className="mt-2 inline-flex items-center gap-1 border border-radar-line px-2 py-1 text-[11px] text-radar-silver"><Plus size={12} />Cadastrar produto à mão</button>) : null}
    </section>
  );
}

type Row = { platform: string; product_kind: string; country_code: string; title: string; price: number | null; currency: string | null; commission_pct: number | null; affiliate_url: string | null };

function AddForm({ iso2, onDone }: { iso2: string; onDone: (row: Row | null) => Promise<string | void> | void }) {
  const [msg, setMsg] = useState("");
  return (
    <form className="mt-2 grid gap-1 text-[11px]" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const num = (k: string) => { const v = String(f.get(k) ?? "").trim(); return v ? Number(v.replace(",", ".")) : null; };
      const m = await onDone({ platform: String(f.get("platform")), product_kind: String(f.get("kind")), country_code: iso2, title: String(f.get("title") ?? ""), price: num("price"), currency: String(f.get("currency") ?? "") || null, commission_pct: num("commission"), affiliate_url: String(f.get("url") ?? "") || null });
      if (m) setMsg(m);
    }}>
      <input name="title" placeholder="Nome do produto" required className="border border-radar-line bg-transparent px-2 py-1" />
      <div className="flex gap-1">
        <select name="platform" className="flex-1 border border-radar-line bg-radar-surface px-1">{PRODUCT_PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}</select>
        <select name="kind" className="flex-1 border border-radar-line bg-radar-surface px-1"><option value="info">Infoproduto</option><option value="fisico">Físico</option></select>
      </div>
      <div className="flex gap-1">
        <input name="price" placeholder="Preço" className="w-1/3 border border-radar-line bg-transparent px-2 py-1" />
        <input name="currency" placeholder="Moeda (BRL)" className="w-1/3 border border-radar-line bg-transparent px-2 py-1" />
        <input name="commission" placeholder="Comissão %" className="w-1/3 border border-radar-line bg-transparent px-2 py-1" />
      </div>
      <input name="url" placeholder="Link de afiliado (https://…)" className="border border-radar-line bg-transparent px-2 py-1" />
      <div className="flex gap-1"><button type="submit" className="border border-radar-silver/40 px-2 py-1 text-radar-silver-bright">Salvar</button><button type="button" onClick={() => void onDone(null)} className="px-2 py-1 text-radar-muted">Cancelar</button></div>
      {msg ? <p className="text-radar-muted">{msg}</p> : null}
    </form>
  );
}

export function Translatable({ text, hideOriginal }: { text: string; hideOriginal?: boolean }) {
  const tr = useServerFn(translateText);
  const [out, setOut] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <span>
      {hideOriginal ? null : text}
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await tr({ data: { text } }).catch(() => ({ ok: false, text: "Não foi possível traduzir agora." })); setOut(r.text); setBusy(false); }} className="ml-1 inline-flex items-center gap-0.5 align-middle text-[10px] text-radar-muted underline" aria-label="Traduzir"><Languages size={10} />{busy ? "…" : "Traduzir"}</button>
      {out ? <span className="block text-[11px] italic text-radar-silver">{out}</span> : null}
    </span>
  );
}

/** Live, read-only Google Ads Keyword Planner lookup for one country. No spend. */
export function LiveKeywordSearch({ iso2 }: { iso2: string }) {
  const run = useServerFn(researchKeywords);
  const [term, setTerm] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Awaited<ReturnType<typeof researchKeywords>> | null>(null);
  return (
    <form className="mt-2 text-[11px]" onSubmit={async (e) => { e.preventDefault(); if (!term.trim()) return; setBusy(true); setRes(await run({ data: { text: term, country: iso2 } }).catch(() => ({ status: "error" as const, message: "Não foi possível pesquisar agora." }))); setBusy(false); }}>
      <div className="flex gap-1">
        <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Pesquisar ao vivo no Google (ex.: renda extra)" className="flex-1 border border-radar-line bg-transparent px-2 py-1" />
        <button type="submit" disabled={busy} className="border border-radar-silver/40 px-2 py-1 text-radar-silver-bright">{busy ? "…" : "Pesquisar"}</button>
      </div>
      {res ? res.status === "ok" ? (
        <ul className="mt-1 space-y-0.5">{[...res.searched, ...res.ideas].slice(0, 10).map((r, i) => (
          <li key={i} className="flex justify-between gap-2"><span className="truncate text-radar-silver-bright">{r.term}</span><span className="shrink-0 text-radar-muted">{r.avgMonthlySearches != null ? `${r.avgMonthlySearches.toLocaleString("pt-BR")}/mês` : "sem volume"}{r.competition ? ` · concorrência ${r.competition}` : ""}</span></li>
        ))}<li className="text-[10px] text-radar-muted">Fonte: Google Ads (Planejador de Palavras-chave) · OBSERVADO · sem gasto</li></ul>
      ) : <p className="mt-1 text-radar-muted">{res.message}</p> : null}
    </form>
  );
}
