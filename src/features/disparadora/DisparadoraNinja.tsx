import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  SkipForward,
  Square,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCurrentProject } from "@/lib/ninja-data";
import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_BACKEND } from "@/config/public-backend";
import {
  DISPARADORA_CHANNELS,
  channelInfo,
  cycleComplete,
  hasErrors,
  ITEM_STATUS_LABEL,
  SESSION_STATUS_LABEL,
  validateItem,
  validateSession,
  type DisparadoraChannel,
  type ItemStatus,
  type MediaType,
  type SessionStatus,
} from "@/services/disparadora";
import {
  createItem,
  createSession,
  deleteItem,
  deleteSession,
  listItems,
  listRuns,
  listSessions,
  logRun,
  updateItem,
  updateSession,
  type ItemRow,
  type RunRow,
  type SessionRow,
} from "./db";
import { MODE_LABEL, PUBLISHING_CAPABILITIES } from "@/services/publishing-capabilities";

const emptyItemForm = {
  channel: "tiktok" as DisparadoraChannel,
  body: "",
  mediaType: "none" as MediaType,
  mediaUrl: "",
  creatorAssetId: "",
  targetLabel: "",
  targetUrl: "",
};

const statusTone: Record<SessionStatus, string> = {
  draft: "border-white/15 text-white/60",
  running: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  paused: "border-amber-400/40 bg-amber-400/10 text-amber-200",
  stopped: "border-white/15 text-white/50",
};

function when(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "agora";
  if (diff < 3_600_000) return `há ${Math.floor(diff / 60_000)} min`;
  if (diff < 86_400_000) return `há ${Math.floor(diff / 3_600_000)} h`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function DisparadoraNinja() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId ?? null;

  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [items, setItems] = useState<ItemRow[]>([]);
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [assets, setAssets] = useState<Array<{ id: string; name: string; asset_type: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [readError, setReadError] = useState("");
  const [busy, setBusy] = useState("");
  const [log, setLog] = useState("");
  const [sessionForm, setSessionForm] = useState({ name: "", min: 60, max: 180, loop: true });
  const [itemForm, setItemForm] = useState({ ...emptyItemForm });

  const selected = useMemo(
    () => sessions.find((s) => s.id === selectedId) ?? null,
    [sessions, selectedId],
  );

  // A extensão assistente lê este endereço público (nunca a service key) para
  // conversar com o Supabase usando o token da sessão já autenticada.
  useEffect(() => {
    const url = import.meta.env["VITE_SUPABASE_URL"] || PUBLIC_BACKEND.VITE_SUPABASE_URL;
    const key =
      import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      PUBLIC_BACKEND.VITE_SUPABASE_PUBLISHABLE_KEY;
    (window as unknown as { __NINJA_DISPARADORA__?: { url: string; key: string } })
      .__NINJA_DISPARADORA__ = { url, key };
  }, []);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      setSessions(await listSessions());
      setReadError("");
    } catch {
      setReadError("Não consegui ler as sessões agora. Tente de novo.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setItems([]);
      setRuns([]);
      return;
    }
    try {
      const [nextItems, nextRuns] = await Promise.all([listItems(id), listRuns(id)]);
      setItems(nextItems);
      setRuns(nextRuns);
    } catch {
      setItems([]);
      setRuns([]);
      setReadError("Não consegui ler a fila desta sessão.");
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  useEffect(() => {
    if (!projectId) return;
    void (async () => {
      const { data } = await supabase
        .from("creator_assets")
        .select("id, name, asset_type")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(100);
      setAssets((data ?? []) as Array<{ id: string; name: string; asset_type: string }>);
    })();
  }, [projectId]);

  async function handleCreateSession() {
    const errors = validateSession({
      name: sessionForm.name,
      minGapSeconds: sessionForm.min,
      maxGapSeconds: sessionForm.max,
    });
    if (hasErrors(errors)) {
      toast.error(Object.values(errors).find(Boolean) ?? "Confira os dados da sessão.");
      return;
    }
    setBusy("session");
    try {
      const row = await createSession({
        name: sessionForm.name.trim(),
        min_gap_seconds: sessionForm.min,
        max_gap_seconds: sessionForm.max,
        loop: sessionForm.loop,
      });
      setSessions((list) => [row, ...list]);
      setSelectedId(row.id);
      setSessionForm({ name: "", min: 60, max: 180, loop: true });
      setLog("Sessão criada. Adicione os itens da fila.");
      toast.success("Sessão criada.");
    } catch {
      toast.error("Não foi possível criar a sessão.");
    } finally {
      setBusy("");
    }
  }

  async function changeStatus(status: SessionStatus) {
    if (!selected) return;
    setBusy(status);
    try {
      const patch = {
        status,
        last_started_at: status === "running" ? new Date().toISOString() : selected.last_started_at,
        last_paused_at: status === "paused" ? new Date().toISOString() : selected.last_paused_at,
      };
      await updateSession(selected.id, patch);
      setSessions((list) => list.map((s) => (s.id === selected.id ? { ...s, ...patch } : s)));
      setLog(
        status === "running"
          ? "Sessão em modo rodando. A extensão assistente vai abrir o compositor de cada item."
          : status === "paused"
            ? "Sessão pausada. Nada novo será aberto até você retomar."
            : "Sessão parada.",
      );
    } catch {
      toast.error("Não foi possível mudar o estado da sessão.");
    } finally {
      setBusy("");
    }
  }

  async function handleDeleteSession() {
    if (!selected) return;
    if (!window.confirm(`Apagar a sessão “${selected.name}” e todos os itens dela?`)) return;
    setBusy("delete-session");
    try {
      await deleteSession(selected.id);
      setSessions((list) => list.filter((s) => s.id !== selected.id));
      setSelectedId("");
      setLog("Sessão apagada.");
      toast.success("Sessão apagada.");
    } catch {
      toast.error("Não foi possível apagar a sessão.");
    } finally {
      setBusy("");
    }
  }

  async function handleAddItem() {
    if (!selected) {
      toast.error("Crie ou selecione uma sessão primeiro.");
      return;
    }
    const input = {
      channel: itemForm.channel,
      body: itemForm.body,
      mediaType: itemForm.mediaType,
      mediaUrl: itemForm.mediaUrl,
      creatorAssetId: itemForm.creatorAssetId || null,
      targetLabel: itemForm.targetLabel,
      targetUrl: itemForm.targetUrl,
    };
    const errors = validateItem(input);
    if (hasErrors(errors)) {
      toast.error(Object.values(errors).find(Boolean) ?? "Confira o item.");
      return;
    }
    setBusy("item");
    try {
      const usesAsset = Boolean(input.creatorAssetId);
      const nextPosition = items.reduce((max, item) => Math.max(max, item.position), -1) + 1;
      await createItem({
        session_id: selected.id,
        position: nextPosition,
        channel: input.channel,
        body: input.body.trim(),
        media_type: input.mediaType,
        media_url:
          input.mediaType !== "none" && !usesAsset && input.mediaUrl.trim()
            ? input.mediaUrl.trim()
            : null,
        creator_asset_id: usesAsset ? input.creatorAssetId : null,
        target_label: input.targetLabel.trim() || null,
        target_url: input.targetUrl.trim() || null,
      });
      setItemForm({ ...emptyItemForm });
      await loadDetail(selected.id);
      setLog("Item adicionado à fila.");
      toast.success("Item adicionado.");
    } catch {
      toast.error("Não foi possível adicionar o item.");
    } finally {
      setBusy("");
    }
  }

  async function markItem(item: ItemRow, status: Extract<ItemStatus, "published" | "skipped" | "failed">) {
    setBusy(item.id);
    try {
      await updateItem(item.id, {
        status,
        post_count: item.post_count + (status === "published" ? 1 : 0),
        last_published_at: status === "published" ? new Date().toISOString() : item.last_published_at,
      });
      await logRun({
        session_id: item.session_id,
        item_id: item.id,
        channel: item.channel,
        status,
        note: status === "failed" ? "Falha informada pelo dono" : null,
      });
      const refreshed = await listItems(item.session_id);
      if (selected?.loop && selected.status === "running" && cycleComplete(refreshed)) {
        for (const row of refreshed) {
          if (row.status !== "pending") await updateItem(row.id, { status: "pending" });
        }
        setLog("Volta concluída; a fila reiniciou porque a sessão repete.");
      }
      await loadDetail(item.session_id);
      toast.success(
        status === "published"
          ? "Publicação registrada."
          : status === "skipped"
            ? "Item pulado."
            : "Falha registrada.",
      );
    } catch {
      toast.error("Não foi possível registrar o resultado.");
    } finally {
      setBusy("");
    }
  }

  async function handleDeleteItem(item: ItemRow) {
    setBusy(item.id);
    try {
      await deleteItem(item.id);
      await loadDetail(item.session_id);
      toast.success("Item apagado.");
    } catch {
      toast.error("Não foi possível apagar o item.");
    } finally {
      setBusy("");
    }
  }

  async function reopenCycle() {
    if (!selected) return;
    setBusy("reopen");
    try {
      for (const item of items) {
        if (item.status !== "pending") await updateItem(item.id, { status: "pending" });
      }
      await loadDetail(selected.id);
      setLog("Volta reaberta: todos os itens voltaram para a fila.");
      toast.success("Volta reaberta.");
    } catch {
      toast.error("Não foi possível reabrir a volta.");
    } finally {
      setBusy("");
    }
  }

  function openComposer(item: ItemRow) {
    const info = channelInfo(item.channel);
    if (!info.composer) {
      toast.message(info.note);
      return;
    }
    window.open(info.composer, "_blank", "noopener,noreferrer");
  }

  const pending = items.filter((i) => i.status === "pending").length;

  return (
    <div className="space-y-6 text-white/85">
      <section className="rounded-xl border border-[#FF4D4D]/25 bg-[#FF4D4D]/5 p-4 text-sm">
        <p className="font-semibold text-white">Publicação assistida, sem robô clicando por você.</p>
        <p className="mt-1 text-white/60">
          A plataforma monta a fila e a extensão abre o compositor oficial de cada canal. Você escolhe a
          mídia e confirma o “publicar”. Nada é postado sozinho, nada faz login por você. Kwai só pelo app;
          grupos do Facebook apenas nos que você já participa.
        </p>
      </section>

      {/* 1. sessões */}
      <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
        <h2 className="font-semibold text-white">1. Sessões</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <label className="text-xs text-white/50 sm:col-span-2">
            Nome da sessão
            <input
              value={sessionForm.name}
              onChange={(e) => setSessionForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex.: Lançamento de Natal"
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
            />
          </label>
          <label className="text-xs text-white/50">
            Espera mínima (s)
            <input
              type="number"
              min={10}
              max={86400}
              value={sessionForm.min}
              onChange={(e) => setSessionForm((f) => ({ ...f, min: Number(e.target.value) || 10 }))}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
            />
          </label>
          <label className="text-xs text-white/50">
            Espera máxima (s)
            <input
              type="number"
              min={10}
              max={86400}
              value={sessionForm.max}
              onChange={(e) => setSessionForm((f) => ({ ...f, max: Number(e.target.value) || 10 }))}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-white/60">
            <input
              type="checkbox"
              checked={sessionForm.loop}
              onChange={(e) => setSessionForm((f) => ({ ...f, loop: e.target.checked }))}
              className="accent-[#FF4D4D]"
            />
            Repetir a fila sem parar
          </label>
          <button
            type="button"
            onClick={handleCreateSession}
            disabled={busy === "session"}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF4D4D] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            <Plus size={15} />
            {busy === "session" ? "Criando..." : "Criar sessão"}
          </button>
          <button
            type="button"
            onClick={() => void loadSessions()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-white hover:bg-white/5"
          >
            <RefreshCw size={13} /> Atualizar
          </button>
        </div>

        {loading ? (
          <p className="mt-4 flex items-center gap-2 text-xs text-white/50">
            <Loader2 className="animate-spin" size={14} /> Lendo sessões...
          </p>
        ) : readError ? (
          <p className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            {readError}
          </p>
        ) : !sessions.length ? (
          <p className="mt-4 text-xs text-white/45">Nenhuma sessão ainda. Crie a primeira acima.</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {sessions.map((session) => (
              <li key={session.id}>
                <div
                  className={`flex items-center gap-3 rounded-lg border p-3 ${
                    session.id === selectedId ? "border-[#FF4D4D]/50 bg-[#FF4D4D]/5" : "border-white/10"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(session.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-sm font-semibold text-white">{session.name}</span>
                    <span className="mt-0.5 block text-[11px] text-white/45">
                      {session.min_gap_seconds}–{session.max_gap_seconds}s · {session.loop ? "repete" : "uma vez"} ·{" "}
                      {when(session.updated_at)}
                    </span>
                  </button>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] ${statusTone[session.status]}`}>
                    {SESSION_STATUS_LABEL[session.status]}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <>
          {/* 2. controle */}
          <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-white">2. {selected.name}</h2>
                <p className="mt-0.5 text-[11px] text-white/45">
                  {items.length} item(ns) · {pending} na fila · espera de {selected.min_gap_seconds} a{" "}
                  {selected.max_gap_seconds}s · {selected.loop ? "repete a fila" : "para no fim"}
                </p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-[11px] ${statusTone[selected.status]}`}>
                {SESSION_STATUS_LABEL[selected.status]}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void changeStatus("running")}
                disabled={busy === "running" || selected.status === "running"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/90 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                <Play size={13} /> Iniciar
              </button>
              <button
                type="button"
                onClick={() => void changeStatus("paused")}
                disabled={busy === "paused" || selected.status === "paused"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 px-3 py-2 text-xs text-amber-200 disabled:opacity-40"
              >
                <Pause size={13} /> Pausar
              </button>
              <button
                type="button"
                onClick={() => void changeStatus("running")}
                disabled={busy === "running" || selected.status !== "paused"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-white disabled:opacity-40"
              >
                <Play size={13} /> Retomar
              </button>
              <button
                type="button"
                onClick={() => void changeStatus("stopped")}
                disabled={busy === "stopped" || selected.status === "stopped"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-white disabled:opacity-40"
              >
                <Square size={13} /> Parar
              </button>
              <button
                type="button"
                onClick={() => void reopenCycle()}
                disabled={busy === "reopen" || !items.length}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-white disabled:opacity-40"
              >
                <RefreshCw size={13} /> Reabrir volta
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteSession()}
                disabled={busy === "delete-session"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 px-3 py-2 text-xs text-amber-200 disabled:opacity-40"
              >
                <Trash2 size={13} /> Apagar sessão
              </button>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-white/40">
              <Radio size={12} /> Extensão assistente em <code>/extensao-disparadora</code> (instruções no
              README). Ela abre o compositor oficial e copia a descrição; você confirma o publicar. Sem
              extensão, use “Abrir compositor” e marque o resultado manualmente.
            </p>
            {log && <p className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-white/60">{log}</p>}
          </section>

          {/* 3. item */}
          <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
            <h2 className="font-semibold text-white">3. Adicionar item</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-white/50">
                Canal
                <select
                  value={itemForm.channel}
                  onChange={(e) => setItemForm((f) => ({ ...f, channel: e.target.value as DisparadoraChannel }))}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                >
                  {DISPARADORA_CHANNELS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-white/50">
                Mídia
                <select
                  value={itemForm.mediaType}
                  onChange={(e) => setItemForm((f) => ({ ...f, mediaType: e.target.value as MediaType }))}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                >
                  <option value="none">Só texto</option>
                  <option value="image">Imagem</option>
                  <option value="video">Vídeo</option>
                </select>
              </label>
              <label className="text-xs text-white/50">
                Arquivo do cofre (opcional)
                <select
                  value={itemForm.creatorAssetId}
                  onChange={(e) => setItemForm((f) => ({ ...f, creatorAssetId: e.target.value }))}
                  disabled={itemForm.mediaType === "none"}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white disabled:opacity-40"
                >
                  <option value="">Sem arquivo do cofre</option>
                  {assets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name} ({asset.asset_type})
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {itemForm.mediaType !== "none" && !itemForm.creatorAssetId && (
              <label className="mt-3 block text-xs text-white/50">
                Link público da mídia (https)
                <input
                  value={itemForm.mediaUrl}
                  onChange={(e) => setItemForm((f) => ({ ...f, mediaUrl: e.target.value }))}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
                />
              </label>
            )}
            <label className="mt-3 block text-xs text-white/50">
              Descrição do post
              <textarea
                value={itemForm.body}
                onChange={(e) => setItemForm((f) => ({ ...f, body: e.target.value }))}
                rows={4}
                maxLength={5000}
                placeholder="Escreva a legenda que vai no post. Hashtags e link entram aqui."
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
              />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-white/50">
                Grupo/Página (rótulo)
                <input
                  value={itemForm.targetLabel}
                  onChange={(e) => setItemForm((f) => ({ ...f, targetLabel: e.target.value }))}
                  placeholder="Ex.: Grupo Empreendedores BR"
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
                />
              </label>
              <label className="text-xs text-white/50">
                Link do destino (opcional)
                <input
                  value={itemForm.targetUrl}
                  onChange={(e) => setItemForm((f) => ({ ...f, targetUrl: e.target.value }))}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#FF4D4D]/50"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              disabled={busy === "item"}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
            >
              <Plus size={15} />
              {busy === "item" ? "Adicionando..." : "Adicionar à fila"}
            </button>
          </section>

          {/* 4. fila */}
          <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
            <h2 className="font-semibold text-white">4. Fila</h2>
            {!items.length ? (
              <p className="mt-3 text-xs text-white/45">Nenhum item ainda. Adicione o primeiro acima.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {items.map((item, index) => {
                  const info = channelInfo(item.channel);
                  return (
                    <li key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                      <div className="flex flex-wrap items-start gap-2">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/15 text-[11px] text-white/60">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-white/50">
                            {info.label}
                            {item.target_label ? ` · ${item.target_label}` : ""} ·{" "}
                            {item.media_type === "none" ? "só texto" : item.media_type} · {ITEM_STATUS_LABEL[item.status]}
                            {item.post_count > 0 ? ` · ${item.post_count}×` : ""}
                          </p>
                          <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-white">{item.body}</p>
                          {item.media_url && (
                            <a
                              href={item.media_url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-block text-[11px] text-[#FF9B9B] underline underline-offset-2"
                            >
                              Abrir mídia
                            </a>
                          )}
                          {!item.media_url && item.creator_asset_id && (
                            <a
                              href="/creator?aba=biblioteca"
                              className="mt-1 inline-block text-[11px] text-[#FF9B9B] underline underline-offset-2"
                            >
                              Arquivo do cofre: abrir a biblioteca
                            </a>
                          )}
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] ${
                            item.status === "published"
                              ? "border-emerald-400/40 text-emerald-200"
                              : item.status === "failed"
                                ? "border-red-400/40 text-red-200"
                                : "border-white/15 text-white/50"
                          }`}
                        >
                          {ITEM_STATUS_LABEL[item.status]}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openComposer(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-[11px] text-white hover:bg-white/5"
                        >
                          <ExternalLink size={12} /> Abrir compositor
                        </button>
                        <button
                          type="button"
                          onClick={() => void markItem(item, "published")}
                          disabled={busy === item.id || item.status === "published"}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 px-2.5 py-1 text-[11px] text-emerald-200 disabled:opacity-40"
                        >
                          <Check size={12} /> Publicado
                        </button>
                        <button
                          type="button"
                          onClick={() => void markItem(item, "skipped")}
                          disabled={busy === item.id}
                          className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-[11px] text-white/70 disabled:opacity-40"
                        >
                          <SkipForward size={12} /> Pular
                        </button>
                        <button
                          type="button"
                          onClick={() => void markItem(item, "failed")}
                          disabled={busy === item.id}
                          className="rounded-md border border-amber-500/30 px-2.5 py-1 text-[11px] text-amber-200 disabled:opacity-40"
                        >
                          Falhou
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteItem(item)}
                          disabled={busy === item.id}
                          className="ml-auto rounded-md border border-white/10 px-2 py-1 text-[11px] text-white/50 hover:text-white disabled:opacity-40"
                          aria-label="Apagar item"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* 5. histórico */}
          <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
            <h2 className="font-semibold text-white">5. Histórico</h2>
            {!runs.length ? (
              <p className="mt-2 text-xs text-white/45">Nenhuma execução registrada ainda.</p>
            ) : (
              <ul className="mt-2 space-y-1">
                {runs.map((run) => (
                  <li key={run.id} className="flex flex-wrap items-center gap-2 text-[11px] text-white/55">
                    <Clock size={12} />
                    <span>{when(run.created_at)}</span>
                    <span className="text-white/35">·</span>
                    <span>{channelInfo(run.channel as DisparadoraChannel).label}</span>
                    <span className="text-white/35">·</span>
                    <span
                      className={
                        run.status === "published"
                          ? "text-emerald-200"
                          : run.status === "failed"
                            ? "text-red-200"
                            : "text-white/50"
                      }
                    >
                      {run.status === "published" ? "publicado" : run.status === "failed" ? "falhou" : "pulado"}
                    </span>
                    {run.note ? <span className="text-white/35">· {run.note}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {/* 6. publicação oficial no servidor */}
      <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4">
        <h2 className="font-semibold text-white">Publicação oficial no servidor (PC desligado)</h2>
        <p className="mt-1 text-[11px] text-white/45">
          Só liga depois de conectar o app oficial de cada plataforma no servidor. Nada aqui está
          conectado ainda — o que não tem API oficial continua assistido.
        </p>
        <ul className="mt-3 space-y-2">
          {PUBLISHING_CAPABILITIES.map((cap) => (
            <li key={cap.channel} className="rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-white">{cap.label}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    cap.serverSide
                      ? "border-sky-400/40 text-sky-200"
                      : "border-white/15 text-white/50"
                  }`}
                >
                  {cap.serverSide ? "Aguardando conexão" : MODE_LABEL[cap.mode]}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-white/50">{cap.requirement}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
