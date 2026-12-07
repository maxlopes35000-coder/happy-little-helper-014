import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Globe2, Loader2, LockKeyhole, RefreshCw, Save, ShieldCheck, TriangleAlert, Wifi } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import {
  compareSnapshots,
  parseIpReply,
  parseIpapiReply,
  scorePrivacidade,
  VPN_GUIDES,
  type IpSnapshot,
  type PrivacyLevel,
} from "../services/vpn-ninja";

const TITLE = "VPN Ninja — Conferir conexão, vazamento e trocar servidor";
const DESCRIPTION = "Veja seu endereço e país de saída, teste vazamento WebRTC, compare antes e depois da VPN e encontre VPNs confiáveis com link oficial.";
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

const FONTES = [
  { nome: "ipwho.is", url: "https://ipwho.is/", parse: parseIpReply },
  { nome: "ipapi.co", url: "https://ipapi.co/json/", parse: parseIpapiReply },
] as const;

const NIVEL: Record<PrivacyLevel, { rotulo: string; cor: string; barra: string }> = {
  forte: { rotulo: "SAÍDA FORTE", cor: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10", barra: "bg-emerald-400" },
  protegido: { rotulo: "PROTEGIDO", cor: "text-cyan-300 border-cyan-400/30 bg-cyan-500/10", barra: "bg-cyan-400" },
  exposto: { rotulo: "EXPOSTO", cor: "text-amber-300 border-amber-400/30 bg-amber-500/10", barra: "bg-amber-400" },
  critico: { rotulo: "CRÍTICO", cor: "text-rose-300 border-rose-400/30 bg-rose-500/10", barra: "bg-rose-400" },
};

const CHECKLIST = [
  "Use uma VPN paga e auditada; plano grátis costuma limitar dados e registrar mais.",
  "Ative o bloqueio de WebRTC no app/extensão da VPN e confira o teste acima.",
  "Não misture a conta pessoal com a operação: e-mails, navegador e dispositivos separados.",
  "Evite login em redes sociais no mesmo navegador em que você opera campanhas.",
  "Atualize DNS e sistema; VPN não protege contra malware, phishing ou senha vazada.",
  "Para operação séria, use máquina virtual ou perfil dedicado, com 2FA e gerenciador de senhas.",
] as const;

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3 text-sm"><span className="text-slate-400">{k}</span><span className="truncate font-mono text-slate-100">{v}</span></div>;
}

async function coletarWebRtc(): Promise<string[]> {
  if (typeof RTCPeerConnection === "undefined") return [];
  const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] });
  const ips = new Set<string>();
  try {
    pc.createDataChannel("ninja-leak");
    pc.onicecandidate = (evento) => {
      const texto = evento.candidate?.candidate ?? "";
      const achado = texto.match(/(\d{1,3}(?:\.\d{1,3}){3})/);
      if (achado?.[1]) ips.add(achado[1]);
    };
    await pc.setLocalDescription(await pc.createOffer());
    await new Promise((resolver) => window.setTimeout(resolver, 2500));
  } catch {
    return [];
  } finally {
    pc.close();
  }
  return [...ips];
}

function VpnPage() {
  const [now, setNow] = useState<IpSnapshot | null>(null);
  const [base, setBase] = useState<IpSnapshot | null>(null);
  const [fonte, setFonte] = useState<string>("—");
  const [webrtc, setWebrtc] = useState<string[]>([]);
  const [testandoRede, setTestandoRede] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function check() {
    setLoading(true); setError(null);
    for (const fonteAtual of FONTES) {
      try {
        const res = await fetch(fonteAtual.url, { cache: "no-store" });
        const snap = fonteAtual.parse(await res.json(), new Date().toISOString());
        if (snap) {
          setNow(snap);
          setFonte(fonteAtual.nome);
          setLoading(false);
          return;
        }
      } catch {
        // tenta a próxima fonte
      }
    }
    setNow(null);
    setFonte("—");
    setError("Não consegui ler sua conexão agora (bloqueador ou rede). Tente de novo.");
    setLoading(false);
  }

  async function testarVazamento() {
    setTestandoRede(true);
    try {
      setWebrtc(await coletarWebRtc());
    } finally {
      setTestandoRede(false);
    }
  }

  useEffect(() => {
    try { const raw = localStorage.getItem(BASE_KEY); if (raw) setBase(JSON.parse(raw)); } catch { /* ignore */ }
    void check();
    void testarVazamento();
  }, []);

  const saveBase = () => { if (now) { localStorage.setItem(BASE_KEY, JSON.stringify(now)); setBase(now); } };
  const verdict = now ? compareSnapshots(base, now) : null;
  const score = useMemo(() => scorePrivacidade({ base, now, webrtc }), [base, now, webrtc]);
  const nivel = NIVEL[score.level];

  return (
    <AppShell>
      <PageHeader eyebrow="SEGURANÇA" title="VPN Ninja" description="O site não é uma VPN: ele confere sua saída, testa vazamento WebRTC e mostra o que ainda pode identificar a operação." />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={CARD}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Sua conexão agora</h2>
            <span className="rounded border border-emerald-400/30 px-1.5 py-0.5 text-[10px] text-emerald-300">OBSERVADO · {fonte}</span>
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

      <section className={`mt-4 ${CARD}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[.2em] text-[var(--acc)]">NÍVEL DE EXPOSIÇÃO</p>
            <h2 className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-100">
              {score.score}/100
              <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] tracking-[.12em] ${nivel.cor}`}>{nivel.rotulo}</span>
            </h2>
          </div>
          <button className={BTN} onClick={() => void testarVazamento()} disabled={testandoRede}>
            {testandoRede ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5" />}
            Testar WebRTC
          </button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
          <div className={`h-full rounded-full transition-all duration-500 ${nivel.barra}`} style={{ width: `${score.score}%` }} />
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          <div className="rounded-lg border border-white/8 bg-black/20 p-3">
            <p className="flex items-center gap-2 font-mono text-[10px] tracking-[.16em] text-slate-400"><Globe2 className="h-3.5 w-3.5" />SAÍDA OBSERVADA</p>
            <p className="mt-2 font-mono text-xs text-slate-200">{now?.ip ?? "—"}</p>
            <p className="mt-1 text-[11px] text-slate-500">{webrtc.length ? `WebRTC: ${webrtc.join(", ")}` : "WebRTC: nenhum IP público coletado"}</p>
          </div>
          <div className="rounded-lg border border-white/8 bg-black/20 p-3">
            <p className="flex items-center gap-2 font-mono text-[10px] tracking-[.16em] text-slate-400"><TriangleAlert className="h-3.5 w-3.5" />O QUE AINDA EXPÕE</p>
            <ul className="mt-2 space-y-1 text-[11px] leading-5 text-slate-400">
              {score.notas.slice(0, 4).map((nota) => <li key={nota}>• {nota}</li>)}
            </ul>
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-slate-500">
          Nenhum teste local garante anonimato. Cookies, login em contas pessoais, DNS, extensões e o próprio provedor ainda podem correlacionar a operação.
        </p>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <div className={CARD}>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100"><LockKeyhole className="h-4 w-4" />Checklist do modo fantasma</h2>
          <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400">
            {CHECKLIST.map((item) => <li key={item} className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--acc)]" /><span>{item}</span></li>)}
          </ul>
        </div>
        <div className={CARD}>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100"><ShieldCheck className="h-4 w-4" />Limites do que a plataforma faz</h2>
          <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400">
            <li>• Lê o IP que o seu navegador mostra, por duas fontes independentes.</li>
            <li>• Testa se o WebRTC entrega um IP diferente da VPN.</li>
            <li>• Guarda a comparação só no seu navegador; não envia o histórico para o servidor.</li>
            <li>• Não é uma VPN, não troca seu tráfego e não promete invisibilidade.</li>
          </ul>
        </div>
      </section>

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
