import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildAll,
  createReferral,
  getSitemap,
  listContent,
  listOffers,
  listPages,
  pingIndexNow,
  referralStats,
  saveOffer,
  type ContentItem,
  type Offer,
  type Page,
  type Referral,
} from "./api";

type Tab = "oferta" | "paginas" | "conteudo" | "indicacao";

const emptyOffer = {
  product: "",
  audience: "",
  pain: "",
  outcome: "",
  price: "",
  link: "",
  proof: "",
  niche: "",
};

export function OrganicEngine() {
  const [tab, setTab] = useState<Tab>("oferta");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [offerId, setOfferId] = useState("");
  const [form, setForm] = useState({ ...emptyOffer });
  const [pages, setPages] = useState<Page[]>([]);
  const [content, setContent] = useState<ContentItem[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [totals, setTotals] = useState({ clicks: 0, conversions: 0 });
  const [host, setHost] = useState("");
  const [indexKey, setIndexKey] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState("");
  const [log, setLog] = useState("");

  const selected = useMemo(() => offers.find((o) => o.id === offerId) ?? null, [offers, offerId]);

  const reload = useCallback(async (id: string) => {
    if (!id) return;
    const [p, c] = await Promise.all([listPages(id), listContent(id)]);
    setPages(p);
    setContent(c);
  }, []);

  const loadReferrals = useCallback(async () => {
    try {
      const data = await referralStats();
      setReferrals(data.referrals);
      setTotals({ clicks: data.total_clicks, conversions: data.total_conversions });
    } catch {
      /* silencioso */
    }
  }, []);

  useEffect(() => {
    listOffers()
      .then((list) => {
        setOffers(list);
        if (list[0]) setOfferId(list[0].id);
      })
      .catch((error) => setLog(`Erro: ${(error as Error).message}`));
  }, []);

  useEffect(() => {
    reload(offerId);
  }, [offerId, reload]);

  useEffect(() => {
    loadReferrals();
  }, [loadReferrals]);

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setLog("Copiado.");
    } catch {
      setLog("Não deu para copiar.");
    }
  }

  async function handleSaveOffer() {
    setBusy("offer");
    try {
      const offer = await saveOffer({
        product: form.product.trim(),
        audience: form.audience.trim(),
        pain: form.pain.trim(),
        outcome: form.outcome.trim(),
        price: form.price.trim() || undefined,
        link: form.link.trim(),
        proof: form.proof.trim() || undefined,
        niche: form.niche.trim() || undefined,
      });
      setOffers((list) => [offer, ...list]);
      setOfferId(offer.id);
      setForm({ ...emptyOffer });
      setLog("Oferta salva.");
      setTab("paginas");
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    } finally {
      setBusy("");
    }
  }

  async function handleBuild() {
    if (!offerId) return setLog("Salve a oferta primeiro.");
    setBusy("build");
    setLog("Gerando páginas, conteúdo e calendário...");
    try {
      const result = await buildAll(offerId);
      await reload(offerId);
      setLog(`${result.pages} páginas, ${result.items} peças de conteúdo, ${result.scheduled} agendadas.`);
      setTab("paginas");
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    } finally {
      setBusy("");
    }
  }

  async function handleSitemap() {
    if (!offerId || !host) return setLog("Informe o domínio para gerar o sitemap.");
    try {
      const { xml } = await getSitemap(offerId, host);
      const blob = new Blob([xml], { type: "application/xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sitemap.xml";
      a.click();
      URL.revokeObjectURL(url);
      setLog("sitemap.xml baixado. Suba na raiz do site.");
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    }
  }

  async function handleIndexNow() {
    if (!host || !indexKey || !pages.length) return setLog("Preencha domínio, chave e gere as páginas.");
    const base = host.startsWith("http") ? host.replace(/\/$/, "") : `https://${host.replace(/\/$/, "")}`;
    const urls = pages.map((p) => `${base}/${p.slug}`);
    setBusy("index");
    try {
      const result = await pingIndexNow(host, indexKey, urls);
      setLog(`IndexNow: HTTP ${result.status}. ${urls.length} URLs enviadas.`);
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    } finally {
      setBusy("");
    }
  }

  async function handleReferral() {
    if (!offerId) return setLog("Selecione a oferta.");
    try {
      const result = await createReferral(offerId, label.trim() || "link principal", 0);
      setLabel("");
      await loadReferrals();
      await copy(result.link);
      setLog(`Link criado: ${result.link}`);
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    }
  }

  const byPlatform = useMemo(() => {
    const map = new Map<string, ContentItem[]>();
    for (const item of content) {
      map.set(item.platform, [...(map.get(item.platform) ?? []), item]);
    }
    return [...map.entries()];
  }, [content]);

  return (
    <div className="space-y-6 text-white/85">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={offerId}
          onChange={(e) => setOfferId(e.target.value)}
          className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
        >
          <option value="">Selecionar oferta</option>
          {offers.map((o) => (
            <option key={o.id} value={o.id}>
              {o.product}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleBuild}
          disabled={busy === "build" || !offerId}
          className="rounded-lg bg-[#00C853] px-4 py-2 text-sm font-bold text-black disabled:opacity-50"
        >
          {busy === "build" ? "Gerando..." : "Gerar tudo"}
        </button>
        <span className="text-xs text-white/40">{selected ? selected.product : "nenhuma oferta"}</span>
      </div>

      <nav className="flex flex-wrap gap-1 border-b border-white/10">
        {(["oferta", "paginas", "conteudo", "indicacao"] as Tab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`rounded-t-lg px-4 py-2 text-sm capitalize ${
              tab === item ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80"
            }`}
          >
            {item}
          </button>
        ))}
      </nav>

      {log && (
        <p className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs text-white/70">{log}</p>
      )}

      {tab === "oferta" && (
        <section className="grid gap-3 rounded-xl border border-white/10 bg-[#0D0E12] p-4 sm:grid-cols-2">
          <Field label="Produto" value={form.product} onChange={(v) => set({ product: v })} />
          <Field label="Nicho (opcional)" value={form.niche} onChange={(v) => set({ niche: v })} />
          <Field label="Público" value={form.audience} onChange={(v) => set({ audience: v })} placeholder="donos de loja de roupa" />
          <Field label="Dor" value={form.pain} onChange={(v) => set({ pain: v })} placeholder="perder venda no WhatsApp" />
          <Field label="Resultado" value={form.outcome} onChange={(v) => set({ outcome: v })} placeholder="fechar mais pedidos" />
          <Field label="Preço" value={form.price} onChange={(v) => set({ price: v })} placeholder="R$ 47" />
          <Field label="Link da oferta (https)" value={form.link} onChange={(v) => set({ link: v })} />
          <Field label="Prova (opcional)" value={form.proof} onChange={(v) => set({ proof: v })} placeholder="depoimento real" />
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={handleSaveOffer}
              disabled={busy === "offer"}
              className="rounded-lg bg-[#00C853] px-5 py-2.5 text-sm font-bold text-black disabled:opacity-50"
            >
              {busy === "offer" ? "Salvando..." : "Salvar oferta"}
            </button>
          </div>
        </section>
      )}

      {tab === "paginas" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#0D0E12] p-4">
            <input
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="seudominio.com"
              className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            />
            <input
              value={indexKey}
              onChange={(e) => setIndexKey(e.target.value)}
              placeholder="chave IndexNow"
              className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            />
            <button
              type="button"
              onClick={handleSitemap}
              className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white hover:bg-white/5"
            >
              Baixar sitemap
            </button>
            <button
              type="button"
              onClick={handleIndexNow}
              disabled={busy === "index"}
              className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
            >
              {busy === "index" ? "Enviando..." : "Avisar busca (IndexNow)"}
            </button>
          </div>

          {!pages.length && <p className="text-sm text-white/40">Nenhuma página ainda. Clique em Gerar tudo.</p>}

          {pages.map((page) => (
            <article key={page.id} className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/60">
                  {page.page_type}
                </span>
                <span className="font-mono text-xs text-[#00E676]">/{page.slug}</span>
                <button
                  type="button"
                  onClick={() => copy(`https://${host.replace(/^https?:\/\//, "").replace(/\/$/, "")}/${page.slug}`)}
                  className="ml-auto text-xs text-white/40 hover:text-white"
                >
                  copiar URL
                </button>
              </div>
              <h3 className="mt-2 font-semibold text-white">{page.title}</h3>
              <p className="mt-1 text-xs text-white/45">{page.meta_description}</p>
              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-white/60">ver página</summary>
                <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 text-xs text-white/70">
                  {page.body_md}
                </pre>
              </details>
            </article>
          ))}
        </section>
      )}

      {tab === "conteudo" && (
        <section className="space-y-4">
          {!content.length && <p className="text-sm text-white/40">Nenhum conteúdo ainda. Clique em Gerar tudo.</p>}
          {byPlatform.map(([platform, items]) => (
            <div key={platform}>
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#00E676]">
                {platform} · {items.length}
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {items.map((item) => (
                  <article key={item.id} className="rounded-lg border border-white/10 bg-[#0D0E12] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-white/40">{item.angle}</span>
                      {item.scheduled_for && (
                        <span className="text-[10px] text-white/40">
                          {new Date(item.scheduled_for).toLocaleString("pt-BR")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-white">{item.hook}</p>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-white/50">roteiro</summary>
                      <pre className="mt-2 whitespace-pre-wrap text-xs text-white/70">{item.script}</pre>
                    </details>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copy(`${item.caption}\n\n${item.cta}\n\n${item.hashtags.map((h) => `#${h}`).join(" ")}`)}
                        className="rounded border border-white/15 px-2 py-1 text-[11px] text-white/70 hover:bg-white/5"
                      >
                        copiar legenda
                      </button>
                      <button
                        type="button"
                        onClick={() => copy(item.script)}
                        className="rounded border border-white/15 px-2 py-1 text-[11px] text-white/70 hover:bg-white/5"
                      >
                        copiar roteiro
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === "indicacao" && (
        <section className="space-y-3">
          <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-[#0D0E12] p-4">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="nome do link (ex: lista de clientes)"
              className="min-w-[240px] flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            />
            <button
              type="button"
              onClick={handleReferral}
              className="rounded-lg bg-[#00C853] px-4 py-2 text-sm font-bold text-black"
            >
              Criar link
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Stat label="Cliques" value={totals.clicks} />
            <Stat label="Conversões" value={totals.conversions} />
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-sm">
              <thead className="bg-black/30 text-left text-xs uppercase tracking-wider text-white/40">
                <tr>
                  <th className="p-3">Código</th>
                  <th className="p-3">Nome</th>
                  <th className="p-3">Cliques</th>
                  <th className="p-3">Conv.</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {referrals.map((r) => (
                  <tr key={r.id} className="border-t border-white/5">
                    <td className="p-3 font-mono text-xs text-[#00E676]">{r.code}</td>
                    <td className="p-3 text-white/70">{r.label ?? "—"}</td>
                    <td className="p-3">{r.clicks}</td>
                    <td className="p-3">{r.conversions}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() =>
                          copy(`${location.origin}/functions/v1/organic-engine?r=${r.code}`)
                        }
                        className="text-xs text-white/40 hover:text-white"
                      >
                        copiar link
                      </button>
                    </td>
                  </tr>
                ))}
                {!referrals.length && (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-xs text-white/40">
                      Nenhum link ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="text-xs text-white/50">
      {label}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#00C853]/50"
      />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#0D0E12] p-3">
      <div className="text-xs uppercase tracking-wider text-white/40">{label}</div>
      <div className="text-xl font-bold text-white">{value}</div>
    </div>
  );
}
