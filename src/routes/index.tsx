import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  BrainCircuit,
  Database,
  Globe2,
  LineChart,
  Lock,
  Radar,
  ShieldCheck,
  ShoppingCart,
  Target,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NINJA PROMAX — Command Center de Negócios Digitais" },
      {
        name: "description",
        content:
          "Tracking, dados, atribuição, inteligência e ação em uma só plataforma para operações digitais que precisam de números confiáveis.",
      },
      { property: "og:title", content: "NINJA PROMAX — Command Center de Negócios Digitais" },
      {
        property: "og:description",
        content: "Do tráfego ao lucro: rastreamento, atribuição, inteligência e automação em um único sistema.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  [ShoppingCart, "NINJA COMMERCE", "Produtos, ofertas, checkout, pedidos, afiliados e membros."],
  [LineChart, "NINJA PROFIT", "Receita menos custos reais: taxas, mídia, comissões e reembolsos."],
  [ShieldCheck, "NINJA SHIELD", "Permissões por papel, auditoria e proteção de ações críticas."],
] as const;

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full border border-primary/60 bg-primary/10 font-black text-primary">
              N
            </div>
            <b className="tracking-[.14em]">NINJA PROMAX</b>
          </div>
          <Link
            to="/auth"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Entrar
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-20 text-center">
          <p className="text-xs tracking-[.28em] text-primary">YOUR DIGITAL BUSINESS COMMAND CENTER</p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-tight sm:text-6xl">
            Do tráfego ao lucro, em um único sistema operacional
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-muted-foreground">
            O NINJA PROMAX conecta rastreamento, dados, atribuição, inteligência e ação — sem inventar número, sem
            misturar dado observado com estimativa.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              to="/auth"
              className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Criar minha conta
            </Link>
            <a
              href="#recursos"
              className="rounded-lg border border-border px-6 py-3 text-sm transition hover:bg-accent"
            >
              Ver recursos
            </a>
          </div>
        </section>

        <section className="border-y border-border bg-card/40">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold">O problema</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                Painéis desconectados, números que não batem, atribuição duvidosa e decisões tomadas no escuro. Cada
                ferramenta conta uma história diferente da mesma operação.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-semibold">A solução</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                Uma camada única: tráfego → tracking → dados → atribuição → analytics → inteligência → ação →
                resultado. Cada número carrega a sua origem e o seu nível de confiança.
              </p>
            </div>
          </div>
        </section>

        <section id="recursos" className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold">Módulos da plataforma</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {features.map(([Icon, title, description]) => (
              <article key={title} className="rounded-2xl border border-border bg-card/50 p-5">
                <Icon className="text-primary" size={20} />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-card/40">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-3">
            <Highlight icon={<Globe2 size={18} />} title="Radar global" text="Mercados, nichos e oportunidades com fonte e data de atualização." />
            <Highlight icon={<Lock size={18} />} title="Segurança" text="Papéis, permissões, auditoria e confirmação para ações críticas." />
            <Highlight icon={<LineChart size={18} />} title="Lucro real" text="Receita menos taxas, mídia, comissões e reembolsos." />
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h2 className="text-3xl font-semibold">Assuma o comando da sua operação</h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            Crie a sua conta e conecte a sua operação ao command center.
          </p>
          <Link
            to="/auth"
            className="mt-8 inline-block rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Começar agora
          </Link>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        NINJA PROMAX — Digital Business Command Center
      </footer>
    </div>
  );
}

function Highlight({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="rounded-2xl border border-border bg-background/40 p-5">
      <div className="text-primary">{icon}</div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
    </article>
  );
}
