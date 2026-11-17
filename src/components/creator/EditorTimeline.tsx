import { useRef } from "react";
import { Captions, Film, Image as ImageIcon, Mic, Music, Type } from "lucide-react";
import { clipDuration, clipStarts, formatTime, moveClip, totalDuration, trimClip, updateAudio, updateText, type EditorAsset, type Timeline } from "@/services/video-timeline";

type Props = {
  timeline: Timeline;
  assets: Map<string, EditorAsset>;
  thumbs: Map<string, string>;
  time: number;
  selectedId: string | null;
  pxPerSec: number;
  onSelect: (id: string | null) => void;
  onSeek: (t: number) => void;
  /** Live update while dragging (no undo step). */
  onLive: (t: Timeline) => void;
  /** Drag finished: `before` is the state to undo back to. */
  onCommit: (before: Timeline, after: Timeline) => void;
};

const TRACK_H = 52;

export function EditorTimeline({ timeline, assets, thumbs, time, selectedId, pxPerSec, onSelect, onSeek, onLive, onCommit }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const total = totalDuration(timeline);
  const width = Math.max(600, (total + 4) * pxPerSec);
  const starts = clipStarts(timeline);
  const dragId = useRef<string | null>(null);

  const timeFromEvent = (clientX: number) => {
    const el = scroller.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.max(0, (clientX - r.left + el.scrollLeft - 72) / pxPerSec);
  };

  /** Generic horizontal drag: `apply(dtSeconds)` builds the live timeline from the snapshot. */
  const startDrag = (e: React.PointerEvent, id: string, apply: (base: Timeline, dt: number) => Timeline) => {
    e.stopPropagation();
    e.preventDefault();
    onSelect(id);
    const base = timeline;
    const x0 = e.clientX;
    let last = base;
    const move = (ev: PointerEvent) => { last = apply(base, (ev.clientX - x0) / pxPerSec); onLive(last); };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (last !== base) onCommit(base, last);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const ticks: number[] = [];
  const step = pxPerSec >= 80 ? 1 : pxPerSec >= 40 ? 2 : 5;
  for (let s = 0; s <= total + 4; s += step) ticks.push(s);

  const texts = timeline.texts.filter((t) => t.role === "text");
  const captions = timeline.texts.filter((t) => t.role === "caption");

  return (
    <div className="ninja-editor-timeline rounded-2xl border border-white/10 bg-black/40">
      <div ref={scroller} className="relative overflow-x-auto overflow-y-hidden" onPointerDown={(e) => { if (e.button === 0) { onSeek(timeFromEvent(e.clientX)); onSelect(null); } }}>
        <div className="relative" style={{ width: width + 72 }}>
          {/* Ruler */}
          <div className="sticky top-0 flex h-7 border-b border-white/10 pl-[72px] text-[10px] text-slate-500">
            <div className="relative h-full" style={{ width }}>
              {ticks.map((s) => <span key={s} className="absolute top-1 -translate-x-1/2 tabular-nums" style={{ left: s * pxPerSec }}>{formatTime(s).replace(/\.0$/, "")}</span>)}
            </div>
          </div>

          <Track label="Vídeo" icon={<Film size={12} />}>
            {timeline.clips.map((c, i) => {
              const a = assets.get(c.assetId);
              const w = clipDuration(c) * pxPerSec;
              const sel = selectedId === c.id;
              return (
                <div
                  key={c.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Corte ${i + 1}: ${a?.name ?? "arquivo"}`}
                  draggable
                  onDragStart={(e) => { dragId.current = c.id; e.dataTransfer.effectAllowed = "move"; }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); const id = dragId.current; dragId.current = null; if (id && id !== c.id) onCommit(timeline, moveClip(timeline, id, i)); }}
                  onPointerDown={(e) => { e.stopPropagation(); onSelect(c.id); }}
                  className={`group absolute top-1 bottom-1 overflow-hidden rounded-lg border bg-cover bg-center ${sel ? "border-red-400 ring-2 ring-red-500/40" : "border-white/15"} bg-slate-800`}
                  style={{ left: (starts[i] ?? 0) * pxPerSec, width: Math.max(8, w - 2), backgroundImage: thumbs.get(c.assetId) ? `url(${thumbs.get(c.assetId)})` : undefined }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/10" />
                  <span className="relative flex items-center gap-1 truncate px-2 pt-1 text-[10px] text-white">{a?.kind === "image" ? <ImageIcon size={10} /> : <Film size={10} />}{a?.name ?? "—"}</span>
                  <span className="relative px-2 text-[10px] tabular-nums text-slate-300">{clipDuration(c).toFixed(1)}s</span>
                  <Handle side="left" onPointerDown={(e) => startDrag(e, c.id, (b, dt) => trimClip(b, c.id, { in: c.in + dt }, a?.kind === "image" ? null : a?.duration ?? null))} />
                  <Handle side="right" onPointerDown={(e) => startDrag(e, c.id, (b, dt) => trimClip(b, c.id, { out: c.out + dt }, a?.kind === "image" ? null : a?.duration ?? null))} />
                </div>
              );
            })}
          </Track>

          <Track label="Textos" icon={<Type size={12} />}>
            {texts.map((t) => (
              <Block key={t.id} selected={selectedId === t.id} left={t.start * pxPerSec} width={(t.end - t.start) * pxPerSec} tone="text" label={t.text}
                onBody={(e) => startDrag(e, t.id, (b, dt) => updateText(b, t.id, { start: Math.max(0, t.start + dt), end: Math.max(0, t.start + dt) + (t.end - t.start) }))}
                onLeft={(e) => startDrag(e, t.id, (b, dt) => updateText(b, t.id, { start: Math.min(t.end - 0.1, Math.max(0, t.start + dt)) }))}
                onRight={(e) => startDrag(e, t.id, (b, dt) => updateText(b, t.id, { end: t.end + dt }))} />
            ))}
          </Track>

          <Track label="Legendas" icon={<Captions size={12} />}>
            {captions.map((t) => (
              <Block key={t.id} selected={selectedId === t.id} left={t.start * pxPerSec} width={(t.end - t.start) * pxPerSec} tone="caption" label={t.text}
                onBody={(e) => startDrag(e, t.id, (b, dt) => updateText(b, t.id, { start: Math.max(0, t.start + dt), end: Math.max(0, t.start + dt) + (t.end - t.start) }))}
                onLeft={(e) => startDrag(e, t.id, (b, dt) => updateText(b, t.id, { start: Math.min(t.end - 0.1, Math.max(0, t.start + dt)) }))}
                onRight={(e) => startDrag(e, t.id, (b, dt) => updateText(b, t.id, { end: t.end + dt }))} />
            ))}
          </Track>

          <Track label="Áudio" icon={<Music size={12} />}>
            {timeline.audio.map((a) => {
              const asset = assets.get(a.assetId);
              return (
                <Block key={a.id} selected={selectedId === a.id} left={a.start * pxPerSec} width={clipDuration(a) * pxPerSec} tone={a.kind === "narration" ? "narration" : "music"}
                  label={`${a.kind === "narration" ? "🎙 " : "♪ "}${asset?.name ?? "áudio"}`}
                  icon={a.kind === "narration" ? <Mic size={10} /> : <Music size={10} />}
                  onBody={(e) => startDrag(e, a.id, (b, dt) => updateAudio(b, a.id, { start: a.start + dt }, asset?.duration ?? null))}
                  onLeft={(e) => startDrag(e, a.id, (b, dt) => updateAudio(b, a.id, { in: a.in + dt, start: a.start + dt }, asset?.duration ?? null))}
                  onRight={(e) => startDrag(e, a.id, (b, dt) => updateAudio(b, a.id, { out: a.out + dt }, asset?.duration ?? null))} />
              );
            })}
          </Track>

          {/* Playhead */}
          <div data-playhead className="pointer-events-none absolute top-0 bottom-0 w-px bg-red-500 shadow-[0_0_8px_rgba(255,0,51,.9)]" style={{ left: 72 + time * pxPerSec }}>
            <div className="absolute -top-0 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-red-500" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Track({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex border-b border-white/5 last:border-b-0" style={{ height: TRACK_H }}>
      <div data-track-label className="sticky left-0 z-10 flex w-[72px] shrink-0 items-center gap-1 border-r border-white/10 bg-black/80 px-2 text-[10px] text-slate-400">{icon}{label}</div>
      <div className="relative flex-1">{children}</div>
    </div>
  );
}

function Handle({ side, onPointerDown }: { side: "left" | "right"; onPointerDown: (e: React.PointerEvent) => void }) {
  return <span data-trim-handle draggable={false} onDragStart={(e) => e.preventDefault()} onPointerDown={onPointerDown} aria-hidden className={`absolute top-0 bottom-0 z-10 w-2 cursor-ew-resize bg-white/0 group-hover:bg-white/30 ${side === "left" ? "left-0 rounded-l-lg" : "right-0 rounded-r-lg"}`} />;
}

const TONES = {
  text: "bg-amber-500/20 border-amber-400/40 text-amber-100",
  caption: "bg-sky-500/15 border-sky-400/40 text-sky-100",
  music: "bg-emerald-500/15 border-emerald-400/40 text-emerald-100",
  narration: "bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-100",
};

function Block({ selected, left, width, tone, label, icon, onBody, onLeft, onRight }: { selected: boolean; left: number; width: number; tone: keyof typeof TONES; label: string; icon?: React.ReactNode; onBody: (e: React.PointerEvent) => void; onLeft: (e: React.PointerEvent) => void; onRight: (e: React.PointerEvent) => void }) {
  return (
    <div role="button" tabIndex={0} aria-label={label} onPointerDown={onBody} className={`group absolute top-1.5 bottom-1.5 cursor-grab overflow-hidden rounded-md border px-2 text-[10px] leading-[34px] active:cursor-grabbing ${TONES[tone]} ${selected ? "ring-2 ring-red-500/60" : ""}`} style={{ left, width: Math.max(6, width - 1) }}>
      <span className="flex items-center gap-1 truncate">{icon}{label}</span>
      <Handle side="left" onPointerDown={onLeft} />
      <Handle side="right" onPointerDown={onRight} />
    </div>
  );
}
