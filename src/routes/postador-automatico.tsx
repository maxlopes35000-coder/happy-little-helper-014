import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Copy, Download, ExternalLink, Monitor, ShieldAlert } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import pacote from "@/assets/postador-automatico.zip.asset.json";

const TITLE = "Postador automático — NINJA PROMAX";
const DESCRIPTION = "Baixe e instale a extensão do Postador automático para grupos do Facebook em qualquer computador, direto da plataforma.";
const PAINEL_KEY = "ninja.postador.painel";
const PAINEL_PADRAO = "chrome-extension://ogiadehbpmmdalccjjceeogfignjepkn/panel.html";

export const Route = createFileRoute("/postador-automatico")({
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: PostadorPage,
});

const passos = [
  "Clique em “Baixar extensão” e extraia o arquivo ZIP numa pasta fixa do computador (não apague depois).",
  "No Chrome, abra chrome://extensions e ligue o “Modo do desenvolvedor” (canto superior direito).",
  "Clique em “Carregar sem compactação” e escolha a pasta postador-automatico (a que tem o manifest.json).",
  "Entre na sua conta do Facebook no mesmo navegador.",
  "Clique no ícone da extensão para abrir o painel, ou cole o endereço do painel numa aba nova.",
];

async function copiar(texto: string, msg: string) {
  try { await navigator.clipboard.writeText(texto); toast.success(msg); } catch { toast.error("Não deu para copiar. Selecione e copie manualmente."); }
}

function PostadorPage() {
  const [painel, setPainel] = useState(PAINEL_PADRAO);
  const [chrome, setChrome] = useState<boolean | null>(null);
  const [dentro, setDentro] = useState(false);
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {
    const salvo = window.localStorage.getItem(PAINEL_KEY);
    if (salvo) setPainel(salvo);
    const ua = navigator.userAgent;
    setChrome(/Chrome|Chromium|Edg\//.test(ua) && !/Mobile|Android|iPhone/.test(ua));
  }, []);
  const abrir = () => {
    const w = window.open(painel, "_blank");
    if (!w) { void copiar(painel, "O navegador bloqueou. Endereço copiado: cole numa aba nova."); return; }
    toast.message("Se a aba abrir com erro, atualize a extensão para a versão 7.7.1 (passo 4 abaixo).");
  };
  const salvar = (v: string) => { setPainel(v); window.localStorage.setItem(PAINEL_KEY, v); };

  return (
    <AppShell>
      <PageHeader eyebrow="Campanhas" title="Postador automático" description="Extensão de computador que publica nos seus grupos do Facebook. Separado do postador manual da Ninja Orgânica." />
      <div className="mx-auto grid max-w-4xl gap-4 p-4">
        <section className="rounded-xl border border-[#FF6600]/40 bg-[#FF6600]/5 p-4 text-sm text-white/85">
          <div className="flex items-center gap-2 font-semibold text-[#FF6600]"><ShieldAlert className="h-4 w-4" /> Antes de usar</div>
          <p className="mt-2">O Facebook não permite publicação automática em grupos. Usar pode bloquear o seu perfil. Use intervalos longos, poucos grupos por dia e um perfil que você aceite arriscar. A extensão roda no seu navegador; a plataforma não publica nada por você.</p>
        </section>

        {chrome === false && (
          <section className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D0E12] p-4 text-sm text-white/80">
            <Monitor className="h-4 w-4" /> Funciona só no Chrome ou Edge de computador. No celular, use a Ninja Orgânica.
          </section>
        )}

        <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
          <h2 className="font-semibold text-white">1. Baixar a extensão</h2>
          <p className="mt-1 text-sm text-white/60">Versão 7.7.1 · {(pacote.size / 1024 / 1024).toFixed(1)} MB · ZIP (abre sem WinRAR)</p>
          <a href={pacote.url} download="postador-automatico-v7.7.1.zip" className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#FF4D4D]/50 bg-[#FF4D4D]/10 px-4 py-2 text-sm font-semibold text-white hover:bg-[#FF4D4D]/20">
            <Download className="h-4 w-4" /> Baixar extensão
          </a>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
          <h2 className="font-semibold text-white">2. Instalar (uma vez por computador)</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-white/80">{passos.map((p) => <li key={p}>{p}</li>)}</ol>
          <button type="button" onClick={() => copiar("chrome://extensions", "Endereço copiado. Cole numa aba nova.")} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/85 hover:bg-white/5">
            <Copy className="h-4 w-4" /> Copiar chrome://extensions
          </button>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
          <h2 className="font-semibold text-white">3. Abrir o painel</h2>
          <button type="button" onClick={abrir} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#FF4D4D]/60 bg-[#FF4D4D]/15 px-5 py-2.5 text-sm font-bold text-white hover:bg-[#FF4D4D]/25">
            <ExternalLink className="h-4 w-4" /> Abrir postador
          </button>
          <p className="mt-1 flex items-start gap-2 text-sm text-white/60"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> O botão funciona com a versão 7.7.1 instalada. Se não abrir, copie o endereço e cole numa aba nova. Em outro computador o código muda: cole aqui o endereço novo e ele fica salvo neste navegador.</p>
          <input value={painel} onChange={(e) => salvar(e.target.value.trim())} className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#FF4D4D]/50" aria-label="Endereço do painel da extensão" />
          <button type="button" onClick={() => copiar(painel, "Endereço do painel copiado. Cole numa aba nova.")} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#FF4D4D]/50 bg-[#FF4D4D]/10 px-4 py-2 text-sm font-semibold text-white hover:bg-[#FF4D4D]/20">
            <Copy className="h-4 w-4" /> Copiar endereço do painel
          </button>
        </section>

        <section className="rounded-xl border border-[#FF4D4D]/40 bg-[#0D0E12] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-white">Postador dentro da plataforma</h2>
            <button type="button" onClick={() => setDentro((v) => !v)} className="inline-flex items-center gap-2 rounded-lg border border-[#FF4D4D]/60 bg-[#FF4D4D]/15 px-4 py-2 text-sm font-bold text-white hover:bg-[#FF4D4D]/25">
              <Monitor className="h-4 w-4" /> {dentro ? "Fechar painel" : "Abrir aqui dentro"}
            </button>
          </div>
          <p className="mt-1 text-sm text-white/60">Mostra o painel da extensão nesta aba, sem abrir outra. Só funciona no computador onde a extensão está instalada. Se aparecer um quadro cinza ou “bloqueado”, a extensão não está instalada neste navegador ou o código do endereço é outro (passo 3).</p>
          {dentro && (
            <iframe key={recarga} src={painel} title="Painel do Postador automático" className="mt-3 h-[80vh] w-full rounded-lg border border-white/10 bg-black" />
          )}
          {dentro && (
            <button type="button" onClick={() => setRecarga((n) => n + 1)} className="mt-2 rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/85 hover:bg-white/5">Recarregar painel</button>
          )}
        </section>

        <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
          <h2 className="font-semibold text-white">4. Já instalou a versão antiga? Atualize sem perder dados</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-white/80">
            <li>Baixe a versão 7.7.1 acima e extraia.</li>
            <li>Copie os arquivos para dentro da pasta onde a extensão já está, substituindo os antigos. Não remova a extensão.</li>
            <li>Em chrome://extensions, clique em Recarregar no cartão dela.</li>
            <li>Volte aqui e clique em “Abrir postador”.</li>
          </ol>
        </section>
      </div>
    </AppShell>
  );
}
