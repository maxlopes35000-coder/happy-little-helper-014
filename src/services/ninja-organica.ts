/**
 * Ninja Orgânica (pure). Plans a campaign across Facebook groups the person saved.
 * Facebook offers no API to post in groups, so the app schedules and the person publishes
 * (one click copies the text and opens the group). Rest between posts has a floor to avoid blocks.
 */
export const MIN_REST_MIN = 3;
export const DEFAULT_REST_MIN = 3;
export const MAX_POSTS_PER_DAY = 40;

export type GroupLite = { id: string; name: string; niche: string; allows_links: boolean; join_status?: JoinStatus };

/** Situação do vínculo com o grupo — registrada à mão; o Facebook não expõe API para entrar. */
export type JoinStatus = "member" | "requested" | "accepted" | "declined";

export const JOIN_STATUS_LABEL: Record<JoinStatus, string> = {
  member: "Participando",
  requested: "Pedi entrada",
  accepted: "Aceito",
  declined: "Recusado",
};

/** Só grupos onde a pessoa já está (ou foi aceita) podem receber post. */
export function isJoined(status?: JoinStatus): boolean {
  return status === undefined || status === "member" || status === "accepted";
}

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Groups matching a niche search (name or niche contains every word). Empty search = all. */
export function searchGroups<T extends GroupLite>(groups: T[], query: string): T[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return groups;
  return groups.filter((g) => { const hay = norm(`${g.name} ${g.niche}`); return words.every((w) => hay.includes(w)); });
}

/** Niche "radar": niches ranked by how many saved groups they have. */
export function nicheRadar(groups: GroupLite[]): { niche: string; count: number }[] {
  const m = new Map<string, number>();
  for (const g of groups) m.set(g.niche, (m.get(g.niche) ?? 0) + 1);
  return [...m].map(([niche, count]) => ({ niche, count })).sort((a, b) => b.count - a.count || a.niche.localeCompare(b.niche));
}

export const clampRest = (min: number) => Math.max(MIN_REST_MIN, Math.min(240, Math.round(Number.isFinite(min) ? min : DEFAULT_REST_MIN)));

/**
 * One slot per group, spaced by rest minutes. After MAX_POSTS_PER_DAY posts in a day the plan
 * continues the next day at the same start hour. Groups that forbid links are skipped when the post has a link.
 */
export function planSchedule(groups: GroupLite[], start: Date, restMin: number, hasLink: boolean) {
  const rest = clampRest(restMin);
  const joined = groups.filter((g) => isJoined(g.join_status));
  const pendingJoin = groups.filter((g) => !isJoined(g.join_status));
  const eligible = joined.filter((g) => !hasLink || g.allows_links);
  const skipped = joined.filter((g) => hasLink && !g.allows_links);
  const slots: { groupId: string; at: Date }[] = [];
  let dayStart = new Date(start); let inDay = 0; let t = new Date(start);
  for (const g of eligible) {
    if (inDay >= MAX_POSTS_PER_DAY) { dayStart = new Date(dayStart.getTime() + 86_400_000); t = new Date(dayStart); inDay = 0; }
    slots.push({ groupId: g.id, at: new Date(t) });
    t = new Date(t.getTime() + rest * 60_000); inDay++;
  }
  return { slots, skipped, pendingJoin, restMin: rest };
}

export function validateGroup(i: { name: string; url: string; niche: string }) {
  const e: Partial<Record<"name" | "url" | "niche", string>> = {};
  if (!i.name.trim()) e.name = "Dê um nome ao grupo.";
  try { const u = new URL(i.url.trim()); if (u.protocol !== "https:" || !/(^|\.)facebook\.com$/.test(u.hostname)) e.url = "Cole o endereço do grupo no Facebook (https://facebook.com/groups/...)."; }
  catch { e.url = "Cole o endereço do grupo no Facebook (https://facebook.com/groups/...)."; }
  if (!i.niche.trim()) e.niche = "Diga o nicho (ex.: receitas).";
  return e;
}
