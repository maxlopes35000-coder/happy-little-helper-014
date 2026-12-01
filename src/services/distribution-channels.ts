/**
 * Bloco 4 — distribuição gratuita (pure). How each channel can be published from the queue:
 * - "assistida": the platform offers an official public share/compose link; the app opens it already filled, the person confirms there.
 * - "manual": no official compose link exists for the web; the person copies the text and posts.
 * - Official automatic posting needs the platform's own OAuth app/approval and is not connected — always reported as planned, never simulated.
 * Character limits are the NINJA's conservative caption limits, used only to warn; the text is never cut or rewritten.
 */
import { buildTrackedUrl, channelInfo, type Channel, type PostStatus } from "./distribution-queue";

export type PublishMode = "assistida" | "manual";

type Playbook = { mode: PublishMode; limit: number | null; formats: string[]; needsLink?: boolean; officialAutoNote: string };

const NO_AUTO = "Publicação automática oficial: planejada — exige app aprovado e conexão oficial (OAuth) da plataforma, ainda não conectada.";
const THIRD = "Grupo de outras pessoas: sempre envio manual, sem automação.";

export const PLAYBOOK: Record<Channel, Playbook> = {
  x: { mode: "assistida", limit: 280, formats: ["texto curto", "fio (thread)", "imagem"], officialAutoNote: NO_AUTO },
  facebook_page: { mode: "assistida", limit: 63206, formats: ["texto", "imagem", "vídeo", "link"], needsLink: true, officialAutoNote: NO_AUTO },
  linkedin: { mode: "assistida", limit: 3000, formats: ["texto", "carrossel (PDF)", "imagem", "artigo"], needsLink: true, officialAutoNote: NO_AUTO },
  telegram_channel: { mode: "assistida", limit: 4096, formats: ["mensagem", "imagem com legenda", "vídeo"], needsLink: true, officialAutoNote: NO_AUTO },
  pinterest: { mode: "assistida", limit: 500, formats: ["pin com imagem", "pin de vídeo"], needsLink: true, officialAutoNote: NO_AUTO },
  instagram: { mode: "manual", limit: 2200, formats: ["post", "carrossel", "reels", "stories"], officialAutoNote: NO_AUTO },
  tiktok: { mode: "manual", limit: 2200, formats: ["vídeo curto", "carrossel de fotos"], officialAutoNote: NO_AUTO },
  youtube: { mode: "manual", limit: 5000, formats: ["vídeo", "shorts", "post da comunidade"], officialAutoNote: NO_AUTO },
  email_list: { mode: "manual", limit: null, formats: ["e-mail"], officialAutoNote: "Envio pelo seu provedor de e-mail; o app não envia e-mails." },
  blog: { mode: "manual", limit: null, formats: ["artigo", "página SEO"], officialAutoNote: "Você publica no seu site; o app não afirma indexação." },
  whatsapp_group: { mode: "assistida", limit: null, formats: ["mensagem", "imagem com legenda"], officialAutoNote: THIRD },
  telegram_group: { mode: "assistida", limit: 4096, formats: ["mensagem"], needsLink: true, officialAutoNote: THIRD },
  facebook_group: { mode: "manual", limit: 63206, formats: ["texto", "imagem"], officialAutoNote: THIRD },
  forum: { mode: "manual", limit: null, formats: ["tópico", "resposta"], officialAutoNote: THIRD },
  other: { mode: "manual", limit: null, formats: ["texto"], officialAutoNote: NO_AUTO },
};

export const MODE_LABEL: Record<PublishMode, string> = { assistida: "Publicação assistida", manual: "Publicação manual" };

/** X counts any link as 23 characters (t.co); other channels count the link as written. */
const X_LINK_LEN = 23;

export type FormatCheck = { limit: number | null; used: number; over: boolean };
export function formatCheck(channel: Channel, body: string, finalUrl: string | null): FormatCheck {
  const limit = PLAYBOOK[channel]?.limit ?? null;
  const text = body.trim();
  const link = finalUrl ? (channel === "x" ? X_LINK_LEN : finalUrl.length) + 2 : 0;
  const used = [...text].length + link;
  return { limit, used, over: limit != null && used > limit };
}

/** Official public share/compose link, filled with the post. Null when the channel has none or it needs a link that is missing. */
export function composeUrl(channel: Channel, body: string, finalUrl: string | null): string | null {
  const pb = PLAYBOOK[channel];
  if (!pb || pb.mode !== "assistida") return null;
  if (pb.needsLink && !finalUrl) return null;
  const text = body.trim();
  const e = encodeURIComponent;
  switch (channel) {
    case "x": return `https://twitter.com/intent/tweet?text=${e(text)}${finalUrl ? `&url=${e(finalUrl)}` : ""}`;
    case "facebook_page": return `https://www.facebook.com/sharer/sharer.php?u=${e(finalUrl!)}`;
    case "linkedin": return `https://www.linkedin.com/sharing/share-offsite/?url=${e(finalUrl!)}`;
    case "telegram_channel":
    case "telegram_group": return `https://t.me/share/url?url=${e(finalUrl!)}&text=${e(text)}`;
    case "pinterest": return `https://www.pinterest.com/pin/create/button/?url=${e(finalUrl!)}&description=${e(text.slice(0, 500))}`;
    case "whatsapp_group": return `https://wa.me/?text=${e(finalUrl ? `${text}\n\n${finalUrl}` : text)}`;
    default: return null;
  }
}

/** Why an "assistida" channel can't open now (missing link) — so the button is never dead without a reason. */
export function composeBlockedReason(channel: Channel, finalUrl: string | null): string | null {
  const pb = PLAYBOOK[channel];
  if (!pb || pb.mode !== "assistida") return null;
  return pb.needsLink && !finalUrl ? `${channelInfo(channel).label} só abre a publicação com um link. Adicione um link ao post.` : null;
}

/** Copies of one post for other channels: same text, each with its own tracked link (utm_source per channel) — drafts only. */
export function duplicateForChannels(src: { body: string; link_url: string | null; utm_campaign: string | null; creator_asset_id: string | null }, targets: Channel[], from: Channel) {
  return [...new Set(targets)].filter((c) => c !== from).map((channel) => ({
    channel, body: src.body, link_url: src.link_url, utm_campaign: src.utm_campaign, creator_asset_id: src.creator_asset_id,
    final_url: src.link_url ? buildTrackedUrl(src.link_url, channel, src.utm_campaign) : null,
    scheduled_for: null, status: "draft" as const,
  }));
}

// ───────────── Calendar ─────────────
export type CalRow = { id: string; status: PostStatus; scheduled_for: string | null; published_at: string | null };
export type CalDay = { key: string; day: number; inMonth: boolean; items: string[] };

/** Local day key (YYYY-MM-DD) for an instant, given the browser offset in minutes (Date#getTimezoneOffset). */
export function localDayKey(iso: string, tzOffsetMin: number): string {
  return new Date(Date.parse(iso) - tzOffsetMin * 60_000).toISOString().slice(0, 10);
}

/** `?mes=2026-12` → [year, monthIndex]; invalid → the month of `now`. */
export function parseMonthParam(raw: unknown, now: Date): [number, number] {
  if (typeof raw === "string") { const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(raw); if (m) return [Number(m[1]), Number(m[2]) - 1]; }
  return [now.getFullYear(), now.getMonth()];
}
export const monthParam = (y: number, m: number) => { const d = new Date(Date.UTC(y, m, 1)); return d.toISOString().slice(0, 7); };

/** Monday-first month grid (always full weeks). A post sits on its published day when published, else its scheduled day; canceled and undated posts stay off. */
export function buildMonthGrid(rows: CalRow[], year: number, month: number, tzOffsetMin: number): CalDay[][] {
  const byDay = new Map<string, string[]>();
  for (const r of rows) {
    if (r.status === "canceled") continue;
    const when = r.status === "published" ? r.published_at ?? r.scheduled_for : r.scheduled_for;
    if (!when || Number.isNaN(Date.parse(when))) continue;
    const k = localDayKey(when, tzOffsetMin);
    byDay.set(k, [...(byDay.get(k) ?? []), r.id]);
  }
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const start = Date.UTC(year, month, 1 - lead);
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const total = Math.ceil((lead + daysInMonth) / 7) * 7;
  const weeks: CalDay[][] = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(start + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    if (i % 7 === 0) weeks.push([]);
    weeks.at(-1)!.push({ key, day: d.getUTCDate(), inMonth: d.getUTCMonth() === month, items: byDay.get(key) ?? [] });
  }
  return weeks;
}

// ───────────── Tracking ─────────────
export type TrackRow = { status: PostStatus; final_url: string | null; published_url: string | null; channel: Channel };
export type TrackingSummary = { published: number; publishedTracked: number; publishedUntracked: number; publishedWithAddress: number; channels: { channel: Channel; published: number; tracked: number }[] };

/** Only posts the person marked as published count; a post with no tracked link can't be traced to sales and is reported, never guessed. */
export function trackingSummary(rows: TrackRow[]): TrackingSummary {
  const pub = rows.filter((r) => r.status === "published");
  const per = new Map<Channel, { published: number; tracked: number }>();
  for (const r of pub) { const c = per.get(r.channel) ?? { published: 0, tracked: 0 }; c.published += 1; if (r.final_url) c.tracked += 1; per.set(r.channel, c); }
  return {
    published: pub.length,
    publishedTracked: pub.filter((r) => r.final_url).length,
    publishedUntracked: pub.filter((r) => !r.final_url).length,
    publishedWithAddress: pub.filter((r) => r.published_url).length,
    channels: [...per.entries()].map(([channel, v]) => ({ channel, ...v })).sort((a, b) => b.published - a.published),
  };
}
