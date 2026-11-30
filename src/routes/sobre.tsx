import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity, BrainCircuit, Database, Globe2, LineChart, Lock, Radar, ShieldCheck, ShoppingCart, Target,
} from "lucide-react";
import heroAsset from "@/assets/hero-command.jpg.asset.json";
import operatorAsset from "@/assets/ninja-operator.jpg.asset.json";
import trackAsset from "@/assets/ninja-track.jpg.asset.json";
import dataAsset from "@/assets/ninja-data.jpg.asset.json";
import attributionAsset from "@/assets/ninja-attribution.jpg.asset.json";
import funnelAsset from "@/assets/ninja-funnel.jpg.asset.json";
import aiAsset from "@/assets/ninja-ai.jpg.asset.json";
import architectureAsset from "@/assets/ninja-architecture.jpg.asset.json";
import shieldAsset from "@/assets/ninja-shield.jpg.asset.json";
import { NinjaImmersiveShell } from "@/components/landing/NinjaImmersiveShell";
import { getClientPublicSiteOrigin } from "@/config/public-site-url";

const SITE = getClientPublicSiteOrigin();

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre o NINJA PROMAX — Command Center de Negócios Digitais" },
      { name: "description", content: "Tracking, dados, atribuição, inteligência e ação em uma só plataforma para operações digitais que precisam de números confiáveis." },
      { property: "og:title", content: "NINJA PROMAX — Command Center de Negócios Digitais" },
      { property: "og:description", content: "Do tráfego ao lucro: rastreamento, atribuição, inteligência e automação em um único sistema." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE}${heroAsset.url}` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `${SITE}${heroAsset.url}` },
    ],
  }),
  component: Landing,
});

const features = [
  [Activity, "NINJA TRACK", "Eventos, visitantes, sessões, UTMs e conversões com identificadores próprios."],
  [Database, "NINJA DATA", "Ingestão e normalização com qualidade de dado sempre visível."],
  [Target, "NINJA ATTRIBUTION", "First, last, linear, position based e time decay na mesma jornada."],
  [BrainCircuit, "NINJA INTELLIGENCE", "Diagnóstico, causa provável, ação e impacto esperado."],
  [Radar, "NINJA MARKET RADAR", "Sinais de mercado por país e nicho, com fonte e confiança."],
  [ShoppingCart, "NINJA COMMERCE", "Produtos, ofertas, checkout e pedidos com dados observados."],
  [LineChart, "NINJA PROFIT", "Receita menos custos reais: taxas, mídia, comissões e reembolsos."],
  [ShieldCheck, "NINJA SHIELD", "Permissões por papel, auditoria e proteção de ações críticas."],
] as const;

const showcase = [
  [architectureAsset.url, "ARQUITETURA NINJA PROMAX", "Tráfego, dados, inteligência, segurança e ação conectados por contratos claros."],
  [trackAsset.url, "NINJA TRACK", "Cada clique, sessão e conversão com identificador próprio, do anúncio até a venda."],
  [dataAsset.url, "NINJA DATA", "Todas as fontes normalizadas em um padrão único, com qualidade do dado sempre à vista."],
  [attributionAsset.url, "NINJA ATTRIBUTION", "A jornada completa do cliente e o crédito de cada canal na receita."],
  [funnelAsset.url, "NINJA FUNNEL", "Onde o funil vaza, com diagnóstico do gargalo e próximo teste sugerido."],
  [aiAsset.url, "NINJA NÚCLEO DE IA", "Diagnóstico, previsão e recomendação — sempre a partir dos seus números reais."],
  [shieldAsset.url, "NINJA SHIELD", "Autenticação, autorização, validação e monitoramento protegendo cada camada da operação."],
] as const;

function Landing() {
  return (
    <NinjaImmersiveShell>
      <div className="min-h-screen bg-background text-foreground ninja-landing">
        <header className="sticky top-0 z-40 ninja-glass-header">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="ninja-logo-core"><span>N</span><i /></div>
              <div><b className="tracking-[.18em]">NINJA PROMAX</b><small>SISTEMA DE COMANDO</small></div>
            </div>
            <nav className="hidden items-center gap-6 text-xs tracking-[.16em] text-muted-foreground md:flex">
              <a href="#sistema" className="ninja-nav-link">SISTEMA</a>
              <a href="#recursos" className="ninja-nav-link">MÓDULOS</a>
              <a href="#arquitetura" className="ninja-nav-link">ARQUITETURA</a>
            </nav>
            <Link to="/auth" className="ninja-button ninja-button-primary">ENTRAR <span>↗</span></Link>
          </div>
        </header>

        <main>
          <section id="sistema" data-ninja-reveal className="relative min-h-[780px] overflow-hidden ninja-hero">
            <img src={heroAsset.url} alt="Central de comando NINJA PROMAX" className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-screen" />
            <div className="ninja-hero-vignette" />
            <div className="ninja-hero-grid" />
            <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-24 pt-24 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:pt-32">
              <div className="ninja-hero-copy">
                <div className="ninja-kicker"><span className="ninja-live-dot" /> NINJA CORE // SISTEMA ATIVO // 2026</div>
                <h1>A <em>central de comando</em> que transforma dados em domínio.</h1>
                <p>Uma experiência operacional criada para quem quer enxergar tráfego, vendas, lucro, mercado e inteligência em uma única interface — com precisão, movimento e controle.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/auth" className="ninja-button ninja-button-primary ninja-button-large">CRIAR MINHA CONTA <span>→</span></Link>
                  <a href="#recursos" className="ninja-button ninja-button-ghost ninja-button-large">EXPLORAR O SISTEMA</a>
                </div>
                <div className="ninja-micro-stats">
                  <span><b>01</b> DADOS</span><span><b>02</b> INTELIGÊNCIA</span><span><b>03</b> AÇÃO</span><span><b>04</b> CONTROLE</span>
                </div>
              </div>
              <div className="ninja-holo-console" aria-label="Prévia visual do command center">
                <div className="ninja-holo-top"><span>COMANDO AO VIVO</span><span>ROAS // LUCRO // MERCADO</span></div>
                <div className="ninja-radar-orb"><div className="ninja-orb-core" /><div className="ninja-orb-ring r1" /><div className="ninja-orb-ring r2" /><div className="ninja-orb-ring r3" /></div>
                <div className="ninja-holo-metrics"><div><small>RECEITA</small><strong>OBSERVADA</strong></div><div><small>MERCADO</small><strong>RADAR</strong></div><div><small>NÚCLEO DE IA</small><strong>PRONTO</strong></div></div>
                <div className="ninja-holo-footer"><span>● SINAL PROTEGIDO</span><span>LATÊNCIA &lt; 40MS</span></div>
              </div>
            </div>
          </section>

          <section data-ninja-reveal className="border-y border-red-500/10 bg-black/20 px-4 py-5 sm:px-6" aria-label="Telemetria visual da NINJA PROMAX">
            <div className="mx-auto grid max-w-7xl gap-3 font-mono text-[9px] tracking-[.16em] text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
              <div className="ninja-cyber-panel flex items-center gap-3 rounded-lg px-4 py-3"><span className="ninja-cyber-led is-healthy" /><span><b className="block text-foreground">INTERFACE ATIVA</b><small className="text-muted-foreground">CAMADA VISUAL OPERACIONAL</small></span></div>
              <div className="ninja-cyber-panel flex items-center gap-3 rounded-lg px-4 py-3"><span className="ninja-cyber-led is-healthy" /><span><b className="block text-foreground">DADOS OBSERVADOS</b><small className="text-muted-foreground">SEM SINAL FABRICADO</small></span></div>
              <div className="ninja-cyber-panel flex items-center gap-3 rounded-lg px-4 py-3"><span className="ninja-cyber-led is-alert" /><span><b className="block text-foreground">ESCUDO ATIVO</b><small className="text-muted-foreground">AÇÕES CRÍTICAS PROTEGIDAS</small></span></div>
              <div className="ninja-cyber-panel flex items-center gap-3 rounded-lg px-4 py-3"><span className="ninja-cyber-led is-healthy" /><span><b className="block text-foreground">PIPELINE PRONTO</b><small className="text-muted-foreground">RASTREAMENTO → LUCRO</small></span></div>
            </div>
          </section>

          <section data-ninja-reveal className="ninja-marquee" aria-label="Capacidades da NINJA PROMAX"><div>RASTREAMENTO ✦ ATRIBUIÇÃO ✦ COMÉRCIO ✦ LUCRO ✦ RADAR DE MERCADO ✦ IA ✦ ESCUDO ✦ AUTOMAÇÃO ✦</div></section>

          <section data-ninja-reveal className="border-y border-red-500/10 bg-black/25" aria-label="Princípios operacionais da NINJA PROMAX">
            <div className="mx-auto grid max-w-7xl gap-px bg-red-500/10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
              <article className="ninja-cyber-panel rounded-lg p-5">
                <span className="font-mono text-[9px] tracking-[.18em] text-red-300">01 // EVIDÊNCIA</span>
                <h2 className="mt-3 text-sm font-semibold text-foreground">Dados antes de decisões</h2>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">A operação diferencia dados observados, demonstrações e estados ainda sem fonte verificada.</p>
              </article>
              <article className="ninja-cyber-panel rounded-lg p-5">
                <span className="font-mono text-[9px] tracking-[.18em] text-red-300">02 // PROTEÇÃO</span>
                <h2 className="mt-3 text-sm font-semibold text-foreground">Guardrails no comando</h2>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">Limites, confirmações e auditoria reduzem decisões impulsivas e ações externas indevidas.</p>
              </article>
              <article className="ninja-cyber-panel rounded-lg p-5">
                <span className="font-mono text-[9px] tracking-[.18em] text-red-300">03 // CONTROLE</span>
                <h2 className="mt-3 text-sm font-semibold text-foreground">Humano no circuito</h2>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">A inteligência recomenda caminhos; a aprovação final continua nas mãos de quem opera o negócio.</p>
              </article>
              <article className="ninja-cyber-panel rounded-lg p-5">
                <span className="font-mono text-[9px] tracking-[.18em] text-red-300">04 // CRESCIMENTO</span>
                <h2 className="mt-3 text-sm font-semibold text-foreground">Escala com responsabilidade</h2>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">Mais clareza para encontrar oportunidades, controlar custos e crescer sem depender de promessas vazias.</p>
              </article>
            </div>
          </section>

          <section data-ninja-reveal className="border-y border-border bg-card/30" id="arquitetura">
            <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
              <div className="ninja-section-copy"><div className="ninja-kicker">01 // ARQUITETURA</div><h2>Uma máquina digital, não apenas um dashboard.</h2><p>Tráfego → tracking → dados → atribuição → analytics → inteligência → ação → resultado. Cada camada sabe de onde veio o dado e qual é a sua confiança.</p><div className="ninja-data-line"><span /><span /><span /><span /><span /><b>PIPELINE ATIVO</b></div></div>
              <div className="ninja-image-frame"><img src={operatorAsset.url} alt="Operador no command center" loading="lazy" /><div className="ninja-image-hud">NINJA // VISÃO DO OPERADOR<br /><span>CANAL SEGURO</span></div></div>
            </div>
          </section>

          <section id="recursos" data-ninja-reveal className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <div className="ninja-section-head"><div><div className="ninja-kicker">02 // MÓDULOS DO SISTEMA</div><h2>Todos os instrumentos. Uma linguagem visual.</h2></div><span className="ninja-index">08 MÓDULOS</span></div>
            <div className="mt-10 grid gap-px overflow-hidden border border-border bg-border md:grid-cols-2 lg:grid-cols-4">
              {features.map(([Icon, title, description], index) => <article key={title} className="ninja-module-card"><span className="ninja-module-index">0{index + 1}</span><Icon className="text-primary" size={21} /><h3>{title}</h3><p>{description}</p><span className="ninja-module-arrow">↗</span></article>)}
            </div>
          </section>

          <section data-ninja-reveal className="mx-auto max-w-7xl space-y-12 px-4 pb-20 sm:px-6">
            {showcase.map(([url, title, text], index) => <article key={title} className={`ninja-showcase ${index % 2 ? "md:[&>img]:order-2" : ""}`}><div className="ninja-image-frame"><img src={url} alt={`Visão do módulo ${title}`} loading="lazy" /><span className="ninja-frame-code">NPMX // {String(index + 1).padStart(2, "0")}</span></div><div className="ninja-showcase-copy"><div className="ninja-kicker">MÓDULO {String(index + 1).padStart(2, "0")}</div><h2>{title}</h2><p>{text}</p><div className="ninja-detail-line">DETALHE DO SISTEMA <span>────────────────</span> ATIVO</div></div></article>)}
          </section>

          <section data-ninja-reveal className="border-y border-border bg-card/40"><div className="mx-auto grid max-w-7xl gap-px bg-border px-4 py-20 sm:px-6 md:grid-cols-3"><Highlight icon={<Globe2 size={18} />} title="RADAR GLOBAL" text="Mercados, nichos, calor e oportunidades com fonte, data e confiança." /><Highlight icon={<Lock size={18} />} title="NINJA SHIELD" text="Permissões, auditoria e confirmação para ações críticas." /><Highlight icon={<LineChart size={18} />} title="PROFIT ENGINE" text="Receita menos taxas, mídia, comissões, reembolsos e custos reais." /></div></section>

          <section data-ninja-reveal className="ninja-final-cta"><div className="ninja-final-grid" /><div className="relative mx-auto max-w-4xl px-4 py-28 text-center"><div className="ninja-kicker justify-center">03 // ASSUMA O CONTROLE</div><h2>Entre no sistema.<br /><em>Assuma o comando.</em></h2><p>Uma experiência digital feita para parecer menos uma ferramenta e mais uma central operacional do futuro.</p><Link to="/auth" className="ninja-button ninja-button-primary ninja-button-large">ATIVAR ACESSO <span>↗</span></Link></div></section>
        </main>
        <footer className="border-t border-border py-10 text-center text-xs tracking-[.2em] text-muted-foreground">NINJA PROMAX // CENTRO DE COMANDO PARA NEGÓCIOS DIGITAIS // SISTEMA ONLINE</footer>
      </div>
    </NinjaImmersiveShell>
  );
}

function Highlight({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <article className="ninja-highlight"><div className="text-primary">{icon}</div><h3>{title}</h3><p>{text}</p><span>+</span></article>;
}
