import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, FileText, Globe, ImageIcon, Plus, Sparkles, Trash2, Upload, Wand2 } from "lucide-react";
import { checkBuildQuality, planBuild, suggestProductIdeas, writeBuildPart } from "@/lib/product-factory.functions";
import { factoryErrorMessage, useBuilds, useCandidates, useDeleteBuild, useExportVersion, useSaveBuild, useVersions, versionDownloadUrl, type BuildRow, type CandidateRow } from "@/lib/product-factory-data";
import { EMPTY_DOC, MANUAL_CHECKS, MIN_CHAPTER_WORDS, THEMES, chapterWords, docWords, illustrationPrompt, normalizeDoc, type DocChapter, type DocIllustration, type ProductDoc } from "@/services/product-doc";
import { interactiveStats, renderInteractiveHtml } from "@/services/product-interactive";
import { Field, Ok, Panel, btn, btnPrimary, input } from "./factory-ui";
import { FactoryLaunch } from "./FactoryLaunch";

const TYPES: [string, string][] = [["ebook", "E-book"], ["guia", "Guia prático"], ["apostila", "Apostila"], ["manual", "Manual"], ["livro", "Livro digital"], ["minicurso", "Material de minicurso"], ["curso", "Material de curso"], ["checklist", "Checklist"], ["planilha", "Planilha (guia de uso)"], ["template", "Template"], ["caderno_exercicios", "Caderno de exercícios"], ["kit", "Kit digital"], ["material_apoio", "Material de apoio"]];
const STATUS: Record<string, string> = { em_preparacao: "Em preparação", pronto_revisao: "Pronto para revisão", aprovado_venda: "Aprovado para venda", publicado: "Publicado", arquivado: "Arquivado" };

export type BuildSeed = { candidate?: CandidateRow; idea?: { title: string; product_type: string; audience: string; problem: string } } | null;

export function FactoryBuilds({ projectId, seed, clearSeed }: { projectId: string; seed: BuildSeed; clearSeed: () => void }) {
  const builds = useBuilds(projectId);
  const [selected, setSelected] = useState<string | null>(null);
  const current = builds.data?.find((b) => b.id === selected) ?? null;
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <div className="space-y-4">
        <NewBuild projectId={projectId} seed={seed} clearSeed={clearSeed} onCreated={setSelected} />
        <Panel title="Seus produtos">
          {builds.isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : builds.isError ? <p className="text-sm text-orange-300">Não foi possível ler (não verificado).</p> : !builds.data?.length ? <p className="text-sm text-slate-500">Nenhum produto criado ainda.</p> : (
            <ul className="space-y-1">
              {builds.data.map((b) => (
                <li key={b.id}><button className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${selected === b.id ? "border-red-400/50 bg-red-500/5" : "border-white/5 hover:border-white/20"}`} onClick={() => setSelected(b.id)}>
                  <span className="block truncate text-white">{b.title}</span>
                  <span className="text-xs text-slate-500">{STATUS[b.status] ?? b.status} · {docWords(normalizeDoc(b.doc))} palavras</span>
                </button></li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      {current ? <BuildEditor key={current.id + current.updated_at} projectId={projectId} b={current} onDeleted={() => setSelected(null)} /> : <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Crie ou escolha um produto. A Fábrica guia o caminho: público → problema → estrutura → capítulos → revisão → PDF → oferta.</p>}
    </div>
  );
}

function NewBuild({ projectId, seed, clearSeed, onCreated }: { projectId: string; seed: BuildSeed; clearSeed: () => void; onCreated: (id: string) => void }) {
  const save = useSaveBuild(projectId);
  const candidates = useCandidates(projectId);
  const ideasFn = useServerFn(suggestProductIdeas);
  const [f, setF] = useState({ title: "", product_type: "ebook", audience: "", goal: "", problem: "", depth: "completo" as BuildRow["depth"], language: "pt-BR", candidate_id: "" });
  const [theme, setTheme] = useState("");
  const [ideas, setIdeas] = useState<{ title: string; product_type: string; audience: string; problem: string; why: string; differentiation: string }[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!seed) return;
    if (seed.candidate) setF((x) => ({ ...x, title: "", audience: seed.candidate!.audience ?? "", candidate_id: seed.candidate!.id }));
    if (seed.idea) setF((x) => ({ ...x, title: seed.idea!.title.slice(0, 160), product_type: TYPES.some(([k]) => k === seed.idea!.product_type) ? seed.idea!.product_type : "ebook", audience: seed.idea!.audience.slice(0, 500), problem: seed.idea!.problem.slice(0, 800) }));
  }, [seed]);
  async function suggest() {
    setBusy(true);
    try {
      const r = await ideasFn({ data: { projectId, candidateId: f.candidate_id || null, theme } });
      if (r.status !== "ok") { toast.error(r.message); return; }
      setIdeas(r.ideas);
    } catch { toast.error("A IA não respondeu."); } finally { setBusy(false); }
  }
  function create() {
    const doc: ProductDoc = { ...EMPTY_DOC, audience: f.audience, problem: f.problem };
    save.mutate({ title: f.title.trim(), product_type: f.product_type, audience: f.audience || null, goal: f.goal || null, depth: f.depth, language: f.language, candidate_id: f.candidate_id || null, rights_basis: "own_content", doc, theme: { id: "carbono" } }, {
      onSuccess: (id) => { toast.success("Produto criado."); setF({ ...f, title: "", goal: "", problem: "" }); clearSeed(); onCreated(id); },
      onError: (e) => toast.error(factoryErrorMessage(e)),
    });
  }
  return (
    <Panel title="Novo produto original">
      {seed?.candidate ? <p className="mb-2 rounded-lg border border-white/10 p-2 text-xs text-slate-400">Referência de mercado: <span className="text-slate-200">{seed.candidate.title}</span>. O conteúdo será novo.</p> : null}
      <div className="space-y-2">
        <Field label="Título"><input className={input} value={f.title} maxLength={160} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Tipo"><select className={input} value={f.product_type} onChange={(e) => setF({ ...f, product_type: e.target.value })}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="Público"><input className={input} value={f.audience} maxLength={500} onChange={(e) => setF({ ...f, audience: e.target.value })} /></Field>
        <Field label="Problema central"><input className={input} value={f.problem} maxLength={800} onChange={(e) => setF({ ...f, problem: e.target.value })} /></Field>
        <Field label="Objetivo"><input className={input} value={f.goal} maxLength={500} onChange={(e) => setF({ ...f, goal: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Profundidade"><select className={input} value={f.depth} onChange={(e) => setF({ ...f, depth: e.target.value as BuildRow["depth"] })}><option value="essencial">Essencial</option><option value="completo">Completo</option><option value="aprofundado">Aprofundado</option></select></Field>
          <Field label="Idioma"><input className={input} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })} /></Field>
        </div>
        <Field label="Oportunidade de referência (opcional)"><select className={input} value={f.candidate_id} onChange={(e) => setF({ ...f, candidate_id: e.target.value })}><option value="">Nenhuma</option>{(candidates.data ?? []).filter((c) => c.status !== "arquivado").map((c) => <option key={c.id} value={c.id}>{c.title.slice(0, 60)}</option>)}</select></Field>
      </div>
      <button className={`${btnPrimary} mt-3 w-full justify-center`} disabled={save.isPending || f.title.trim().length < 2} onClick={create}><Plus className="h-4 w-4" /> Criar</button>
      <div className="mt-4 border-t border-white/5 pt-3">
        <Field label="Sem ideia? Tema para a IA sugerir"><input className={input} value={theme} maxLength={200} onChange={(e) => setTheme(e.target.value)} /></Field>
        <button className={`${btn} mt-2`} disabled={busy || (!theme.trim() && !f.candidate_id)} onClick={suggest}><Sparkles className="h-4 w-4" /> {busy ? "Pensando…" : "Sugerir ideias"}</button>
        {ideas.length ? <ul className="mt-2 space-y-2">{ideas.map((i) => (
          <li key={i.title} className="rounded-lg border border-white/10 p-2 text-xs text-slate-400">
            <p className="text-sm text-white">{i.title} <span className="text-[10px] text-amber-300">HIPÓTESE</span></p>
            <p>{i.why}</p><p className="text-slate-500">Diferencial: {i.differentiation}</p>
            <button className="mt-1 text-red-300 underline" onClick={() => setF({ ...f, title: i.title.slice(0, 160), product_type: TYPES.some(([k]) => k === i.product_type) ? i.product_type : "ebook", audience: i.audience.slice(0, 500), problem: i.problem.slice(0, 800) })}>Usar esta ideia</button>
          </li>
        ))}</ul> : null}
      </div>
    </Panel>
  );
}

function BuildEditor({ projectId, b, onDeleted }: { projectId: string; b: BuildRow; onDeleted: () => void }) {
  const qc = useQueryClient();
  const save = useSaveBuild(projectId);
  const del = useDeleteBuild(projectId);
  const planFn = useServerFn(planBuild);
  const writeFn = useServerFn(writeBuildPart);
  const qualityFn = useServerFn(checkBuildQuality);
  const [doc, setDoc] = useState<ProductDoc>(() => normalizeDoc(b.doc));
  const [meta, setMeta] = useState({ title: b.title, depth: b.depth, own: b.own_content_confirmed, theme: String(b.theme?.id ?? "carbono") });
  const [manual, setManual] = useState<Record<string, boolean>>(b.manual_checks ?? {});
  const [busy, setBusy] = useState<string | null>(null);
  const [writeAll, setWriteAll] = useState<{ done: number; total: number } | null>(null);
  const published = b.status === "publicado";
  const dirty = useMemo(() => JSON.stringify(doc) !== JSON.stringify(normalizeDoc(b.doc)) || meta.title !== b.title || meta.depth !== b.depth || meta.own !== b.own_content_confirmed || meta.theme !== String(b.theme?.id ?? "carbono") || JSON.stringify(manual) !== JSON.stringify(b.manual_checks ?? {}), [doc, meta, manual, b]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["product-factory", projectId] });

  function persist(after?: () => void) {
    save.mutate({ id: b.id, title: meta.title.trim(), depth: meta.depth, own_content_confirmed: meta.own, theme: { id: meta.theme }, doc, manual_checks: manual }, { onSuccess: () => { toast.success("Salvo. A revisão precisa rodar de novo."); after?.(); }, onError: (e) => toast.error(factoryErrorMessage(e)) });
  }
  async function ai(label: string, fn: () => Promise<{ status: string; message?: string }>) {
    if (dirty) { toast.error("Salve as alterações antes de usar a IA."); return; }
    setBusy(label);
    try { const r = await fn(); if (r.status !== "ok") toast.error(r.message ?? "Falhou."); else { toast.success("Pronto."); refresh(); } } catch { toast.error("A IA não respondeu. Tente de novo."); } finally { setBusy(null); }
  }
  async function writeEverything() {
    if (dirty) { toast.error("Salve as alterações antes de usar a IA."); return; }
    const parts: ("intro" | "conclusion" | number)[] = ["intro", ...doc.chapters.map((_, i) => i), "conclusion"];
    setWriteAll({ done: 0, total: parts.length });
    for (let k = 0; k < parts.length; k++) {
      try {
        const r = await writeFn({ data: { buildId: b.id, part: parts[k]! } });
        if (r.status !== "ok") { toast.error(`${typeof parts[k] === "number" ? `Capítulo ${(parts[k] as number) + 1}` : parts[k]}: ${r.message}`); break; }
      } catch { toast.error("A IA parou de responder; o que já foi escrito ficou salvo."); break; }
      setWriteAll({ done: k + 1, total: parts.length });
    }
    setWriteAll(null);
    refresh();
  }

  const minW = MIN_CHAPTER_WORDS[meta.depth];
  const setCh = (i: number, patch: Partial<ProductDoc["chapters"][number]>) => setDoc({ ...doc, chapters: doc.chapters.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <div className="space-y-4">
      <Panel title={`Produto — ${STATUS[b.status] ?? b.status}`} right={<div className="flex gap-2">
        <button className={btnPrimary} disabled={!dirty || save.isPending || published} onClick={() => persist()}>{save.isPending ? "Salvando…" : dirty ? "Salvar alterações" : "Salvo"}</button>
        {!published ? <button className={btn} onClick={() => { if (confirm("Excluir este produto e suas versões?")) del.mutate(b.id, { onSuccess: onDeleted, onError: (e) => toast.error(factoryErrorMessage(e)) }); }}><Trash2 className="h-4 w-4" /></button> : null}
      </div>}>
        {published ? <p className="mb-3 text-xs text-orange-200">Produto publicado: o conteúdo fica travado. Para mudar, crie um novo produto a partir deste.</p> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título"><input className={input} value={meta.title} maxLength={160} onChange={(e) => setMeta({ ...meta, title: e.target.value })} /></Field>
          <Field label="Subtítulo"><input className={input} value={doc.subtitle} maxLength={200} onChange={(e) => setDoc({ ...doc, subtitle: e.target.value })} /></Field>
          <Field label="Público"><input className={input} value={doc.audience} maxLength={500} onChange={(e) => setDoc({ ...doc, audience: e.target.value })} /></Field>
          <Field label="Autor / marca"><input className={input} value={doc.author} maxLength={120} onChange={(e) => setDoc({ ...doc, author: e.target.value })} /></Field>
          <Field label="Problema central"><textarea className={`${input} min-h-16`} value={doc.problem} maxLength={800} onChange={(e) => setDoc({ ...doc, problem: e.target.value })} /></Field>
          <Field label="Transformação"><textarea className={`${input} min-h-16`} value={doc.transformation} maxLength={800} onChange={(e) => setDoc({ ...doc, transformation: e.target.value })} /></Field>
          <Field label="Profundidade" hint={`Mínimo de ${minW} palavras por capítulo.`}><select className={input} value={meta.depth} onChange={(e) => setMeta({ ...meta, depth: e.target.value as BuildRow["depth"] })}><option value="essencial">Essencial</option><option value="completo">Completo</option><option value="aprofundado">Aprofundado</option></select></Field>
          <Field label="Aparência do PDF"><select className={input} value={meta.theme} onChange={(e) => setMeta({ ...meta, theme: e.target.value })}>{THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
        </div>
        <label className="mt-3 flex items-start gap-2 text-sm text-slate-300"><input type="checkbox" className="mt-1" checked={meta.own} onChange={(e) => setMeta({ ...meta, own: e.target.checked })} /> Confirmo que este conteúdo é original e meu (escrito por mim ou pela IA a partir do meu planejamento), sem cópia de material de terceiros.</label>
      </Panel>

      <Panel title={`Conteúdo — ${docWords(doc)} palavras`} right={<div className="flex flex-wrap gap-2">
        <button className={btn} disabled={Boolean(busy) || Boolean(writeAll) || published} onClick={() => ai("plan", () => planFn({ data: { buildId: b.id, overwrite: doc.chapters.length > 0 && confirm("Substituir o sumário atual?") } }))}><Wand2 className="h-4 w-4" /> {busy === "plan" ? "Planejando…" : doc.chapters.length ? "Refazer sumário" : "Planejar sumário com IA"}</button>
        {doc.chapters.length ? <button className={btn} disabled={Boolean(busy) || Boolean(writeAll) || published} onClick={writeEverything}><Sparkles className="h-4 w-4" /> {writeAll ? `Escrevendo ${writeAll.done}/${writeAll.total}…` : "Escrever tudo com IA"}</button> : null}
      </div>}>
        <p className="mb-3 text-xs text-slate-500">A IA escreve texto original a partir do seu planejamento e só pode citar as referências que você cadastrar abaixo. Citações a fontes que não existem são removidas. Revise tudo: a responsabilidade pelo conteúdo é sua.</p>
        <TextPart label="Introdução" value={doc.intro} onChange={(v) => setDoc({ ...doc, intro: v })} onAi={() => ai("intro", () => writeFn({ data: { buildId: b.id, part: "intro" } }))} busy={busy === "intro"} disabled={published} />
        {doc.chapters.map((c, i) => {
          const w = chapterWords(c);
          return (
            <details key={c.id} className="mt-3 rounded-lg border border-white/10 p-3">
              <summary className="cursor-pointer text-sm text-white">{i + 1}. {c.title || "Sem título"} <span className={`ml-2 text-xs ${w >= minW ? "text-emerald-300" : "text-orange-300"}`}>{w}/{minW} palavras</span></summary>
              <div className="mt-3 space-y-2">
                <Field label="Título do capítulo"><input className={input} value={c.title} maxLength={160} onChange={(e) => setCh(i, { title: e.target.value })} /></Field>
                <Field label="Objetivo"><input className={input} value={c.objective} maxLength={500} onChange={(e) => setCh(i, { objective: e.target.value })} /></Field>
                {c.sections.map((s, k) => (
                  <div key={k} className="rounded border border-white/5 p-2">
                    <input className={input} value={s.heading} maxLength={160} onChange={(e) => setCh(i, { sections: c.sections.map((x, j) => (j === k ? { ...x, heading: e.target.value } : x)) })} />
                    <textarea className={`${input} min-h-32 font-mono text-xs`} value={s.body} onChange={(e) => setCh(i, { sections: c.sections.map((x, j) => (j === k ? { ...x, body: e.target.value } : x)) })} />
                    <button className="text-xs text-slate-500 hover:text-orange-300" onClick={() => setCh(i, { sections: c.sections.filter((_, j) => j !== k) })}>remover seção</button>
                  </div>
                ))}
                <ChapterIllustration projectId={projectId} chapter={c} bookTitle={meta.title} disabled={published} onChange={(ill) => setCh(i, { illustration: ill })} />
                <Field label="Exercícios (um por linha)"><textarea className={`${input} min-h-16`} value={c.exercises.join("\n")} onChange={(e) => setCh(i, { exercises: e.target.value.split("\n").filter((x) => x.trim()) })} /></Field>
                <div className="flex flex-wrap gap-2">
                  <button className={btn} onClick={() => setCh(i, { sections: [...c.sections, { heading: "Nova seção", body: "" }] })}>+ Seção</button>
                  <button className={btn} disabled={Boolean(busy) || published} onClick={() => ai(`ch${i}`, () => writeFn({ data: { buildId: b.id, part: i } }))}><Sparkles className="h-4 w-4" /> {busy === `ch${i}` ? "Escrevendo…" : "Escrever capítulo com IA"}</button>
                  <button className={btn} disabled={i === 0} onClick={() => { const ch = [...doc.chapters]; [ch[i - 1], ch[i]] = [ch[i]!, ch[i - 1]!]; setDoc({ ...doc, chapters: ch }); }}>↑</button>
                  <button className={btn} onClick={() => confirm("Remover capítulo?") && setDoc({ ...doc, chapters: doc.chapters.filter((_, j) => j !== i) })}>Remover</button>
                </div>
              </div>
            </details>
          );
        })}
        <button className={`${btn} mt-3`} disabled={published} onClick={() => setDoc({ ...doc, chapters: [...doc.chapters, { id: `cap-${Date.now()}`, title: "", objective: "", sections: [{ heading: "", body: "" }], exercises: [] }] })}>+ Capítulo</button>
        <div className="mt-3"><TextPart label="Conclusão" value={doc.conclusion} onChange={(v) => setDoc({ ...doc, conclusion: v })} onAi={() => ai("conclusion", () => writeFn({ data: { buildId: b.id, part: "conclusion" } }))} busy={busy === "conclusion"} disabled={published} /></div>
        <p className="mt-3 text-[11px] text-slate-500">Marcação: linha em branco = novo parágrafo · “- ” lista · “&gt; ” quadro de atenção · “|a|b|” tabela · “[1]” cita a referência 1.</p>
      </Panel>

      <References doc={doc} setDoc={setDoc} disabled={published} />

      <Preview b={b} doc={doc} theme={meta.theme} title={meta.title} dirty={dirty} projectId={projectId} />

      <Panel title="Revisão de qualidade" right={<button className={btnPrimary} disabled={Boolean(busy) || published} onClick={() => ai("quality", () => qualityFn({ data: { buildId: b.id } }))}>{busy === "quality" ? "Revisando…" : "Rodar revisão"}</button>}>
        <p className="mb-2 text-xs text-slate-500">Confirmações manuais (o app não tem corretor ortográfico nem verificador de plágio conectados):</p>
        <ul className="mb-3 space-y-1">{MANUAL_CHECKS.map((m) => <li key={m.key}><label className="flex items-start gap-2 text-sm text-slate-300"><input type="checkbox" className="mt-1" checked={manual[m.key] === true} onChange={(e) => setManual({ ...manual, [m.key]: e.target.checked })} /> <span>{m.label} <span className="block text-[11px] text-slate-500">{m.help}</span></span></label></li>)}</ul>
        {b.quality ? (
          <>
            <p className={`mb-2 text-sm font-semibold ${b.quality.ok ? "text-emerald-300" : "text-orange-300"}`}>{b.quality.ok ? "Passou em todas as verificações." : "Há pendências."} <span className="text-xs font-normal text-slate-500">{b.quality_checked_at ? new Date(b.quality_checked_at).toLocaleString("pt-BR") : ""}</span></p>
            <ul className="space-y-1">{b.quality.checks.map((c) => <Ok key={c.key} ok={c.ok}>{c.label}{c.ok ? "" : ` — ${c.detail}`}</Ok>)}</ul>
          </>
        ) : <p className="text-sm text-slate-500">{dirty ? "Salve e rode a revisão." : "Ainda não revisado (ou o conteúdo mudou depois da última revisão)."}</p>}
      </Panel>

      <FactoryLaunch projectId={projectId} b={b} doc={doc} />
    </div>
  );
}

function TextPart({ label, value, onChange, onAi, busy, disabled }: { label: string; value: string; onChange: (v: string) => void; onAi: () => void; busy: boolean; disabled: boolean }) {
  return (
    <div>
      <div className="flex items-center justify-between"><span className="text-xs text-slate-400">{label}</span><button className="text-xs text-red-300 underline disabled:opacity-50" disabled={busy || disabled} onClick={onAi}>{busy ? "Escrevendo…" : "Escrever com IA"}</button></div>
      <textarea className={`${input} min-h-24 font-mono text-xs`} value={value} maxLength={8000} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function References({ doc, setDoc, disabled }: { doc: ProductDoc; setDoc: (d: ProductDoc) => void; disabled: boolean }) {
  const today = new Date().toISOString().slice(0, 10);
  const nextId = doc.references.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  const set = (i: number, patch: Partial<ProductDoc["references"][number]>) => setDoc({ ...doc, references: doc.references.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  return (
    <Panel title={`Fontes e referências — ${doc.references.length}`}>
      <p className="mb-2 text-xs text-slate-500">Cadastre só fontes que você abriu. Cada número no texto precisa de uma fonte aqui. Ter uma fonte não autoriza copiar o texto dela.</p>
      {doc.references.map((r, i) => (
        <div key={r.id} className="mb-2 grid gap-2 rounded border border-white/5 p-2 sm:grid-cols-[40px_1fr_1fr_130px]">
          <span className="pt-2 text-sm text-slate-400">[{r.id}]</span>
          <input className={input} placeholder="Nome da fonte" value={r.name} maxLength={200} onChange={(e) => set(i, { name: e.target.value })} />
          <input className={input} placeholder="https://" value={r.url} onChange={(e) => set(i, { url: e.target.value })} />
          <input type="date" className={input} value={r.accessedAt} onChange={(e) => set(i, { accessedAt: e.target.value })} />
          <span />
          <input className={`${input} sm:col-span-2`} placeholder="O que foi usado desta fonte" value={r.usedFor} maxLength={500} onChange={(e) => set(i, { usedFor: e.target.value })} />
          <button className="text-xs text-slate-500 hover:text-orange-300" onClick={() => setDoc({ ...doc, references: doc.references.filter((_, j) => j !== i) })}>remover</button>
        </div>
      ))}
      <button className={btn} disabled={disabled} onClick={() => setDoc({ ...doc, references: [...doc.references, { id: nextId, name: "", url: "", accessedAt: today, usedFor: "" }] })}>+ Referência</button>
    </Panel>
  );
}

function Preview({ b, doc, theme, title, dirty, projectId }: { b: BuildRow; doc: ProductDoc; theme: string; title: string; dirty: boolean; projectId: string }) {
  const versions = useVersions(b.id);
  const exp = useExportVersion(projectId);
  const [pdf, setPdf] = useState<{ url: string; bytes: Uint8Array; pages: number; brokenWords: number; empty: number[]; ills: number; missing: number } | null>(null);
  const [htmlBusy, setHtmlBusy] = useState(false);
  const stats = interactiveStats(doc, b.product_type);
  async function downloadInteractive() {
    setHtmlBusy(true);
    try {
      const { loadIllustrations } = await import("@/lib/product-illustrations");
      const ills = await loadIllustrations(doc);
      const html = renderInteractiveHtml({ title, productType: b.product_type, doc, themeId: theme, buildId: b.id, images: ills.dataUrls });
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = fileName.replace(/\.pdf$/, "-interativo.html"); a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success("Versão interativa baixada.");
    } catch (e) { console.error(e); toast.error("Não foi possível montar a versão interativa."); } finally { setHtmlBusy(false); }
  }
  const [busy, setBusy] = useState(false);
  const urlRef = useRef<string | null>(null);
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);
  async function render() {
    setBusy(true);
    try {
      const { renderProductPdf, loadPdfFonts, themeIsSerif } = await import("@/lib/product-pdf");
      const { loadIllustrations } = await import("@/lib/product-illustrations");
      const [fontBytes, ills] = await Promise.all([loadPdfFonts(themeIsSerif(theme)), loadIllustrations(doc)]);
      const r = await renderProductPdf({ title, productType: b.product_type, doc, themeId: theme, fontBytes, images: ills.bytes });
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(new Blob([r.bytes as BlobPart], { type: "application/pdf" }));
      urlRef.current = url;
      setPdf({ url, bytes: r.bytes, pages: r.stats.pages, brokenWords: r.stats.brokenWords, empty: r.stats.emptyPages, ills: r.stats.illustrations ?? 0, missing: r.stats.missingIllustrations ?? 0 });
    } catch (e) { console.error(e); toast.error("Não foi possível gerar o PDF."); } finally { setBusy(false); }
  }
  const fileName = `${title.normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "produto"}.pdf`;
  return (
    <Panel title="Prévia e exportação do PDF" right={<button className={btn} disabled={busy} onClick={render}><FileText className="h-4 w-4" /> {busy ? "Gerando…" : pdf ? "Atualizar prévia" : "Gerar prévia"}</button>}>
      {pdf ? (
        <>
          <p className="mb-2 text-xs text-slate-400">{pdf.pages} páginas · {(pdf.bytes.byteLength / 1024).toFixed(0)} KB{pdf.empty.length ? ` · páginas vazias: ${pdf.empty.join(", ")}` : ""}{pdf.brokenWords ? ` · ${pdf.brokenWords} palavra(s) quebradas` : ""}{pdf.ills ? ` · ${pdf.ills} ilustração(ões)` : ""}{pdf.missing ? ` · ${pdf.missing} ilustração(ões) não carregaram` : ""}. O arquivo exportado é exatamente este.</p>
          <iframe title="Prévia do PDF" src={pdf.url} className="h-[640px] w-full rounded-lg border border-white/10 bg-white" />
          <div className="mt-3 flex flex-wrap gap-2">
            <a className={btn} href={pdf.url} download={fileName}><Download className="h-4 w-4" /> Baixar este PDF</a>
            <button className={btnPrimary} disabled={exp.isPending || dirty} title={dirty ? "Salve antes de registrar a versão" : undefined} onClick={() => exp.mutate({ buildId: b.id, doc, bytes: pdf.bytes, pages: pdf.pages, note: null, fileName }, { onSuccess: () => toast.success("Versão salva."), onError: (e) => toast.error(factoryErrorMessage(e)) })}>{exp.isPending ? "Salvando…" : "Salvar como versão"}</button>
          </div>
        </>
      ) : <p className="text-sm text-slate-500">Gere a prévia para ver o PDF final (capa, sumário, páginas numeradas).</p>}
      <div className="mt-4 rounded-lg border border-white/10 p-3">
        <p className="text-sm text-white">Versão interativa</p>
        <p className="mt-1 text-xs text-slate-400">Um único arquivo que abre em qualquer navegador, inclusive no celular: sumário clicável, {stats.illustrations} ilustração(ões), {stats.exercises} exercício(s) para responder{stats.checks ? ` e ${stats.checks} item(ns) para marcar` : ""}. As respostas do comprador ficam só no aparelho dele; nada é enviado.</p>
        <button className={`${btn} mt-2`} disabled={htmlBusy || dirty} title={dirty ? "Salve antes de baixar" : undefined} onClick={downloadInteractive}><Globe className="h-4 w-4" /> {htmlBusy ? "Montando…" : "Baixar versão interativa"}</button>
      </div>
      <div className="mt-4">
        <p className="mb-1 text-xs text-slate-400">Versões salvas</p>
        {versions.isLoading ? <p className="text-xs text-slate-500">Carregando…</p> : !versions.data?.length ? <p className="text-xs text-slate-500">Nenhuma versão ainda.</p> : (
          <ul className="space-y-1 text-xs">{versions.data.map((v) => (
            <li key={v.id} className="flex items-center justify-between rounded border border-white/5 px-2 py-1 text-slate-300">
              <span>v{v.version} · {new Date(v.created_at).toLocaleString("pt-BR")} · {v.page_count ?? "?"} pág.</span>
              {v.file_path ? <button className="text-red-300 underline" onClick={async () => { try { window.open(await versionDownloadUrl(v.file_path!, `v${v.version}-${fileName}`), "_blank", "noopener"); } catch { toast.error("Não foi possível baixar."); } }}>baixar</button> : null}
            </li>
          ))}</ul>
        )}
      </div>
    </Panel>
  );
}

function ChapterIllustration({ projectId, chapter, bookTitle, disabled, onChange }: { projectId: string; chapter: DocChapter; bookTitle: string; disabled: boolean; onChange: (ill: DocIllustration | undefined) => void }) {
  const ill = chapter.illustration;
  const [thumb, setThumb] = useState<string | null>(null);
  const [frame, setFrame] = useState<string | null>(null);
  const [busy, setBusy] = useState<"ia" | "up" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let live = true;
    setThumb(null);
    if (ill?.path) void import("@/lib/product-illustrations").then((m) => m.illustrationUrl(ill.path)).then((u) => { if (live) setThumb(u); });
    return () => { live = false; };
  }, [ill?.path]);
  const alt = ill?.alt ?? (chapter.title ? `Ilustração: ${chapter.title}` : "Ilustração do capítulo");
  async function gen() {
    setBusy("ia"); setFrame(null);
    try {
      const m = await import("@/lib/product-illustrations");
      onChange(await m.generateIllustration(projectId, illustrationPrompt(chapter, bookTitle), alt.slice(0, 200), setFrame));
      toast.success("Ilustração criada. Salve as alterações.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível gerar."); } finally { setBusy(null); setFrame(null); }
  }
  async function up(f: File) {
    setBusy("up");
    try { const m = await import("@/lib/product-illustrations"); onChange(await m.uploadIllustration(projectId, f, alt.slice(0, 200))); toast.success("Imagem anexada. Salve as alterações."); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível enviar."); } finally { setBusy(null); }
  }
  const shown = frame ?? thumb;
  return (
    <div className="rounded border border-white/5 p-2">
      <p className="mb-2 flex items-center gap-1 text-xs text-slate-400"><ImageIcon className="h-3.5 w-3.5" /> Ilustração do capítulo {ill ? <span className="text-slate-500">· {ill.source === "ia" ? "gerada por IA grátis" : "enviada por você"}</span> : null}</p>
      {shown ? <img src={shown} alt={alt} className={`mb-2 max-h-48 rounded ${frame ? "opacity-70" : ""}`} /> : null}
      {ill ? <Field label="Legenda / descrição"><input className={input} value={ill.alt} maxLength={200} disabled={disabled} onChange={(e) => onChange({ ...ill, alt: e.target.value })} /></Field> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={btn} disabled={disabled || Boolean(busy)} onClick={gen}><Sparkles className="h-4 w-4" /> {busy === "ia" ? "Gerando…" : ill ? "Gerar outra" : "Gerar com IA grátis"}</button>
        <button className={btn} disabled={disabled || Boolean(busy)} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> {busy === "up" ? "Enviando…" : "Enviar imagem"}</button>
        {ill ? <button className={btn} disabled={disabled} onClick={() => onChange(undefined)}>Remover</button> : null}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void up(f); }} />
      </div>
      <p className="mt-1 text-[11px] text-slate-500">A IA desenha a partir do título e objetivo do capítulo, sem texto, pessoas reais ou marcas. Revise antes de vender.</p>
    </div>
  );
}
