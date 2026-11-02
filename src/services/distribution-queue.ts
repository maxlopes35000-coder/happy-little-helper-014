/**
 * Publishing queue (pure). The app never posts: every item is published by the person, who then marks
 * it as published (with the post address for own channels). Third-party groups are always manual.
 * Links get UTM tags so sales from each post can be traced in "Origem das vendas".
 */
export type Channel =
  | "instagram" | "facebook_page" | "tiktok" | "youtube" | "linkedin" | "x" | "pinterest" | "telegram_channel" | "email_list" | "blog"
  | "whatsapp_group" | "telegram_group" | "facebook_group" | "forum" | "other";
export type PostStatus = "draft" | "scheduled" | "published" | "canceled";

export const CHANNELS: { id: Channel; label: string; kind: "own" | "third_party"; medium: string }[] = [
  { id: "instagram", label: "Instagram", kind: "own", medium: "social" },
  { id: "facebook_page", label: "Página do Facebook", kind: "own", medium: "social" },
  { id: "tiktok", label: "TikTok", kind: "own", medium: "social" },
  { id: "youtube", label: "YouTube", kind: "own", medium: "video" },
  { id: "linkedin", label: "LinkedIn", kind: "own", medium: "social" },
  { id: "x", label: "X (Twitter)", kind: "own", medium: "social" },
  { id: "pinterest", label: "Pinterest", kind: "own", medium: "social" },
  { id: "telegram_channel", label: "Canal do Telegram", kind: "own", medium: "social" },
  { id: "email_list", label: "Lista de e-mail", kind: "own", medium: "email" },
  { id: "blog", label: "Blog / site", kind: "own", medium: "referral" },
  { id: "whatsapp_group", label: "Grupo de WhatsApp (de terceiros)", kind: "third_party", medium: "group" },
  { id: "telegram_group", label: "Grupo do Telegram (de terceiros)", kind: "third_party", medium: "group" },
  { id: "facebook_group", label: "Grupo do Facebook (de terceiros)", kind: "third_party", medium: "group" },
  { id: "forum", label: "Fórum / comunidade", kind: "third_party", medium: "group" },
  { id: "other", label: "Outro", kind: "own", medium: "social" },
];
const byId = new Map(CHANNELS.map((c) => [c.id, c]));
export const channelInfo = (c: Channel) => byId.get(c) ?? { id: c, label: c, kind: "own" as const, medium: "social" };

export const STATUS_LABEL: Record<PostStatus, string> = { draft: "Rascunho", scheduled: "Agendado", published: "Publicado por você", canceled: "Cancelado" };

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** Adds utm_source/medium/campaign (keeps other parameters; replaces existing utm_* of the same name). Null when the link is not https. */
export function buildTrackedUrl(link: string, channel: Channel, campaign: string | null): string | null {
  let url: URL;
  try { url = new URL(link.trim()); } catch { return null; }
  if (url.protocol !== "https:") return null;
  const info = channelInfo(channel);
  url.searchParams.set("utm_source", channel);
  url.searchParams.set("utm_medium", info.medium);
  const c = campaign ? slug(campaign) : "";
  if (c) url.searchParams.set("utm_campaign", c); else url.searchParams.delete("utm_campaign");
  return url.toString();
}

export type PostInput = { channel: Channel; body: string; link_url: string; utm_campaign: string; scheduled_for: string | null; status: "draft" | "scheduled" };

export function validatePost(i: PostInput, now = Date.now()): Partial<Record<keyof PostInput, string>> {
  const e: Partial<Record<keyof PostInput, string>> = {};
  const body = i.body.trim();
  if (!body) e.body = "Escreva o texto do post.";
  else if (body.length > 5000) e.body = "Use até 5.000 caracteres.";
  if (i.link_url.trim() && !buildTrackedUrl(i.link_url, i.channel, null)) e.link_url = "Use um endereço completo começando com https://";
  if (i.utm_campaign.trim().length > 80) e.utm_campaign = "Use até 80 caracteres.";
  if (i.status === "scheduled") {
    if (!i.scheduled_for) e.scheduled_for = "Escolha data e hora para agendar.";
    else if (Number.isNaN(Date.parse(i.scheduled_for))) e.scheduled_for = "Data inválida.";
    else if (Date.parse(i.scheduled_for) < now - 5 * 60_000) e.scheduled_for = "A data já passou.";
  }
  return e;
}

export function validatePublishedUrl(channel: Channel, url: string): string | null {
  const info = channelInfo(channel);
  const v = url.trim();
  if (!v) return info.kind === "own" && channel !== "email_list" ? "Cole o endereço do post publicado." : null;
  try { if (new URL(v).protocol === "https:") return null; } catch { /* fallthrough */ }
  return "Use um endereço completo começando com https://";
}

export type QueueRow = { id: string; status: PostStatus; scheduled_for: string | null };
export type Bucket = "atrasado" | "hoje" | "proximos" | "sem_data" | "publicado" | "cancelado";

/** Bucket by the person's local day (offset in minutes, as Date#getTimezoneOffset). */
export function bucketOf(r: QueueRow, now: Date, tzOffsetMin = now.getTimezoneOffset()): Bucket {
  if (r.status === "published") return "publicado";
  if (r.status === "canceled") return "cancelado";
  if (!r.scheduled_for || r.status === "draft") return r.scheduled_for ? (Date.parse(r.scheduled_for) < now.getTime() ? "atrasado" : "proximos") : "sem_data";
  const t = Date.parse(r.scheduled_for);
  if (t < now.getTime()) return "atrasado";
  const day = (ms: number) => Math.floor((ms - tzOffsetMin * 60_000) / 86_400_000);
  return day(t) === day(now.getTime()) ? "hoje" : "proximos";
}

export function summarizeQueue(rows: QueueRow[], now: Date, tzOffsetMin?: number): Record<Bucket, number> {
  const out: Record<Bucket, number> = { atrasado: 0, hoje: 0, proximos: 0, sem_data: 0, publicado: 0, cancelado: 0 };
  for (const r of rows) out[bucketOf(r, now, tzOffsetMin)] += 1;
  return out;
}
