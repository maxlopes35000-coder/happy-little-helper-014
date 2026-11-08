import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ErrorDetailsBox } from "@/components/ui/ErrorDetailsBox";
import type { ErrorInput } from "@/services/error-details";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { PROVIDER_LABEL, validateProviderSecret, webhookBaseOrigin, webhookPath, type InboundProvider } from "@/services/inbound-webhooks";
import { createInboundWebhook, disableInboundWebhook, sendInboundTestEvent } from "@/lib/inbound-webhooks.functions";

type Endpoint = { id: string; label: string; active: boolean; created_at: string; last_event_at: string | null; secret_hint: string | null };
type EventRow = { id: string; endpoint_id: string; event_type: string | null; is_test: boolean; signed: boolean; summary: Record<string, unknown>; received_at: string };

const STEPS: Record<InboundProvider, { before: string[]; after: string[]; secretLabel?: string; secretHelp?: string }> = {
  kiwify: {
    secretLabel: "Token do webhook da Kiwify",
    secretHelp: "Na Kiwify: Apps → Webhooks → Criar webhook. Copie o campo Token que aparece ali e cole aqui.",
    before: ["Na Kiwify, abra Apps → Webhooks → Criar webhook (não salve ainda).", "Copie o Token mostrado e cole no campo abaixo.", "Clique em \"Gerar URL do webhook\"."],
    after: ["Volte à Kiwify, cole a URL abaixo no campo URL do webhook.", "Marque os eventos (compra aprovada, reembolso, chargeback…) e salve.", "Faça uma venda de teste ou use \"Receber evento de teste\" aqui."],
  },
  hotmart: {
    secretLabel: "Hottok de verificação da Hotmart",
    secretHelp: "Na Hotmart: Ferramentas → Webhook (API e notificações) → Autenticação → copie o Hottok.",
    before: ["Na Hotmart, abra Ferramentas → Ver todas → Webhook (API e notificações).", "Na parte Autenticação, copie o Hottok e cole abaixo.", "Clique em \"Gerar URL do webhook\"."],
    after: ["Na Hotmart, clique em Cadastrar webhook, escolha a versão 2.0.0 e cole a URL abaixo.", "Marque os eventos de compra e salve.", "Use \"Receber evento de teste\" aqui para conferir."],
  },
  zypher: {
    secretLabel: "Client Secret da Zypher",
    secretHelp: "Na Zypher: Integrações → API → gerar credenciais. Copie só o Client Secret e cole aqui. Ele fica guardado no servidor e serve apenas para conferir a assinatura de cada venda.",
    before: ["Na Zypher, abra Integrações → API e gere as credenciais.", "Copie o Client Secret e cole no campo abaixo.", "Clique em \"Gerar URL do webhook\"."],
    after: ["Na Zypher, cole a URL abaixo no campo de webhook / URL de notificação e salve.", "Use \"Receber evento de teste\" aqui para conferir.", "A partir daí, cada venda aprovada aparece aqui na hora."],
  },
  generic: {
    before: ["Dê um nome (ex.: \"Minha plataforma de checkout\") e clique em \"Gerar URL do webhook\"."],
    after: ["Copie a URL completa AGORA: o código no final aparece só uma vez.", "Cole na outra plataforma, no campo de webhook / notificação (método POST, corpo JSON).", "Opcional: para assinar, envie o cabeçalho X-Ninja-Signature = HMAC-SHA256 do corpo com o mesmo código."],
  },
};

function money(cents: number, currency: string): string {
  try { return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency }); } catch { return `${(cents / 100).toFixed(2)} ${currency}`; }
}

/** "Gerar URL do webhook", "Receber evento de teste", "Desativar" and the received events, for one provider. */
export function WebhookPanel({ projectId, provider }: { projectId: string | undefined; provider: InboundProvider }) {
  const [endpoints, setEndpoints] = useState<Endpoint[] | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [failure, setFailure] = useState<ErrorInput | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [label, setLabel] = useState(PROVIDER_LABEL[provider]);
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [created, setCreated] = useState<{ url: string; once: boolean } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const origin = typeof window !== "undefined" ? webhookBaseOrigin(window.location) : "";

  const load = useCallback(async () => {
    if (!projectId) return;
    const { data, error } = await supabase.from("inbound_webhook_endpoints").select("id,label,active,created_at,last_event_at,secret_hint").eq("project_id", projectId).eq("provider", provider).order("created_at", { ascending: false });
    if (error) { setFailure({ action: "ler as URLs de webhook", error }); setEndpoints([]); return; }
    setEndpoints(data ?? []);
    const { data: ev } = await supabase.from("inbound_webhook_events").select("id,endpoint_id,event_type,is_test,signed,summary,received_at").eq("project_id", projectId).eq("provider", provider).order("received_at", { ascending: false }).limit(5);
    setEvents((ev ?? []) as EventRow[]);
  }, [projectId, provider]);

  useEffect(() => { void load(); }, [load]);

  const copy = (text: string, key: string) => {
    void navigator.clipboard?.writeText(text).then(() => { setCopied(key); window.setTimeout(() => setCopied(null), 2000); });
  };

  const create = async () => {
    if (!projectId) return;
    const problem = validateProviderSecret(provider, secret);
    if (problem) { setMessage(problem); return; }
    setBusy("create"); setFailure(null); setMessage(null);
    try {
      const r = await createInboundWebhook({ data: { projectId, provider, label: label.trim() || PROVIDER_LABEL[provider], ...(provider !== "generic" ? { providerSecret: secret.trim() } : {}) } });
      if (r.status !== "ok") { setFailure({ action: "gerar a URL do webhook", serverCode: r.status, error: r.message }); return; }
      const url = `${origin}${r.path}${r.secretOnce ? `?token=${r.secretOnce}` : ""}`;
      setCreated({ url, once: Boolean(r.secretOnce) });
      setSecret(""); setFormOpen(false);
      await load();
    } catch (error) {
      setFailure({ action: "gerar a URL do webhook", error });
    } finally { setBusy(null); }
  };

  const test = async (endpointId: string) => {
    setBusy(`test:${endpointId}`); setFailure(null); setMessage(null);
    try {
      const r = await sendInboundTestEvent({ data: { endpointId } });
      if (r.status !== "ok") { setFailure({ action: "receber o evento de teste", serverCode: r.status, error: r.message }); return; }
      setMessage(r.deduplicated ? "Evento repetido: já estava registrado (duplicata descartada)." : "Evento de teste recebido, assinatura conferida e gravado. Ele aparece na lista abaixo com o selo TESTE.");
      await load();
    } catch (error) {
      setFailure({ action: "receber o evento de teste", error });
    } finally { setBusy(null); }
  };

  const disable = async (endpoint: Endpoint) => {
    if (!window.confirm(`Desativar "${endpoint.label}"? A plataforma que usa esta URL passa a receber recusa (os avisos param de chegar). Os eventos já recebidos continuam guardados.`)) return;
    setBusy(`off:${endpoint.id}`); setFailure(null);
    try {
      const r = await disableInboundWebhook({ data: { endpointId: endpoint.id } });
      if (r.status !== "ok") { setFailure({ action: "desativar a URL", serverCode: r.status, error: r.message }); return; }
      await load();
    } catch (error) {
      setFailure({ action: "desativar a URL", error });
    } finally { setBusy(null); }
  };

  const steps = STEPS[provider];
  const btn = "min-h-10 rounded-lg border px-3 py-2 text-xs transition disabled:opacity-50";

  if (!projectId) return <p className="mt-4 text-xs text-slate-500">Aguardando o projeto ativo para gerar a URL.</p>;

  return (
    <div className="mt-4 rounded-xl border border-red-400/15 bg-red-500/[.03] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-semibold tracking-[.15em] text-red-300">RECEBER AVISOS AUTOMÁTICOS (WEBHOOK)</p>
        <span className="text-[10px] text-slate-500">{endpoints === null ? "Carregando…" : `${endpoints.filter((e) => e.active).length} URL(s) ativa(s)`}</span>
      </div>
      <p className="mt-1 text-[11px] leading-5 text-slate-500">O que é isso? Um endereço para onde {provider === "generic" ? "outra plataforma" : PROVIDER_LABEL[provider]} manda cada venda na hora. Só aceitamos avisos com a assinatura certa, e avisos repetidos são descartados.</p>

      {created ? (
        <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-500/[.05] p-3">
          <p className="text-xs font-medium text-emerald-200">URL gerada{created.once ? " — copie agora, o código final aparece só esta vez" : ""}</p>
          <code className="mt-2 block break-all rounded bg-black/40 p-2 text-[11px] text-slate-200">{created.url}</code>
          <button type="button" onClick={() => copy(created.url, "created")} className={btn + " mt-2 border-emerald-400/30 text-emerald-100 hover:bg-emerald-500/10"}>{copied === "created" ? "Copiado ✓" : "Copiar URL"}</button>
          <ol className="mt-3 list-decimal space-y-1 pl-4 text-[11px] text-slate-400">{steps.after.map((s) => <li key={s}>{s}</li>)}</ol>
          <button type="button" onClick={() => setCreated(null)} className="mt-2 text-[11px] text-slate-500 underline">Já copiei, fechar</button>
        </div>
      ) : null}

      {formOpen ? (
        <div className="mt-3 space-y-2">
          <ol className="list-decimal space-y-1 pl-4 text-[11px] text-slate-400">{steps.before.map((s) => <li key={s}>{s}</li>)}</ol>
          <label className="block text-[11px] text-slate-400">Nome desta URL
            <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-white outline-none focus:border-red-400/40" />
          </label>
          {steps.secretLabel ? (
            <label className="block text-[11px] text-slate-400">{steps.secretLabel}
              <input type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-white outline-none focus:border-red-400/40" />
              <span className="mt-1 block text-[10px] text-slate-500">{steps.secretHelp} Fica guardado só no servidor; nunca aparece de novo na tela.</span>
            </label>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void create()} disabled={busy === "create"} className={btn + " border-red-400/30 text-red-100 hover:bg-red-500/10"}>{busy === "create" ? "Gerando…" : "Gerar URL do webhook"}</button>
            <button type="button" onClick={() => setFormOpen(false)} className={btn + " border-white/10 text-slate-300 hover:bg-white/5"}>Cancelar</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => { setFormOpen(true); setCreated(null); setMessage(null); }} className={btn + " mt-3 border-red-400/30 text-red-100 hover:bg-red-500/10"}>Gerar URL do webhook</button>
      )}

      {message ? <p className="mt-2 text-[11px] text-slate-300">{message}</p> : null}
      {failure ? <div className="mt-3"><ErrorDetailsBox input={failure} onRetry={() => void load()} compact /></div> : null}

      {endpoints?.length ? (
        <ul className="mt-3 space-y-2">
          {endpoints.map((endpoint) => {
            const base = `${origin}${webhookPath(endpoint.id)}`;
            return (
              <li key={endpoint.id} className="rounded-lg border border-white/5 bg-black/20 p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-200">{endpoint.label}</span>
                  <span className={endpoint.active ? "text-emerald-300" : "text-slate-500"}>{endpoint.active ? "ATIVA" : "DESATIVADA"}</span>
                </div>
                <p className="mt-1 text-[10px] text-slate-500">Criada {formatDateTimeLocalized(endpoint.created_at)} · último aviso {endpoint.last_event_at ? formatDateTimeLocalized(endpoint.last_event_at) : "nenhum ainda"}{endpoint.secret_hint ? ` · código terminado em ${endpoint.secret_hint}` : ""}</p>
                {endpoint.active ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => copy(base, endpoint.id)} title={provider === "generic" ? "Copia o endereço sem o código final (o código só aparece na criação)." : undefined} className={btn + " border-white/10 text-slate-300 hover:bg-white/5"}>{copied === endpoint.id ? "Copiado ✓" : provider === "generic" ? "Copiar endereço (sem código)" : "Copiar URL"}</button>
                    <button type="button" onClick={() => void test(endpoint.id)} disabled={busy === `test:${endpoint.id}`} className={btn + " border-red-400/30 text-red-100 hover:bg-red-500/10"}>{busy === `test:${endpoint.id}` ? "Enviando…" : "Receber evento de teste"}</button>
                    <button type="button" onClick={() => void disable(endpoint)} disabled={busy === `off:${endpoint.id}`} className={btn + " border-white/10 text-slate-300 hover:bg-white/5"}>Desativar</button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {endpoints?.length ? (
        <div className="mt-3">
          <p className="text-[10px] font-semibold tracking-[.15em] text-slate-500">ÚLTIMOS AVISOS RECEBIDOS</p>
          {events.length ? (
            <ul className="mt-2 space-y-1.5">
              {events.map((ev) => {
                const s = ev.summary as { order_id?: string; product?: string; status?: string; amount_cents?: number; currency?: string };
                return (
                  <li key={ev.id} className="flex flex-wrap items-center gap-2 rounded-md border border-white/5 px-2 py-1.5 text-[11px]">
                    <span className={"rounded border px-1.5 py-0.5 text-[9px] font-semibold " + (ev.is_test ? "border-orange-400/40 text-orange-300" : "border-emerald-400/30 text-emerald-300")}>{ev.is_test ? "TESTE" : "OBSERVADO"}</span>
                    <span className="text-slate-300">{ev.event_type ?? "evento"}</span>
                    {s.product ? <span className="text-slate-500">{s.product}</span> : null}
                    {typeof s.amount_cents === "number" && s.currency ? <span className="text-slate-400">{money(s.amount_cents, s.currency)}</span> : null}
                    <span className="ml-auto text-slate-600">{formatDateTimeLocalized(ev.received_at)}</span>
                  </li>
                );
              })}
            </ul>
          ) : <p className="mt-1 text-[11px] text-slate-600">Nenhum aviso recebido ainda. Use "Receber evento de teste" para conferir o caminho.</p>}
        </div>
      ) : null}
    </div>
  );
}
