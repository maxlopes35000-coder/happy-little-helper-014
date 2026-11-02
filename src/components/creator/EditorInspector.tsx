import { Copy, Scissors, Trash2 } from "lucide-react";
import { clipDuration, TEXT_PRESETS, trimClip, updateAudio, updateClip, updateText, type EditorAsset, type Timeline } from "@/services/video-timeline";

type Props = {
  timeline: Timeline;
  assets: Map<string, EditorAsset>;
  selectedId: string | null;
  onChange: (t: Timeline) => void;
  onSplit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

const LOOKS = [
  { id: "natural", label: "Natural", f: { brightness: 100, contrast: 100, saturation: 100 } },
  { id: "vibrante", label: "Vibrante", f: { brightness: 105, contrast: 110, saturation: 135 } },
  { id: "cinema", label: "Cinema", f: { brightness: 95, contrast: 120, saturation: 85 } },
  { id: "claro", label: "Claro", f: { brightness: 118, contrast: 95, saturation: 105 } },
  { id: "pb", label: "P&B", f: { brightness: 100, contrast: 115, saturation: 0 } },
];
const COLORS = ["#FFFFFF", "#FFE14D", "#FF3355", "#3DDC97", "#4DB8FF", "#000000"];

export function EditorInspector({ timeline, assets, selectedId, onChange, onSplit, onDuplicate, onDelete }: Props) {
  const clip = timeline.clips.find((c) => c.id === selectedId);
  const text = timeline.texts.find((t) => t.id === selectedId);
  const audio = timeline.audio.find((a) => a.id === selectedId);

  if (!clip && !text && !audio) {
    return (
      <div className="space-y-3 text-xs text-slate-400">
        <p className="text-sm font-semibold text-white">Nada selecionado</p>
        <p>Clique num corte, texto ou áudio na linha do tempo para ajustar.</p>
        <ul className="space-y-1.5 text-[11px] text-slate-500">
          <li><Kbd>Espaço</Kbd> tocar / pausar</li>
          <li><Kbd>S</Kbd> dividir no cursor</li>
          <li><Kbd>Del</Kbd> apagar selecionado</li>
          <li><Kbd>Ctrl Z</Kbd> desfazer · <Kbd>Ctrl Y</Kbd> refazer</li>
          <li><Kbd>← →</Kbd> andar 0,1 s (com Shift, 1 s)</li>
        </ul>
      </div>
    );
  }

  if (clip) {
    const asset = assets.get(clip.assetId);
    const isImage = asset?.kind === "image";
    const max = isImage ? null : asset?.duration ?? null;
    return (
      <div className="space-y-4">
        <Header title={isImage ? "Imagem" : "Corte de vídeo"} subtitle={asset?.name} />
        <div className="grid grid-cols-2 gap-2">
          <Num label={isImage ? "Começa" : "Início no arquivo"} value={clip.in} disabled={isImage} onChange={(v) => onChange(trimClip(timeline, clip.id, { in: v }, max))} />
          <Num label={isImage ? "Duração (s)" : "Fim no arquivo"} value={isImage ? clipDuration(clip) : clip.out} onChange={(v) => onChange(trimClip(timeline, clip.id, isImage ? { out: clip.in + v } : { out: v }, max))} />
        </div>
        {!isImage ? <Range label={`Volume ${Math.round(clip.volume * 100)}%`} min={0} max={200} value={clip.volume * 100} onChange={(v) => onChange(updateClip(timeline, clip.id, { volume: v / 100 }))} /> : null}
        <div>
          <p className="mb-1.5 text-[11px] text-slate-400">Enquadramento</p>
          <div className="flex gap-1.5">
            <Chip on={clip.fit === "cover"} onClick={() => onChange(updateClip(timeline, clip.id, { fit: "cover" }))}>Preencher</Chip>
            <Chip on={clip.fit === "contain"} onClick={() => onChange(updateClip(timeline, clip.id, { fit: "contain" }))}>Caber inteiro</Chip>
          </div>
        </div>
        <label className="flex items-center justify-between text-xs text-slate-300">Entrada suave (fade)<input type="checkbox" checked={clip.fadeIn} onChange={(e) => onChange(updateClip(timeline, clip.id, { fadeIn: e.target.checked }))} /></label>
        <div>
          <p className="mb-1.5 text-[11px] text-slate-400">Visual</p>
          <div className="flex flex-wrap gap-1.5">{LOOKS.map((l) => <Chip key={l.id} on={JSON.stringify(l.f) === JSON.stringify(clip.filters)} onClick={() => onChange(updateClip(timeline, clip.id, { filters: { ...l.f } }))}>{l.label}</Chip>)}</div>
        </div>
        <Range label={`Brilho ${clip.filters.brightness}%`} min={40} max={160} value={clip.filters.brightness} onChange={(v) => onChange(updateClip(timeline, clip.id, { filters: { ...clip.filters, brightness: v } }))} />
        <Range label={`Contraste ${clip.filters.contrast}%`} min={40} max={160} value={clip.filters.contrast} onChange={(v) => onChange(updateClip(timeline, clip.id, { filters: { ...clip.filters, contrast: v } }))} />
        <Range label={`Saturação ${clip.filters.saturation}%`} min={0} max={200} value={clip.filters.saturation} onChange={(v) => onChange(updateClip(timeline, clip.id, { filters: { ...clip.filters, saturation: v } }))} />
        <Actions onSplit={onSplit} onDuplicate={onDuplicate} onDelete={onDelete} />
      </div>
    );
  }

  if (text) {
    return (
      <div className="space-y-4">
        <Header title={text.role === "caption" ? "Legenda" : "Texto"} />
        <textarea value={text.text} onChange={(e) => onChange(updateText(timeline, text.id, { text: e.target.value }))} rows={3} maxLength={300} className="w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white" aria-label="Texto" />
        <div className="grid grid-cols-2 gap-2">
          <Num label="Aparece em (s)" value={text.start} onChange={(v) => onChange(updateText(timeline, text.id, { start: v, end: Math.max(v + 0.1, text.end) }))} />
          <Num label="Some em (s)" value={text.end} onChange={(v) => onChange(updateText(timeline, text.id, { end: v }))} />
        </div>
        <div>
          <p className="mb-1.5 text-[11px] text-slate-400">Estilo</p>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(TEXT_PRESETS) as (keyof typeof TEXT_PRESETS)[]).map((k) => <Chip key={k} on={false} onClick={() => onChange(updateText(timeline, text.id, { ...TEXT_PRESETS[k] }))}>{k === "titulo" ? "Título" : k === "destaque" ? "Destaque" : "Legenda"}</Chip>)}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[11px] text-slate-400">Cor</p>
          <div className="flex gap-1.5">{COLORS.map((c) => <button key={c} type="button" aria-label={`Cor ${c}`} onClick={() => onChange(updateText(timeline, text.id, { color: c }))} className={`h-6 w-6 rounded-full border ${text.color === c ? "border-red-400 ring-2 ring-red-500/50" : "border-white/20"}`} style={{ background: c }} />)}</div>
        </div>
        <Range label={`Tamanho ${Math.round(text.size * 1000) / 10}`} min={15} max={200} value={text.size * 1000} onChange={(v) => onChange(updateText(timeline, text.id, { size: v / 1000 }))} />
        <Range label="Posição horizontal" min={0} max={100} value={text.x * 100} onChange={(v) => onChange(updateText(timeline, text.id, { x: v / 100 }))} />
        <Range label="Posição vertical" min={0} max={100} value={text.y * 100} onChange={(v) => onChange(updateText(timeline, text.id, { y: v / 100 }))} />
        <label className="flex items-center justify-between text-xs text-slate-300">Fundo escuro atrás<input type="checkbox" checked={text.box} onChange={(e) => onChange(updateText(timeline, text.id, { box: e.target.checked }))} /></label>
        <div>
          <p className="mb-1.5 text-[11px] text-slate-400">Animação</p>
          <div className="flex gap-1.5">
            <Chip on={text.animation === "none"} onClick={() => onChange(updateText(timeline, text.id, { animation: "none" }))}>Nenhuma</Chip>
            <Chip on={text.animation === "pop"} onClick={() => onChange(updateText(timeline, text.id, { animation: "pop" }))}>Pular</Chip>
            <Chip on={text.animation === "fade"} onClick={() => onChange(updateText(timeline, text.id, { animation: "fade" }))}>Surgir</Chip>
          </div>
        </div>
        <Actions onDelete={onDelete} />
      </div>
    );
  }

  const a = audio!;
  const asset = assets.get(a.assetId);
  return (
    <div className="space-y-4">
      <Header title={a.kind === "narration" ? "Narração" : "Música / áudio"} subtitle={asset?.name} />
      <Range label={`Volume ${Math.round(a.volume * 100)}%`} min={0} max={200} value={a.volume * 100} onChange={(v) => onChange(updateAudio(timeline, a.id, { volume: v / 100 }, asset?.duration ?? null))} />
      <div className="grid grid-cols-2 gap-2">
        <Num label="Começa no vídeo (s)" value={a.start} onChange={(v) => onChange(updateAudio(timeline, a.id, { start: v }, asset?.duration ?? null))} />
        <Num label="Duração (s)" value={clipDuration(a)} onChange={(v) => onChange(updateAudio(timeline, a.id, { out: a.in + v }, asset?.duration ?? null))} />
      </div>
      <Actions onDelete={onDelete} />
    </div>
  );
}

function Header({ title, subtitle }: { title: string; subtitle?: string | undefined }) {
  return <div><p className="text-sm font-semibold text-white">{title}</p>{subtitle ? <p className="truncate text-[11px] text-slate-500">{subtitle}</p> : null}</div>;
}
function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">{children}</kbd>;
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`rounded-full border px-2.5 py-1 text-[11px] ${on ? "border-red-400/60 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300 hover:border-white/25"}`}>{children}</button>;
}
function Range({ label, min, max, value, onChange }: { label: string; min: number; max: number; value: number; onChange: (v: number) => void }) {
  return <label className="block text-[11px] text-slate-400">{label}<input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-red-500" /></label>;
}
function Num({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return <label className="block text-[11px] text-slate-400">{label}<input type="number" step={0.1} min={0} disabled={disabled} value={Math.round(value * 10) / 10} onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v)) onChange(v); }} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-white disabled:opacity-40" /></label>;
}
function Actions({ onSplit, onDuplicate, onDelete }: { onSplit?: () => void; onDuplicate?: () => void; onDelete: () => void }) {
  return (
    <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3">
      {onSplit ? <button type="button" onClick={onSplit} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200"><Scissors size={12} />Dividir no cursor</button> : null}
      {onDuplicate ? <button type="button" onClick={onDuplicate} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200"><Copy size={12} />Duplicar</button> : null}
      <button type="button" onClick={onDelete} className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 px-2.5 py-1.5 text-[11px] text-red-200"><Trash2 size={12} />Apagar</button>
    </div>
  );
}
