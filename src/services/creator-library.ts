/**
 * Creator Studio — media vault and projects list rules (pure).
 * Usage rights are what the user declares; the app only pre-marks files its own AI made
 * (mirrored in the creator_assets_check_product trigger). Nothing here invents a right.
 */
import { parseTimeline, totalDuration } from "./video-timeline";
import { parseImageDoc } from "./image-doc";

export type MediaType = "video" | "image" | "audio";
export type UsageRights = "nao_informado" | "proprio" | "licenciado" | "gerado_ia" | "autorizado";

export const USAGE_RIGHTS: Record<UsageRights, { label: string; hint: string }> = {
  nao_informado: { label: "Não informado", hint: "Você ainda não disse de onde veio este arquivo." },
  proprio: { label: "Feito por mim", hint: "Você gravou, fotografou ou criou." },
  licenciado: { label: "Licença comprada", hint: "Banco de imagens ou música com licença paga." },
  autorizado: { label: "Autorizado por escrito", hint: "A pessoa ou marca autorizou o uso." },
  gerado_ia: { label: "Feito pela IA do app", hint: "Criado ou editado pela IA do Creator Studio." },
};
export const isUsageRights = (v: unknown): v is UsageRights => typeof v === "string" && v in USAGE_RIGHTS;

/** Mirrors the database trigger: files created by the app's AI arrive as "gerado_ia". */
export function defaultUsageRights(source: string): UsageRights {
  return source.startsWith("ai_") ? "gerado_ia" : "nao_informado";
}

/** Only declared rights count as "ready to advertise"; "não informado" never does. */
export const rightsReady = (r: UsageRights) => r !== "nao_informado";

export type VaultAsset = {
  id: string; name: string; type: MediaType; source: string; productId: string | null;
  rights: UsageRights; createdAt: string; size: number | null; duration: number | null;
};
export type VaultFilter = { type: "all" | MediaType; product: "all" | "none" | string; rights: "all" | "pending" | "ready"; query: string };
export const EMPTY_FILTER: VaultFilter = { type: "all", product: "all", rights: "all", query: "" };

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function filterVault(list: VaultAsset[], f: VaultFilter): VaultAsset[] {
  const q = fold(f.query);
  return list.filter((a) =>
    (f.type === "all" || a.type === f.type)
    && (f.product === "all" || (f.product === "none" ? a.productId === null : a.productId === f.product))
    && (f.rights === "all" || (f.rights === "ready" ? rightsReady(a.rights) : !rightsReady(a.rights)))
    && (!q || fold(a.name).includes(q)));
}

export function vaultTotals(list: VaultAsset[]): { total: number; video: number; image: number; audio: number; pendingRights: number; bytes: number; bytesKnown: number } {
  const out = { total: list.length, video: 0, image: 0, audio: 0, pendingRights: 0, bytes: 0, bytesKnown: 0 };
  for (const a of list) {
    out[a.type] += 1;
    if (!rightsReady(a.rights)) out.pendingRights += 1;
    if (typeof a.size === "number" && a.size >= 0) { out.bytes += a.size; out.bytesKnown += 1; }
  }
  return out;
}

export function formatBytes(n: number | null): string {
  if (n === null || !Number.isFinite(n) || n < 0) return "—";
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1024; let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: v < 10 ? 1 : 0 })} ${units[i]}`;
}

// ───── Projects ─────

export type ProjectKind = "video" | "image";
export type ProjectRowLite = { id: string; name: string; kind: string; aspect: string; timeline: unknown; updated_at: string };

/** Asset ids referenced by a saved video timeline or image design (no asset list needed). */
export function referencedAssets(kind: string, raw: unknown): Set<string> {
  const ids = new Set<string>();
  if (!raw || typeof raw !== "object") return ids;
  const r = raw as Record<string, unknown>;
  const collect = (arr: unknown, key: string) => { if (Array.isArray(arr)) for (const it of arr) { const v = (it as Record<string, unknown> | null)?.[key]; if (typeof v === "string") ids.add(v); } };
  if (kind === "image") collect(r.layers, "assetId");
  else { collect(r.clips, "assetId"); collect(r.audio, "assetId"); }
  return ids;
}

/** Which projects use a file — shown before deleting it, because a deleted file disappears from them. */
export function projectsUsingAsset(assetId: string, projects: ProjectRowLite[]): ProjectRowLite[] {
  return projects.filter((p) => referencedAssets(p.kind, p.timeline).has(assetId));
}

export type ProjectSummary = { kind: ProjectKind; items: number; texts: number; durationSec: number | null; missingFiles: number };

/** Counts what a saved project holds, against the files that still exist. */
export function summarizeProject(row: ProjectRowLite, existing: Set<string>): ProjectSummary {
  const refs = referencedAssets(row.kind, row.timeline);
  const missingFiles = [...refs].filter((id) => !existing.has(id)).length;
  if (row.kind === "image") {
    const doc = parseImageDoc(row.timeline, existing);
    return { kind: "image", items: doc.layers.length, texts: doc.layers.filter((l) => l.type === "text").length, durationSec: null, missingFiles };
  }
  const t = parseTimeline(row.timeline, existing);
  return { kind: "video", items: t.clips.length, texts: t.texts.length, durationSec: totalDuration(t), missingFiles };
}

/** "Nome (versão N)" with N one above the highest existing version of the same base name. */
export function nextVersionName(name: string, existing: string[]): string {
  const base = name.replace(/\s*\(versão \d+\)\s*$/i, "").trim() || "Projeto";
  let max = 1;
  const re = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\(versão (\\d+)\\)$`, "i");
  for (const n of existing) { const m = n.trim().match(re); if (m) max = Math.max(max, Number(m[1])); }
  return `${base} (versão ${max + 1})`.slice(0, 120);
}

export function validateProjectName(name: string): string | null {
  const v = name.trim();
  if (v.length < 1) return "Dê um nome ao projeto.";
  if (v.length > 120) return "Use até 120 caracteres.";
  return null;
}
