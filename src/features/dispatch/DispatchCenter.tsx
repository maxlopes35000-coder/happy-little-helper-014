import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addTargets,
  createCampaign,
  enqueue,
  fetchStatus,
  launchAds,
  resetFailed,
  runBatch,
  saveAccount,
  type Campaign,
  type Channel,
  type ManualLink,
  type StatusMap,
} from "./api";
import { dispatchDb } from "./db";
import { dispatchBudget, nextBatchSize, shouldContinue } from "./plan";

const CHANNELS: Array<{ id: Channel; label: string; note: string }> = [
  { id: "whatsapp", label: "WhatsApp (Cloud API)", note: "Template aprovado, só contatos com opt-in." },
  { id: "telegram", label: "Telegram", note: "Bot precisa ser admin do canal ou grupo." },
  { id: "email", label: "E-mail (Resend)", note: "Envio pela sua conta Resend." },
  { id: "whatsapp_group", label: "Grupo de WhatsApp", note: "Gera link de compartilhamento manual." },
  { id: "facebook_group", label: "Grupo do Facebook", note: "Gera link de compartilhamento manual." },
];

const TARGET_CHANNELS: Array<{ id: Channel; label: string; placeholder: string; consent: boolean }> = [
  { id: "whatsapp", label: "WhatsApp", placeholder: "+5511999999999 | Nome | sim", consent: true },
  { id: "telegram", label: "Telegram", placeholder: "-1001234567890 | Nome do grupo", consent: false },
  { id: "email", label: "E-mail", placeholder: "cliente@email.com | Nome", consent: false },
  { id: "whatsapp_group", label: "Grupo de WhatsApp", placeholder: "https://chat.whatsapp.com/...", consent: false },
  { id: "facebook_group", label: "Grupo do Facebook", placeholder: "https://facebook.com/groups/...", consent: false },
];

type AccountField = { key: string; label: string; type?: string; placeholder?: string };

const ACCOUNT_FIELDS: Partial<Record<Channel, AccountField[]>> = {
  whatsapp: [
    { key: "phone_number_id", label: "Phone number ID" },
    { key: "token", label: "Token permanente", type: "password" },
    { key: "template_name", label: "Nome do template (opcional)", placeholder: "promo_oferta" },
    { key: "template_language", label: "Idioma do template", placeholder: "pt_BR" },
  ],
  telegram: [{ key: "bot_token", label: "Token do bot", type: "password" }],
  email: [
    { key: "api_key", label: "API key Resend", type: "password" },
    { key: "from", label: "Remetente", placeholder: "ofertas@seudominio.com" },
    { key: "subject", label: "Assunto padrão" },
    { key: "reply_to", label: "Responder para (opcional)" },
  ],
  meta_ads: [
    { key: "access_token", label: "Access token", type: "password" },
    { key: "ad_account_id", label: "Conta de anúncios", placeholder: "act_1234567890" },
    { key: "page_id", label: "Page ID" },
    { key: "pixel_id", label: "Pixel ID (opcional)" },
    { key: "daily_budget_cents", label: "Orçamento diário (centavos)", placeholder: "2000" },
  ],
  google_ads: [
    { key: "developer_token", label: "Developer token", type: "password" },
    { key: "client_id", label: "Client ID" },
    { key: "client_secret", label: "Client secret", type: "password" },
    { key: "refresh_token", label: "Refresh token", type: "password" },
    { key: "customer_id", label: "Customer ID", placeholder: "123-456-7890" },
    { key: "login_customer_id", label: "Login customer ID (opcional)" },
    { key: "daily_budget_micros", label: "Orçamento diário (micros)", placeholder: "20000000" },
  ],
};

const emptyCampaign = {
  name: "",
  product_name: "",
  offer_url: "",
  message_body: "",
  image_url: "",
  daily_cap: 200,
};

export function DispatchCenter() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignId, setCampaignId] = useState<string>("");
  const [form, setForm] = useState({ ...emptyCampaign });
  const [channels, setChannels] = useState<Channel[]>(["whatsapp", "telegram"]);
  const [accounts, setAccounts] = useState<Record<string, Record<string, string>>>({});
  const [accountMsg, setAccountMsg] = useState<Record<string, string>>({});
  const [audienceChannel, setAudienceChannel] = useState<Channel>("whatsapp");
  const [audience, setAudience] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<StatusMap | null>(null);
  const [manualLinks, setManualLinks] = useState<ManualLink[]>([]);
  const [busy, setBusy] = useState<string>("");
  const [log, setLog] = useState<string>("");
  const [targetCount, setTargetCount] = useState<number | null>(null);
  const [accountStatus, setAccountStatus] = useState<
    Array<{ channel: Channel; status: string; last_checked_at: string | null }>
  >([]);
  const [loadError, setLoadError] = useState<string>("");

  const selected = useMemo(
    () => campaigns.find((c) => c.id === campaignId) ?? null,
    [campaigns, campaignId],
  );

  const refreshStatus = useCallback(async (id: string) => {
    if (!id) return;
    try {
      setStatus(await fetchStatus(id));
    } catch {
      /* silencioso */
    }
  }, []);

  const loadCampaigns = useCallback(async () => {
    const { data, error } = await dispatchDb
      .from("dispatch_campaigns")
      .select("id, name, product_name, offer_url, message_body, image_url, status, daily_cap")
      .order("updated_at", { ascending: false })
      .limit(200);
    if (error) {
      setLoadError("Não consegui carregar as campanhas agora. Recarregue a página.");
      return;
    }
    setLoadError("");
    setCampaigns((data ?? []) as Campaign[]);
  }, []);

  const loadAccountStatus = useCallback(async () => {
    const { data } = await dispatchDb
      .from("dispatch_accounts")
      .select("channel, status, last_checked_at");
    const rows = (data ?? []) as Array<{
      channel: Channel;
      status: string;
      last_checked_at: string | null;
    }>;
    setAccountStatus(
      rows.map((row) => ({
        channel: row.channel,
        status: String(row.status ?? "unconfigured"),
        last_checked_at: row.last_checked_at ?? null,
      })),
    );
  }, []);

  const refreshTargetCount = useCallback(async (id: string) => {
    if (!id) {
      setTargetCount(null);
      return;
    }
    const { count, error } = await dispatchDb
      .from("dispatch_targets")
      .select("id", { count: "exact", head: true })
      .eq("campaign_id", id);
    setTargetCount(error ? null : (count ?? 0));
  }, []);

  useEffect(() => {
    loadCampaigns();
    loadAccountStatus();
  }, [loadCampaigns, loadAccountStatus]);

  useEffect(() => {
    refreshTargetCount(campaignId);
  }, [campaignId, refreshTargetCount]);

  useEffect(() => {
    refreshStatus(campaignId);
  }, [campaignId, refreshStatus]);

  useEffect(() => {
    if (!campaignId) return;
    const timer = setInterval(() => refreshStatus(campaignId), 4000);
    return () => clearInterval(timer);
  }, [campaignId, refreshStatus]);

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const toggleChannel = (channel: Channel) =>
    setChannels((list) =>
      list.includes(channel) ? list.filter((c) => c !== channel) : [...list, channel],
    );

  async function handleCreate() {
    setBusy("create");
    setLog("");
    try {
      const campaign = await createCampaign({
        name: form.name.trim(),
        product_name: form.product_name.trim() || undefined,
        offer_url: form.offer_url.trim(),
        message_body: form.message_body.trim(),
        image_url: form.image_url.trim() || undefined,
        daily_cap: Number(form.daily_cap) || 200,
      });
      setCampaigns((list) => [campaign, ...list]);
      setCampaignId(campaign.id);
      setLog("Campanha criada.");
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    } finally {
      setBusy("");
    }
  }

  async function handleSaveAccount(channel: Channel) {
    setBusy(`acc-${channel}`);
    try {
      const config = accounts[channel] ?? {};
      await saveAccount(channel, config);
      setAccountMsg((m) => ({ ...m, [channel]: "Salvo." }));
    } catch (error) {
      setAccountMsg((m) => ({ ...m, [channel]: `Erro: ${(error as Error).message}` }));
    } finally {
      setBusy("");
    }
  }

  function parseAudience(): Array<{ channel: Channel; address: string; display_name?: string | undefined; consent: boolean }> {
    return audience
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split("|").map((part) => part.trim());
        const address = parts[0] ?? "";
        const name = parts[1] ?? "";
        const flag = parts[2] ?? "";
        const allowed = ["sim", "s", "true", "1", "yes"].includes(flag.toLowerCase());
        return {
          channel: audienceChannel,
          address,
          display_name: name || undefined,
          consent: consent || allowed,
        };
      })
      .filter((t) => t.address.length >= 3);
  }

  async function handleAddTargets() {
    if (!campaignId) return setLog("Crie ou selecione uma campanha.");
    const targets = parseAudience();
    if (!targets.length) return setLog("Cole pelo menos um contato.");
    setBusy("targets");
    try {
      const result = await addTargets(campaignId, targets);
      setLog(`${result.inserted} contato(s) adicionado(s).`);
      await refreshTargetCount(campaignId);
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    } finally {
      setBusy("");
    }
  }

  async function handleDispatch() {
    if (!campaignId) return setLog("Selecione uma campanha.");
    if (!channels.length) return setLog("Escolha pelo menos um canal.");

    const already = status
      ? Object.values(status.by_status).reduce((sum, n) => sum + n, 0)
      : 0;
    const cap = selected?.daily_cap ?? (Number(form.daily_cap) || 200);
    const confirmed = window.confirm(
      already > 0
        ? `Esta campanha já tem ${already} mensagem(ns) registrada(s). Disparar de novo cria novos envios e pode duplicar contatos. Continuar?`
        : `Disparar agora para os contatos desta campanha? Limite por disparo: ${cap}.`,
    );
    if (!confirmed) return;

    setBusy("dispatch");
    setLog("Preparando fila...");
    try {
      const prepared = await enqueue(campaignId, channels);
      setManualLinks(prepared.manual_links ?? []);
      setLog(
        `Fila: ${prepared.queued} mensagens, ${prepared.skipped} sem opt-in, ${prepared.manual} link(s) manual(is).`,
      );

      const budget = dispatchBudget(prepared.queued, cap);
      let processed = 0;
      let sent = 0;
      let failed = 0;
      let guard = 0;
      let lastProcessed = 1;
      let hitDailyCap = false;
      while (shouldContinue(processed, budget, lastProcessed) && guard < 200) {
        guard++;
        const result = await runBatch(campaignId, nextBatchSize(processed, budget));
        processed += result.processed;
        lastProcessed = result.processed;
        sent += result.sent;
        failed += result.failed;
        if (result.capped) hitDailyCap = true;
        setLog(
          `Processadas ${processed} · enviadas ${sent} · falhas ${failed} · restantes ${result.remaining}`,
        );
        await refreshStatus(campaignId);
      }
      const leftover = Math.max(0, prepared.queued - processed);
      setLog(
        `Disparo concluído: ${sent} enviadas, ${failed} falhas.` +
          (leftover > 0
            ? ` ${leftover} ficaram na fila` +
              (hitDailyCap
                ? " (limite diário da campanha atingido)."
                : ` (limite por disparo: ${cap}).`)
            : ""),
      );
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    } finally {
      setBusy("");
      refreshStatus(campaignId);
    }
  }

  async function handleLaunchAds(channel: "meta_ads" | "google_ads") {
    if (!campaignId) return setLog("Selecione uma campanha.");
    setBusy(channel);
    try {
      const result = await launchAds(campaignId, channel);
      setLog(`Anúncio criado (pausado): ${result.providerId ?? "ok"}`);
    } catch (error) {
      setLog(`Erro: ${(error as Error).message}`);
    } finally {
      setBusy("");
    }
  }

  const totalByStatus = status?.by_status ?? {};
  const audienceChannelInfo = TARGET_CHANNELS.find((c) => c.id === audienceChannel)!;

  return (
    <div className="space-y-6 text-white/85">
      {/* 1. campanha */}
      <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
        <h2 className="font-semibold text-white">1. Campanha</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Nome da campanha" value={form.name} onChange={(v) => set({ name: v })} />
          <Field label="Produto" value={form.product_name} onChange={(v) => set({ product_name: v })} />
          <Field label="Link da oferta (https)" value={form.offer_url} onChange={(v) => set({ offer_url: v })} />
          <Field label="Imagem (https, opcional)" value={form.image_url} onChange={(v) => set({ image_url: v })} />
          <label className="text-xs text-white/50">
            Limite por disparo
            <input
              type="number"
              min={1}
              max={5000}
              value={form.daily_cap}
              onChange={(e) =>
                set({ daily_cap: Math.max(1, Math.min(5000, Number(e.target.value) || 1)) })
              }
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
            />
            <span className="mt-1 block text-[11px] text-white/35">
              Máximo de envios por disparo (1 a 5000). O restante fica na fila.
            </span>
          </label>
        </div>
        <label className="mt-3 block text-xs text-white/50">
          Mensagem — use {"{{nome}}"}, {"{{produto}}"} e {"{{link}}"}
          <textarea
            value={form.message_body}
            onChange={(e) => set({ message_body: e.target.value })}
            rows={5}
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
            placeholder="Oi {{nome}}, o {{produto}} está com condição especial hoje. Dá uma olhada: {{link}}"
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCreate}
            disabled={busy === "create"}
            className="rounded-lg bg-[#FF4D4D] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy === "create" ? "Criando..." : "Criar nova campanha"}
          </button>
          <select
            value={campaignId}
            onChange={(e) => {
              const id = e.target.value;
              setCampaignId(id);
              const chosen = campaigns.find((c) => c.id === id);
              if (chosen) {
                setForm({
                  name: chosen.name,
                  product_name: chosen.product_name ?? "",
                  offer_url: chosen.offer_url,
                  message_body: chosen.message_body,
                  image_url: chosen.image_url ?? "",
                  daily_cap: chosen.daily_cap ?? 200,
                });
              }
            }}
            className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          >
            <option value="">Selecionar campanha existente</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {selected && (
            <span className="text-xs text-white/45">
              status {selected.status} · limite {selected.daily_cap}
            </span>
          )}
        </div>
        {loadError && (
          <p className="mt-3 rounded-lg border border-[#FF4D4D]/30 bg-[#FF4D4D]/10 p-3 text-xs text-[#FF9B9B]">
            {loadError}{" "}
            <button
              type="button"
              onClick={loadCampaigns}
              className="underline underline-offset-2 hover:text-white"
            >
              Tentar de novo
            </button>
          </p>
        )}
      </section>

      {/* 2. canais */}
      <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
        <h2 className="font-semibold text-white">2. Canais</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {CHANNELS.map((channel) => (
            <label
              key={channel.id}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                channels.includes(channel.id) ? "border-[#FF4D4D]/50 bg-[#FF4D4D]/5" : "border-white/10"
              }`}
            >
              <input
                type="checkbox"
                checked={channels.includes(channel.id)}
                onChange={() => toggleChannel(channel.id)}
                className="mt-1 accent-[#FF4D4D]"
              />
              <span>
                <span className="block text-sm font-medium text-white">{channel.label}</span>
                <span className="block text-xs text-white/45">{channel.note}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {(Object.keys(ACCOUNT_FIELDS) as Channel[]).map((channel) => (
            <details key={channel} className="rounded-lg border border-white/10 bg-black/20 p-3">
              <summary className="cursor-pointer text-sm font-medium text-white/80">
                Credenciais · {channel}
              </summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {ACCOUNT_FIELDS[channel]!.map((field) => (
                  <label key={field.key} className="text-xs text-white/50">
                    {field.label}
                    <input
                      type={field.type ?? "text"}
                      placeholder={field.placeholder}
                      value={accounts[channel]?.[field.key] ?? ""}
                      onChange={(e) =>
                        setAccounts((a) => ({
                          ...a,
                          [channel]: { ...(a[channel] ?? {}), [field.key]: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-md border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSaveAccount(channel)}
                  disabled={busy === `acc-${channel}`}
                  className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-white hover:bg-white/5 disabled:opacity-50"
                >
                  Salvar credenciais
                </button>
                {accountMsg[channel] && (
                  <span className="text-xs text-white/50">{accountMsg[channel]}</span>
                )}
              </div>
            </details>
          ))}
        </div>

        {accountStatus.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {accountStatus.map((account) => (
              <span
                key={account.channel}
                className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-white/50"
              >
                {account.channel}:{" "}
                {account.status === "ready"
                  ? account.last_checked_at
                    ? "pronto"
                    : "salvo, não testado"
                  : account.status === "error"
                    ? "erro"
                    : "não configurado"}
                {account.last_checked_at
                  ? ` · ${new Date(account.last_checked_at).toLocaleDateString("pt-BR")}`
                  : ""}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 3. público */}
      <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
        <h2 className="font-semibold text-white">3. Público</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <select
            value={audienceChannel}
            onChange={(e) => setAudienceChannel(e.target.value as Channel)}
            className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          >
            {TARGET_CHANNELS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs text-white/60">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="accent-[#FF4D4D]"
            />
            Confirmo que estes contatos autorizaram o recebimento
          </label>
        </div>
        <textarea
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          rows={5}
          placeholder={audienceChannelInfo.placeholder}
          className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#FF4D4D]/50"
        />
        <button
          type="button"
          onClick={handleAddTargets}
          disabled={busy === "targets"}
          className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
        >
          {busy === "targets" ? "Adicionando..." : "Adicionar à campanha"}
        </button>
        {campaignId && (
          <p className="mt-2 text-xs text-white/45">
            {targetCount === null
              ? "Não consegui contar os contatos agora."
              : `${targetCount} contato(s) cadastrado(s) nesta campanha.`}
          </p>
        )}
      </section>

      {/* 4. disparo */}
      <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
        <h2 className="font-semibold text-white">4. Disparo</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDispatch}
            disabled={busy === "dispatch" || !campaignId}
            className="rounded-lg bg-[#FF4D4D] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy === "dispatch" ? "Disparando..." : "Disparar agora"}
          </button>
          <button
            type="button"
            onClick={() => handleLaunchAds("meta_ads")}
            disabled={busy === "meta_ads" || !campaignId}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-white hover:bg-white/5 disabled:opacity-50"
          >
            Criar anúncio Meta (pausado)
          </button>
          <button
            type="button"
            onClick={() => handleLaunchAds("google_ads")}
            disabled={busy === "google_ads" || !campaignId}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-white hover:bg-white/5 disabled:opacity-50"
          >
            Criar anúncio Google (pausado)
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!campaignId) return;
              if (
                !window.confirm(
                  "Reenfileirar todas as mensagens com falha? Elas voltam para a fila e serão enviadas de novo.",
                )
              ) {
                return;
              }
              try {
                const r = await resetFailed(campaignId);
                setLog(`${r.requeued} mensagem(ns) reenfileirada(s).`);
                refreshStatus(campaignId);
              } catch (error) {
                setLog(`Erro: ${(error as Error).message}`);
              }
            }}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-white hover:bg-white/5"
          >
            Reenfileirar falhas
          </button>
        </div>

        {log && <p className="mt-3 rounded-lg border border-white/10 bg-black/30 p-3 text-xs text-white/70">{log}</p>}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {["queued", "sent", "failed", "skipped", "manual"].map((key) => (
            <div key={key} className="rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="text-xs uppercase tracking-wider text-white/40">{key}</div>
              <div className="text-xl font-bold text-white">{totalByStatus[key] ?? 0}</div>
            </div>
          ))}
        </div>

        {manualLinks.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-white">Links de publicação manual</h3>
            <ul className="mt-2 space-y-1">
              {manualLinks.map((link, index) => (
                <li key={`${link.channel}-${index}`}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[#FF4D4D] underline-offset-2 hover:underline"
                  >
                    Abrir compartilhamento · {link.channel}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {selected && (
        <p className="text-center text-xs text-white/30">
          Campanha ativa: {selected.name} · {selected.offer_url}
        </p>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-xs text-white/50">
      {label}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
      />
    </label>
  );
}
