import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, Link2, Save, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { useOffers, useProducts, type OfferRow } from "../lib/ninja-crud";
import { externalCheckoutErrorMessage, readExternalCheckout, useClearExternalCheckout, useSaveExternalCheckout } from "../lib/external-connectors";
import { EXTERNAL_PLATFORMS, detectPlatform, platformLabel, type ExternalPlatformId } from "../services/external-checkout";

const TITLE = "Conectores externos — NINJA PROMAX";
const DESCRIPTION = "Aponte cada oferta para o checkout que você já usa (Hotmart, Kiwify, Eduzz, Monetizze, Braip, Ticto, Stripe, Mercado Pago) sem duplicar produto.";

export const Route = createFileRoute("/conectores")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConnectorsPage,
});

function ConnectorsPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const offers = useOffers(projectId);
  const products = useProducts(projectId);
  const save = useSaveExternalCheckout(projectId);

  const productName = useMemo(() => new Map((products.data ?? []).map((p) => [p.id, p.name])), [products.data]);
  const list = offers.data ?? [];
  const withConnector = list.filter((offer) => readExternalCheckout(offer.metadata)).length;

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="VENDAS // CONECTORES"
          title="Conectores externos"
          description="Você já vende em outra plataforma? Cole o link de checkout daquela oferta aqui. O link fica guardado na oferta e pode ser usado como destino do botão de compra, sem criar produto duplicado."
        />

        {!projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
            Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link>
          </p>
        ) : (
          <div className="space-y-5">
            <section className="grid gap-3 sm:grid-cols-3" aria-label="Resumo dos conectores">
              <div className="rounded-xl border border-white/8 bg-black/25 p-4">
                <p className="text-[11px] text-slate-400">Ofertas no projeto</p>
                <p className="mt-2 font-mono text-lg text-white">{list.length}</p>
              </div>
              <div className="rounded-xl border border-white/8 bg-black/25 p-4">
                <p className="text-[11px] text-slate-400">Com checkout externo</p>
                <p className="mt-2 font-mono text-lg text-white">{withConnector}</p>
              </div>
              <div className="rounded-xl border border-white/8 bg-black/25 p-4">
                <p className="text-[11px] text-slate-400">Ainda no checkout próprio</p>
                <p className="mt-2 font-mono text-lg text-white">{Math.max(list.length - withConnector, 0)}</p>
              </div>
            </section>

            <p className="rounded-xl border border-orange-300/20 bg-orange-300/5 p-4 text-[11px] leading-relaxed text-orange-200">
              O link precisa ser <code className="rounded bg-black/40 px-1">https://</code> público. A plataforma não faz login na Hotmart/Kiwify nem lê o painel delas por este cadastro — ela só guarda o destino e abre no navegador. Vendas continuam sendo registradas pela integração ou webhook da própria plataforma.
            </p>

            {offers.isLoading ? <p className="text-xs text-slate-500">Carregando ofertas…</p> : null}
            {offers.error ? <p role="alert" className="text-xs text-red-300">Não foi possível carregar as ofertas.</p> : null}

            {!offers.isLoading && !list.length ? (
              <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center">
                <Link2 className="mx-auto text-slate-600" size={22} />
                <p className="mt-3 text-sm text-slate-300">Nenhuma oferta criada ainda.</p>
                <p className="mt-1 text-[11px] text-slate-500">Crie a oferta primeiro; depois volte aqui para apontar o checkout.</p>
                <Link to="/ofertas" className="mt-4 inline-flex rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200">Ir para Ofertas</Link>
              </div>
            ) : null}

            <div className="grid gap-3 xl:grid-cols-2">
              {list.map((offer) => (
                <ConnectorCard
                  key={offer.id}
                  offer={offer}
                  productName={productName.get(offer.product_id) ?? "Produto"}
                  saving={save.isPending}
                  onSave={async (url, platform) => {
                    try {
                      await save.mutateAsync({ offerId: offer.id, url, platform });
                      toast.success("Checkout externo salvo.");
                    } catch (error) {
                      toast.error(externalCheckoutErrorMessage(error));
                    }
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function ConnectorCard({ offer, productName, saving, onSave }: { offer: OfferRow; productName: string; saving: boolean; onSave: (url: string, platform: ExternalPlatformId) => Promise<void> }) {
  const saved = readExternalCheckout(offer.metadata);
  const clear = useClearExternalCheckout(offer.project_id);
  const [url, setUrl] = useState(saved?.url ?? "");
  const [platform, setPlatform] = useState<ExternalPlatformId>(saved?.platform ?? "outro");

  useEffect(() => {
    setUrl(saved?.url ?? "");
    setPlatform(saved?.platform ?? "outro");
  }, [saved?.url, saved?.platform]);

  const detected = url.trim() ? detectPlatform(url.trim()) : "outro";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(saved?.url ?? "");
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  };

  const remove = async () => {
    try {
      await clear.mutateAsync(offer.id);
      setUrl("");
      setPlatform("outro");
      toast.success("Conector removido.");
    } catch (error) {
      toast.error(externalCheckoutErrorMessage(error));
    }
  };

  return (
    <article className="rounded-2xl border border-white/8 bg-black/25 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-white">{offer.name}</h2>
          <p className="text-[11px] text-slate-500">
            {productName} · {formatMoney(offer.price_cents, offer.currency)} · <span className="uppercase">{offer.status}</span>
          </p>
        </div>
        {saved ? (
          <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-200">
            {platformLabel(saved.platform)} conectado
          </span>
        ) : (
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">checkout próprio</span>
        )}
      </div>

      <div className="mt-4 space-y-3">
        <label className="block text-xs text-slate-300">
          Link de checkout externo
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://pay.kiwify.com.br/xxxxxx"
            spellCheck={false}
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-white"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="block text-xs text-slate-300">
            Plataforma
            <select
              value={platform}
              onChange={(event) => setPlatform(event.target.value as ExternalPlatformId)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white"
            >
              {EXTERNAL_PLATFORMS.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => {
                if (platform === "outro" && detected !== "outro") setPlatform(detected);
              }}
              disabled={detected === "outro"}
              className="h-10 rounded-lg border border-white/15 px-3 text-xs text-slate-300 disabled:opacity-40"
            >
              Detectar
            </button>
            <button
              type="button"
              onClick={() => void onSave(url, platform)}
              disabled={saving || !url.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
            >
              <Save size={14} /> Salvar
            </button>
          </div>
        </div>
      </div>

      {saved ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/6 bg-white/[.02] px-3 py-2">
          <code className="min-w-0 flex-1 truncate text-[10px] text-slate-400">{saved.url}</code>
          <button type="button" onClick={copy} aria-label="Copiar link" className="rounded p-1 text-slate-400 hover:text-white"><Copy size={13} /></button>
          <a href={saved.url} target="_blank" rel="noreferrer noopener" aria-label="Abrir checkout" className="rounded p-1 text-slate-400 hover:text-white"><ExternalLink size={13} /></a>
          <button type="button" onClick={() => void remove()} disabled={clear.isPending} aria-label="Remover conector" className="rounded p-1 text-slate-500 hover:text-red-300 disabled:opacity-40"><Trash2 size={13} /></button>
        </div>
      ) : null}
    </article>
  );
}
