import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ExternalLink, Loader2, RefreshCw, Save, ShieldCheck } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { compareSnapshots, parseIpReply, VPN_GUIDES, type IpSnapshot } from "../services/vpn-ninja";

const TITLE = "VPN Ninja — Conferir conexão e trocar servidor";
const DESCRIPTION = "Veja seu endereço e país de saída, compare antes e depois da VPN e encontre VPNs confiáveis com link oficial.";
const BASE_KEY = "ninja.vpn.base";

export const Route = createFileRoute("/vpn-ninja")({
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
  component: VpnPage,
});

const CARD = "rounded-xl border border-white/10 bg-white/[0.03] p-4";
const BTN = "inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:border-white/30 disabled:opacity-40";

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3 text-sm"><span className="text-slate-400">{k}</span><span className="font-mono text-slate-100">{v}</span></div>;
}

function VpnPage() {
  const [now, setNow] = useState<IpSnapshot | null>(null);
  const [base, setBase] = useState<IpSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function check() {
    setLoading(true); setError(null);
    try {
      const res = await fetch("https://ipwho.is/", { cache: "no-store" });
      const snap = parseIpReply(await res.json(), new Date().toISOString());
      if (!snap) throw new Error("bad");
      setNow(snap);
    } catch {
      setNow(null);
      setError("Não consegui ler sua conexão agora (bloqueador ou rede). Tente de novo.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    try { const raw = localStorage.getItem(BASE_KEY); if (raw) setBase(JSON.parse(raw)); } catch { /* ignore */ }
    void check();
  }, []);

  const saveBase = () => { if (now) { localStorage.setItem(BASE_KEY, JSON.stringify(now)); setBase(now); } };
  const verdict = now ? compareSnapshots(base, now) : null;

  return (
    <AppShell>
      <PageHeader eyebrow="SEGURANÇA" title="VPN Ninja" description="O site não é uma VPN: ele confere sua saída. A troca de servidor é feita no app da VPN." />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={CARD}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Sua conexão agora</h2>
            <span className="rounded border border-emerald-400/30 px-1.5 py-0.5 text-[10px] text-emerald-300">OBSERVADO · ipwho.is</span>
          </div>
          {loading && <p className="flex items-center gap-2 text-sm text-slate-300"><Loader2 className="h-4 w-4 animate-spin" />Lendo…</p>}
          {error && <p className="text-sm text-amber-300">{error}</p>}
          {now && !loading && (
            <div className="space-y-1.5">
              <Row k="Endereço (IP)" v={now.ip} />
              <Row k="País" v={now.country} />
              <Row k="Cidade" v={now.city} />
              <Row k="Provedor" v={now.isp} />
              <Row k="Lido em" v={new Date(now.at).toLocaleTimeString("pt-BR")} />
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={BTN} onClick={() => void check()} disabled={loading}><RefreshCw className="h-3.5 w-3.5" />Conferir de novo</button>
            <button className={BTN} onClick={saveBase} disabled={!now}><Save className="h-3.5 w-3.5" />Salvar como “sem VPN”</button>
          </div>
        </section>

        <section className={CARD}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100"><ShieldCheck className="h-4 w-4" />Antes e depois</h2>
          {base ? (
            <div className="space-y-1.5">
              <Row k="Sem VPN (salvo)" v={`${base.ip} · ${base.country}`} />
              <Row k="Agora" v={now ? `${now.ip} · ${now.country}` : "—"} />
            </div>
          ) : <p className="text-sm text-slate-400">Desligue a VPN, clique em “Salvar como sem VPN”, ligue a VPN e confira de novo.</p>}
          {verdict && <p className={`mt-3 text-sm ${verdict.kind === "trocou-pais" || verdict.kind === "trocou-ip" ? "text-emerald-300" : "text-amber-300"}`}>{verdict.text}</p>}
          <ol className="mt-4 list-decimal space-y-1 pl-4 text-xs text-slate-400">
            <li>Abra o app da sua VPN e escolha outro país/servidor.</li>
            <li>Volte aqui e clique em “Conferir de novo”.</li>
            <li>Se o país não mudou, troque de servidor ou reconecte.</li>
          </ol>
        </section>
      </div>

      <section className="mt-6">
        <h2 className="mb-1 text-sm font-semibold text-slate-100">VPNs confiáveis</h2>
        <p className="mb-3 text-xs text-slate-400">Preços mudam: confira sempre no site oficial. Nenhuma tem ligação comercial com o NINJA.</p>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {VPN_GUIDES.map((g) => (
            <a key={g.id} href={g.url} target="_blank" rel="noopener noreferrer" className={`${CARD} block hover:border-white/25`}>
              <div className="flex items-center justify-between"><span className="font-semibold text-slate-100">{g.name}</span><ExternalLink className="h-3.5 w-3.5 text-slate-400" /></div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="rounded border border-white/15 px-1.5 py-0.5 text-slate-300">{g.freePlan ? "Tem plano grátis" : "Só pago"}</span>
                <span className="rounded border border-white/15 px-1.5 py-0.5 text-slate-300">{g.changesCountry ? "Troca de país" : "Não troca país"}</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">{g.note}</p>
            </a>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
