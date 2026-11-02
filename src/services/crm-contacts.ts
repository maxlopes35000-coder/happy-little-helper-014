/**
 * NINJA CRM — pure contact rules (no I/O).
 * - A contact is a "cliente" only when it has at least one OBSERVED paid order linked to it.
 * - Purchase totals are summed per currency and never converted.
 * - Messages may only be sent to contacts whose consent is "granted" (the database records when and from where).
 */

export type ContactStage = "lead" | "qualified" | "proposal" | "won" | "lost";
export type ConsentStatus = "unknown" | "granted" | "revoked";
export type InteractionKind = "note" | "call" | "email" | "whatsapp" | "meeting" | "other";

export const STAGES: { id: ContactStage; label: string }[] = [
  { id: "lead", label: "Novo contato" },
  { id: "qualified", label: "Interessado" },
  { id: "proposal", label: "Proposta enviada" },
  { id: "won", label: "Fechado" },
  { id: "lost", label: "Perdido" },
];
export const STAGE_LABEL: Record<ContactStage, string> = Object.fromEntries(STAGES.map((s) => [s.id, s.label])) as Record<ContactStage, string>;

export const CONSENT_LABEL: Record<ConsentStatus, string> = {
  unknown: "Sem permissão registrada",
  granted: "Aceitou receber mensagens",
  revoked: "Pediu para não receber",
};

export const INTERACTION_LABEL: Record<InteractionKind, string> = {
  note: "Anotação", call: "Ligação", email: "E-mail", whatsapp: "WhatsApp", meeting: "Reunião", other: "Outro",
};

export const ENTRY_LABEL: Record<string, string> = { MANUAL: "Cadastro manual", CHECKOUT: "Veio do checkout", IMPORT: "Importado" };

export type ContactRow = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  stage: ContactStage;
  tags: string[];
  notes: string | null;
  consent_status: ConsentStatus;
  consent_source: string | null;
  consent_at: string | null;
  entry_mode: string;
  first_source: string | null;
  created_at: string;
  updated_at: string;
};

export type ContactOrder = {
  id: string;
  customer_id: string | null;
  status: string;
  amount_cents: number;
  currency: string;
  data_kind: string | null;
  created_at: string;
  paid_at: string | null;
};

export const PAID_ORDER_STATUSES = ["paid", "partially_refunded"] as const;
const PAID = new Set<string>(PAID_ORDER_STATUSES);

export type PurchaseSummary = {
  paidOrders: number;
  refundedOrders: number;
  pendingOrders: number;
  /** cents per currency, never converted */
  totals: Record<string, number>;
  lastPurchaseAt: string | null;
  isCustomer: boolean;
};

export function summarizePurchases(orders: ContactOrder[]): PurchaseSummary {
  const totals: Record<string, number> = {};
  let paidOrders = 0, refundedOrders = 0, pendingOrders = 0;
  let last: string | null = null;
  for (const o of orders) {
    if (o.data_kind !== "OBSERVED") continue;
    if (PAID.has(o.status)) {
      paidOrders++;
      const cur = (o.currency || "").toUpperCase();
      totals[cur] = (totals[cur] ?? 0) + (Number.isFinite(o.amount_cents) ? o.amount_cents : 0);
      const at = o.paid_at ?? o.created_at;
      if (!last || at > last) last = at;
    } else if (o.status === "refunded") refundedOrders++;
    else if (o.status === "pending") pendingOrders++;
  }
  return { paidOrders, refundedOrders, pendingOrders, totals, lastPurchaseAt: last, isCustomer: paidOrders > 0 };
}

export function groupOrdersByContact(orders: ContactOrder[]): Map<string, ContactOrder[]> {
  const map = new Map<string, ContactOrder[]>();
  for (const o of orders) {
    if (!o.customer_id) continue;
    const list = map.get(o.customer_id) ?? [];
    list.push(o);
    map.set(o.customer_id, list);
  }
  return map;
}

export function canMessage(contact: Pick<ContactRow, "consent_status">): boolean {
  return contact.consent_status === "granted";
}

export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 30;

/** "VIP, Curso A ,vip" → ["vip","curso a"] — trimmed, lowercase, unique, capped. */
export function normalizeTags(raw: string | string[]): string[] {
  const parts = Array.isArray(raw) ? raw : raw.split(",");
  const out: string[] = [];
  for (const p of parts) {
    const tag = p.trim().toLowerCase().replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);
    if (tag && !out.includes(tag)) out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

export type ContactInput = {
  name: string;
  email: string;
  phone: string;
  notes: string;
  consentStatus: ConsentStatus;
  consentSource: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContact(input: ContactInput): Partial<Record<keyof ContactInput, string>> {
  const errors: Partial<Record<keyof ContactInput, string>> = {};
  const name = input.name.trim();
  const email = input.email.trim();
  if (!name && !email) errors.name = "Informe o nome ou o e-mail.";
  if (email && !EMAIL_RE.test(email)) errors.email = "E-mail inválido.";
  if (input.phone.trim().length > 40) errors.phone = "Telefone muito longo.";
  if (input.notes.trim().length > 2000) errors.notes = "Anotação com mais de 2.000 caracteres.";
  if (input.consentStatus === "granted" && !input.consentSource.trim()) {
    errors.consentSource = "Diga onde a pessoa aceitou (ex.: formulário do site).";
  }
  return errors;
}

export type ContactFilter = {
  query?: string;
  stage?: ContactStage | "todas";
  tag?: string | "todas";
  onlyCustomers?: boolean;
  onlyMessageable?: boolean;
};

export function filterContacts(list: ContactRow[], summaries: Map<string, PurchaseSummary>, f: ContactFilter): ContactRow[] {
  const q = (f.query ?? "").trim().toLowerCase();
  return list.filter((c) => {
    if (f.stage && f.stage !== "todas" && c.stage !== f.stage) return false;
    if (f.tag && f.tag !== "todas" && !c.tags.includes(f.tag)) return false;
    if (f.onlyCustomers && !summaries.get(c.id)?.isCustomer) return false;
    if (f.onlyMessageable && !canMessage(c)) return false;
    if (q) {
      const hay = [c.name, c.email, c.phone, ...c.tags].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function allTags(list: ContactRow[]): string[] {
  return [...new Set(list.flatMap((c) => c.tags))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function crmErrorMessage(error: unknown): string {
  const e = error as { message?: string; code?: string } | null;
  const msg = e?.message ?? "";
  if (msg.includes("invalid_email")) return "E-mail inválido.";
  if (msg.includes("contact_identity_required")) return "Informe o nome ou o e-mail.";
  if (msg.includes("consent_source_required")) return "Diga onde a pessoa aceitou receber mensagens.";
  if (msg.includes("contact_not_found")) return "Contato não encontrado.";
  if (msg.includes("occurred_at_in_future")) return "A data da interação não pode estar no futuro.";
  if (e?.code === "23505" || msg.includes("customers_project_email_uq")) return "Já existe um contato com esse e-mail neste projeto.";
  if (e?.code === "42501" || msg.includes("row-level security")) return "Seu acesso a este projeto é só de leitura.";
  return "Não foi possível salvar. Tente de novo.";
}
