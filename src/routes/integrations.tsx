import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

const providers = ["Meta Ads", "Google Ads", "TikTok", "Shopify", "WooCommerce", "Stripe", "Mercado Pago", "Hotmart", "Kiwify", "Webhooks"];

const requirements: Record<string, string[]> = {
  "Meta Ads": ["OAuth autorizado", "Access token válido", "Ad Account ID", "Permissões de leitura"],
  "Google Ads": ["OAuth autorizado", "Developer token", "Customer ID", "Permissões de leitura"],
  Stripe: ["Secret key no servidor", "Webhook signing secret", "Endpoint HTTPS", "Eventos de pagamento"],
  "Mercado Pago": ["Access token no servidor", "Webhook secret", "Endpoint HTTPS", "Eventos de pagamento"],
  Webhooks: ["Endpoint HTTPS", "Assinatura verificada", "Idempotência", "Logs de entrega"],
};

export const Route = createFileRoute("/integrations")({ component: IntegrationsPage });

function IntegrationsPage() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="CENTRO DE INTEGRAÇÕES"
          title="Sistemas e provedores"
          description="A plataforma só considera um provedor conectado depois de credenciais, autenticação e sincronização reais."
        />

        <section className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-500/[.03] p-4 text-sm text-slate-300">
          <strong className="text-white">STATUS HONESTO:</strong> a interface não simula conexões. Credenciais de produção permanecem no servidor e cada integração pode ser liberada individualmente.
        </section>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {providers.map((provider) => {
            const open = selected === provider;
            return (
              <article key={provider} className="rounded-2xl border border-white/10 bg-black/25 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold text-white">{provider}</h2>
                  <span className="text-[10px] font-semibold tracking-wider text-red-300">NÃO CONECTADO</span>
                </div>
                <p className="mt-3 text-sm text-slate-400">
                  {requirements[provider] ? "Integração preparada; conclua os requisitos abaixo para ativar o provider." : "Provider catalogado; a conexão real depende das credenciais e API oficiais."}
                </p>

                {open && requirements[provider] && (
                  <ul className="mt-4 space-y-2 rounded-xl border border-white/10 bg-black/20 p-3 text-[11px] text-slate-400">
                    {requirements[provider].map((item) => <li key={item}>• {item}</li>)}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => setSelected(open ? null : provider)}
                  className="mt-5 min-h-10 rounded-lg border border-red-400/30 px-3 py-2 text-xs text-red-100 transition hover:bg-red-500/10"
                >
                  {open ? "Ocultar requisitos" : "Ver requisitos"}
                </button>
              </article>
            );
          })}
        </div>

        <section className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-500/[.04] p-5">
          <h2 className="font-semibold text-white">O que falta para produção</h2>
          <p className="mt-2 text-sm text-slate-400">
            Os adapters de pagamento já estão no código do servidor, mas só entram no registry quando as credenciais existem. Meta e Google já têm avaliação de readiness e requisitos explícitos. O próximo passo operacional é cadastrar as credenciais oficiais no ambiente de produção e executar a sincronização real; não vamos marcar isso como conectado antes dessa validação.
          </p>
        </section>
      </main>
    </AppShell>
  );
}
