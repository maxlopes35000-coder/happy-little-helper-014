import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, Plus, Rocket, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { buildTrackedUrl } from "../services/distribution-queue";
import { startRest, useOrganicRest } from "../lib/organic-rest";
import { DEFAULT_REST_MIN, MIN_REST_MIN, isJoined, JOIN_STATUS_LABEL, nicheRadar, planSchedule, searchGroups, validateGroup, type JoinStatus } from "../services/ninja-organica";

const TITLE = "Ninja Orgânica — NINJA PROMAX";
const DESCRIPTION = "Campanhas orgânicas em grupos do Facebook: escolha os grupos do nicho, a plataforma monta a fila com descanso e você publica com um clique.";

export const Route = createFileRoute("/ninja-organica")({
  validateSearch: (s: Record<string, unknown>) => ({ titulo: typeof s.titulo === "string" ? s.titulo : undefined, link: typeof s.link === "string" ? s.link : undefined }),
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: OrganicPage,
});

type Group = { id: string; name: string; url: string; niche: string; allows_links: boolean; rules_note: string | null; join_status: JoinStatus };
type Item = { id: string; body: string; final_url: string | null; scheduled_for: string | null; status: string; organic_group_id: string | null };
const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";

function OrganicPage() {
  const search = Route.useSearch();
  const { data: project } = useCurrentProject();
  const pid = project?.projectId;
  const qc = useQueryClient();
  const groups = useQuery({ enabled: !!pid, queryKey: ["organic", pid, "groups"], queryFn: async () => {
    const columns = "id,name,url,niche,allows_links,rules_note,join_status";
    const { data, error } = await supabase.from("organic_groups").select(columns).eq("project_id", pid!).order("niche").limit(1000);
    if (!error) return (data ?? []) as unknown as Group[];
    // A coluna é nova: sem a migration aplicada, mantém a lista antiga como "participando".
    if (!/join_status|42703|PGRST204/i.test(error.message)) throw error;
    const fallback = await supabase.from("organic_groups").select("id,name,url,niche,allows_links,rules_note").eq("project_id", pid!).order("niche").limit(1000);
    if (fallback.error) throw fallback.error;
    return (fallback.data ?? []).map((row) => ({ ...(row as Omit<Group, "join_status">), join_status: "member" as JoinStatus }));
  } });
  const queue = useQuery({ enabled: !!pid, refetchInterval: 30_000, queryKey: ["organic", pid, "queue"], queryFn: async () => {
    const { data, error } = await supabase.from("distribution_posts").select("id,body,final_url,scheduled_for,status,organic_group_id").eq("project_id", pid!).eq("channel", "facebook_group").eq("status", "scheduled").not("organic_group_id", "is", null).order("scheduled_for").limit(500);
    if (error) throw error; return (data ?? []) as Item[];
  } });
  const refresh = () => qc.invalidateQueries({ queryKey: ["organic", pid] });

  // group form
  const [g, setG] = useState({ name: "", url: "", niche: "", allows_links: true });
  const addGroup = useMutation({ mutationFn: async () => {
    const { error } = await supabase.from("organic_groups").insert({ project_id: pid!, name: g.name, url: g.url.trim(), niche: g.niche, allows_links: g.allows_links });
    if (error) throw error;
  }, onSuccess: () => { toast.success("Grupo salvo."); setG({ ...g, name: "", url: "" }); refresh(); }, onError: (e: Error) => toast.error(e.message.includes("duplicate") ? "Esse grupo já está na lista." : "Não deu para salvar o grupo.") });
  const delGroup = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("organic_groups").delete().eq("id", id); if (error) throw error; }, onSuccess: refresh });
  const setJoin = useMutation({
    mutationFn: async ({ id, join_status }: { id: string; join_status: JoinStatus }) => {
      const patch = { join_status } as unknown as { join_status: JoinStatus };
      const { error } = await supabase.from("organic_groups").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Status do grupo atualizado."); refresh(); },
    onError: () => toast.error("Não deu para atualizar o status. A migration do status precisa ser aplicada no banco."),
  });
  const gErr = validateGroup(g);

  // campaign
  const [q, setQ] = useState("");
  const [jf, setJf] = useState<"all" | "joined" | "requested">("all");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [c, setC] = useState({ title: search.titulo ?? "", body: "", link: search.link ?? "", rest: DEFAULT_REST_MIN });
  const all = useMemo(() => groups.data ?? [], [groups.data]);
  const found = useMemo(() => {
    const byQuery = searchGroups(all, q);
    if (jf === "joined") return byQuery.filter((x) => isJoined(x.join_status));
    if (jf === "requested") return byQuery.filter((x) => x.join_status === "requested");
    return byQuery;
  }, [all, q, jf]);
  const selectable = useMemo(() => found.filter((x) => isJoined(x.join_status)), [found]);
  const radar = useMemo(() => nicheRadar(all).slice(0, 8), [all]);
  const byId = useMemo(() => new Map(all.map((x) => [x.id, x])), [all]);
  const pick = (ids: string[]) => setSel(new Set(ids));
  const chosen = all.filter((x) => sel.has(x.id));
  const linkOk = !c.link.trim() || !!buildTrackedUrl(c.link, "facebook_group", c.title || null);
  const plan = planSchedule(chosen, new Date(), c.rest, !!c.link.trim());

  const launch = useMutation({ mutationFn: async () => {
    const text = [c.title.trim(), c.body.trim()].filter(Boolean).join("\n\n");
    const final = c.link.trim() ? buildTrackedUrl(c.link, "facebook_group", c.title || "ninja-organica") : null;
    const rows = plan.slots.map((s) => ({ project_id: pid!, channel: "facebook_group" as const, body: final ? `${text}\n\n${final}` : text, link_url: c.link.trim() || null, final_url: final, utm_campaign: c.title.trim().slice(0, 80) || null, scheduled_for: s.at.toISOString(), status: "scheduled" as const, organic_group_id: s.groupId }));
    const { error } = await supabase.from("distribution_posts").insert(rows); if (error) throw error;
  }, onSuccess: () => { toast.success(`Campanha criada: ${plan.slots.length} posts na fila.`); setSel(new Set()); refresh(); }, onError: () => toast.error("Não deu para criar a campanha.") });

  // turbo
  const items = queue.data ?? [];
  const next = items[0];
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const wait = next?.scheduled_for ? Math.max(0, Date.parse(next.scheduled_for) - now) : 0;
  const mark = useMutation({ mutationFn: async ({ id, status }: { id: string; status: "published" | "canceled" }) => { const { error } = await supabase.from("distribution_posts").update({ status }).eq("id", id); if (error) throw error; }, onSuccess: refresh });
  const openNext = async () => {
    if (!next) return; const grp = next.organic_group_id ? byId.get(next.organic_group_id) : undefined;
    try { await navigator.clipboard.writeText(next.body); toast.success("Texto copiado. Cole no grupo e publique."); } catch { toast.error("Copie o texto manualmente."); }
    if (grp) window.open(grp.url, "_blank", "noopener");
  };
  // fila rápida: avisa (som + notificação) quando o descanso do próximo termina
  const [alerta, setAlerta] = useState(false);
  const avisado = useRef<string | null>(null);
  useEffect(() => {
    if (!alerta || !next || wait > 0 || avisado.current === next.id) return;
    avisado.current = next.id;
    try { const ctx = new AudioContext(); const o = ctx.createOscillator(); o.frequency.value = 880; o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4); } catch { /* sem som */ }
    if ("Notification" in window && Notification.permission === "granted") new Notification("Ninja Orgânica", { body: "Pode publicar no próximo grupo." });
    toast.success("Pode publicar no próximo grupo.");
  }, [alerta, next, wait]);
  const ligarAlerta = async () => {
    if (!alerta && "Notification" in window && Notification.permission === "default") { try { await Notification.requestPermission(); } catch { /* ignorado */ } }
    setAlerta((v) => !v);
  };
  const publiqueiEAbrir = async () => {
    if (!next) return;
    await mark.mutateAsync({ id: next.id, status: "published" });
    const seguinte = items[1];
    if (seguinte && (!seguinte.scheduled_for || Date.parse(seguinte.scheduled_for) <= Date.now())) {
      const grp = seguinte.organic_group_id ? byId.get(seguinte.organic_group_id) : undefined;
      try { await navigator.clipboard.writeText(seguinte.body); } catch { /* manual */ }
      if (grp) window.open(grp.url, "_blank", "noopener");
      toast.success("Próximo grupo aberto e texto copiado.");
    } else toast.message("Registrado. Aviso quando o próximo liberar.");
  };

  // quick post (one group, manual publish)
  const rest = useOrganicRest();
  const resting = (!!rest.endsAt && rest.endsAt > now) || rest.pausedLeftMs != null;
  const [open, setOpen] = useState<Group | null>(null);
  const [media, setMedia] = useState<{ url: string; video: boolean } | null>(null);
  const quickText = () => { const f = c.link.trim() ? buildTrackedUrl(c.link, "facebook_group", c.title || "ninja-organica") : null; const t = [c.title.trim(), c.body.trim()].filter(Boolean).join("\n\n"); return { text: f && open?.allows_links ? `${t}\n\n${f}` : t, final: f }; };
  const quickOpen = async () => { if (!open) return; try { await navigator.clipboard.writeText(quickText().text); toast.success("Texto copiado. Anexe a foto/vídeo, cole e publique."); } catch { toast.error("Copie o texto manualmente."); } window.open(open.url, "_blank", "noopener"); };
  const quickDone = useMutation({ mutationFn: async () => {
    const { text, final } = quickText();
    const { error } = await supabase.from("distribution_posts").insert({ project_id: pid!, channel: "facebook_group" as const, body: text, link_url: c.link.trim() || null, final_url: final, utm_campaign: c.title.trim().slice(0, 80) || null, scheduled_for: new Date().toISOString(), status: "published" as const, organic_group_id: open!.id });
    if (error) throw error;
  }, onSuccess: () => { startRest(c.rest, open?.name ?? null); toast.success(`Registrado. Descanso de ${c.rest} min começou.`); setOpen(null); refresh(); }, onError: () => toast.error("Não deu para registrar a publicação.") });

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] space-y-5 p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="DISTRIBUIÇÃO // ORGÂNICA" title="Ninja Orgânica" description="Divulgue sem gastar nos grupos do Facebook. Você escolhe os grupos e escreve o post uma vez, e a plataforma monta a fila com descanso entre um post e outro. Na hora certa, um clique copia o texto e abre o grupo: é só colar e publicar. O Facebook não deixa nenhum aplicativo publicar em grupos sozinho, por isso o último clique é seu." />
        {!pid ? <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p> : (<>
        <section className="rounded-2xl border border-white/10 bg-black/30 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-white">Conta do Facebook</h2>
            <button disabled title="O Facebook não libera grupos para aplicativos" className="rounded-lg border border-white/15 px-4 py-2 text-sm text-slate-300 opacity-60">Conectar Facebook · aguardando conexão</button>
          </div>
          <p className="mt-2 text-xs text-slate-400">Desde 2024 o Facebook não entrega a lista de grupos nem deixa aplicativos publicarem neles. Por isso você usa a sua conta normalmente em outra aba, e aqui fica o passo a passo:</p>
          <ol className="mt-2 grid gap-1 text-sm text-slate-300 sm:grid-cols-2">
            <li>1. Pesquise o nicho e escolha um grupo (ou use o radar).</li>
            <li>2. Clique no nome do grupo e monte o post: foto/vídeo, título, texto e link.</li>
            <li>3. "Copiar e abrir grupo": cole, anexe a mídia e você mesmo publica.</li>
            <li>4. "Publiquei": começa o descanso. O aviso aparece em qualquer tela, com Pausar/Continuar.</li>
          </ol>
        </section>

        {open && <section className="rounded-2xl border border-red-500/40 bg-black/50 p-5">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Post para: {open.name}</h2><button onClick={() => setOpen(null)} className="text-sm text-slate-400">Fechar</button></div>
          <label className="mt-3 block text-xs text-slate-400">Foto ou vídeo (só pré-visualização; anexe no Facebook)<input type="file" accept="image/*,video/*" className={input} onChange={(e) => { const f = e.target.files?.[0]; if (media) URL.revokeObjectURL(media.url); setMedia(f ? { url: URL.createObjectURL(f), video: f.type.startsWith("video") } : null); }} /></label>
          {media && (media.video ? <video src={media.url} controls className="mt-2 max-h-48 rounded" /> : <img src={media.url} alt="Pré-visualização" className="mt-2 max-h-48 rounded" />)}
          <label className="mt-3 block text-xs text-slate-400">Título<input className={input} value={c.title} onChange={(e) => setC({ ...c, title: e.target.value })} /></label>
          <label className="mt-3 block text-xs text-slate-400">Texto<textarea rows={4} className={input} value={c.body} onChange={(e) => setC({ ...c, body: e.target.value })} /></label>
          <label className="mt-3 block text-xs text-slate-400">Link {open.allows_links ? "" : "(este grupo não aceita link; ele não vai no texto)"}<input className={input} value={c.link} onChange={(e) => setC({ ...c, link: e.target.value })} placeholder="https://" /></label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={quickOpen} disabled={resting || !c.body.trim() || !linkOk} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"><ExternalLink className="mr-1 inline h-4 w-4" />Copiar e abrir grupo</button>
            <button onClick={() => quickDone.mutate()} disabled={resting || !c.body.trim() || quickDone.isPending} className="rounded-lg border border-emerald-400/40 px-4 py-2 text-sm text-emerald-300 disabled:opacity-40"><CheckCircle2 className="mr-1 inline h-4 w-4" />Publiquei</button>
          </div>
          {resting && <p className="mt-2 text-xs text-orange-300">Em descanso. Espere o aviso ou continue quando liberar.</p>}
        </section>}

        <section className="rounded-2xl border border-red-500/30 bg-black/40 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white"><Rocket className="h-5 w-5 text-red-400" /> Modo Turbo</h2>
          {!next ? <p className="mt-2 text-sm text-slate-400">Nada na fila. Crie uma campanha abaixo.</p> : (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-slate-300">Próximo grupo: <b className="text-white">{byId.get(next.organic_group_id ?? "")?.name ?? "—"}</b> · {items.length} na fila</p>
              <p className="text-3xl font-black text-white">{wait > 0 ? `Descansando ${Math.floor(wait / 60000)}:${String(Math.floor((wait % 60000) / 1000)).padStart(2, "0")}` : "Pode publicar agora"}</p>
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 text-xs text-slate-300">{next.body}</pre>
              <div className="flex flex-wrap gap-2">
                <button onClick={openNext} disabled={wait > 0} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"><ExternalLink className="mr-1 inline h-4 w-4" />Copiar e abrir grupo</button>
                <button onClick={() => mark.mutate({ id: next.id, status: "published" })} className="rounded-lg border border-emerald-400/40 px-4 py-2 text-sm text-emerald-300"><CheckCircle2 className="mr-1 inline h-4 w-4" />Publiquei → próximo</button>
                <button onClick={() => void publiqueiEAbrir()} disabled={mark.isPending} className="rounded-lg border border-red-400/40 px-4 py-2 text-sm font-bold text-red-200 disabled:opacity-40"><Rocket className="mr-1 inline h-4 w-4" />Publiquei → abrir próximo</button>
                <button onClick={() => void ligarAlerta()} className="rounded-lg border border-white/15 px-4 py-2 text-sm text-slate-300">{alerta ? "Aviso ligado" : "Avisar quando liberar"}</button>
                <button onClick={() => mark.mutate({ id: next.id, status: "canceled" })} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-400">Pular grupo</button>
              </div>
            </div>)}
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-black/30 p-5">
            <h2 className="text-lg font-bold text-white">1. Nova campanha</h2>
            <label className="mt-3 block text-xs text-slate-400">Título<input className={input} value={c.title} onChange={(e) => setC({ ...c, title: e.target.value })} /></label>
            <label className="mt-3 block text-xs text-slate-400">Descrição do post<textarea rows={5} className={input} value={c.body} onChange={(e) => setC({ ...c, body: e.target.value })} /></label>
            <label className="mt-3 block text-xs text-slate-400">Link de venda (opcional)<input className={input} value={c.link} onChange={(e) => setC({ ...c, link: e.target.value })} placeholder="https://" /></label>
            {!linkOk && <p className="text-xs text-orange-300">Use um endereço começando com https://</p>}
            <label className="mt-3 block text-xs text-slate-400">Descanso entre posts (mínimo {MIN_REST_MIN} min)<input type="number" min={MIN_REST_MIN} className={input} value={c.rest} onChange={(e) => setC({ ...c, rest: Number(e.target.value) })} /></label>
            <p className="mt-2 text-xs text-slate-500">Fotos e vídeos: anexe direto no Facebook quando abrir o grupo. Até 40 posts por dia; o resto passa para o dia seguinte.</p>
            <p className="mt-3 text-sm text-slate-300">{chosen.length} grupos marcados · {plan.slots.length} posts{plan.skipped.length ? ` · ${plan.skipped.length} pulados (não aceitam link)` : ""}{plan.pendingJoin.length ? ` · ${plan.pendingJoin.length} aguardando aceite` : ""}{plan.slots.length ? ` · termina ${plan.slots[plan.slots.length - 1]?.at.toLocaleString("pt-BR")}` : ""}</p>
            <button disabled={!plan.slots.length || !c.body.trim() || !linkOk || launch.isPending} onClick={() => launch.mutate()} className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Lançar campanha</button>
          </section>

          <section className="rounded-2xl border border-white/10 bg-black/30 p-5">
            <h2 className="text-lg font-bold text-white">2. Escolha os grupos</h2>
            <p className="mt-2 text-xs text-slate-500">O Facebook não permite buscar grupos nem pedir entrada por aplicativo. Pesquise no Facebook, entre pelo seu perfil e registre aqui o que aconteceu: pedi entrada, aceito ou recusado. Só grupos onde você participa entram na campanha.</p>
            {radar.length > 0 && <p className="mt-2 text-xs text-slate-500">Radar dos seus nichos (grupos salvos por nicho; o Facebook não informa atividade dos grupos):</p>}
            {radar.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{radar.map((r) => <button key={r.niche} onClick={() => setQ(r.niche)} className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">{r.niche} · {r.count}</button>)}</div>}
            <input className={input} placeholder="Pesquisar nicho (ex.: receitas)" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              {([["all", "Todos"], ["joined", "Participando"], ["requested", "Pedi entrada"]] as const).map(([id, label]) => (
                <button key={id} onClick={() => setJf(id)} className={`rounded border px-2 py-1 ${jf === id ? "border-red-400/50 text-white" : "border-white/10 text-slate-400"}`}>{label}</button>
              ))}
            </div>
            <div className="mt-2 flex gap-2 text-xs">
              <button onClick={() => pick(selectable.map((x) => x.id))} className="rounded border border-white/10 px-2 py-1 text-slate-300">Marcar todos que participam ({selectable.length})</button>
              <button onClick={() => pick(selectable.slice(0, 5).map((x) => x.id))} className="rounded border border-white/10 px-2 py-1 text-slate-300">Só 5</button>
              <button onClick={() => pick([])} className="rounded border border-white/10 px-2 py-1 text-slate-400">Limpar</button>
            </div>
            <ul className="mt-3 max-h-72 space-y-1 overflow-auto">
              {found.map((x) => <li key={x.id} className="flex items-center gap-2 text-sm text-slate-200">
                <input type="checkbox" checked={sel.has(x.id)} disabled={!isJoined(x.join_status)} title={isJoined(x.join_status) ? "Incluir na campanha" : "Aguardando aceite do grupo"} onChange={(e) => { const s = new Set(sel); if (e.target.checked) s.add(x.id); else s.delete(x.id); setSel(s); }} />
                <span className="flex-1"><button onClick={() => setOpen(x)} className="text-left underline-offset-2 hover:underline">{x.name}</button> <span className="text-xs text-slate-500">· {x.niche}{x.allows_links ? "" : " · sem link"}</span></span>
                <select value={x.join_status} onChange={(e) => setJoin.mutate({ id: x.id, join_status: e.target.value as JoinStatus })} className="rounded border border-white/10 bg-black/30 px-1 py-1 text-xs text-slate-300" aria-label="Status no grupo">
                  {(Object.keys(JOIN_STATUS_LABEL) as JoinStatus[]).map((status) => <option key={status} value={status}>{JOIN_STATUS_LABEL[status]}</option>)}
                </select>
                <button aria-label="Remover grupo" onClick={() => delGroup.mutate(x.id)}><Trash2 className="h-4 w-4 text-slate-500" /></button>
              </li>)}
              {!found.length && <li className="text-sm text-slate-500">Nenhum grupo salvo{q ? " nesse nicho" : ""}{jf !== "all" ? " com esse status" : ""}. Adicione os grupos de que você participa abaixo.</li>}
            </ul>
            <div className="mt-4 border-t border-white/10 pt-3">
              <h3 className="text-sm font-bold text-white">Adicionar grupo</h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <input className={input} placeholder="Nome" value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} />
                <input className={input} placeholder="Nicho" value={g.niche} onChange={(e) => setG({ ...g, niche: e.target.value })} />
                <input className={input} placeholder="https://facebook.com/groups/..." value={g.url} onChange={(e) => setG({ ...g, url: e.target.value })} />
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={g.allows_links} onChange={(e) => setG({ ...g, allows_links: e.target.checked })} /> O grupo aceita links</label>
              {g.url && gErr.url && <p className="text-xs text-orange-300">{gErr.url}</p>}
              <button disabled={Object.keys(gErr).length > 0 || addGroup.isPending} onClick={() => addGroup.mutate()} className="mt-2 rounded-lg border border-red-400/40 px-3 py-1.5 text-sm text-red-200 disabled:opacity-40"><Plus className="mr-1 inline h-4 w-4" />Salvar grupo</button>
            </div>
          </section>
        </div></>)}
      </main>
    </AppShell>
  );
}
