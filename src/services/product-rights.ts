// Product Factory — usage-rights rules (pure). The database mirrors the sale gate in
// product_rights_evidence_fill / product_builds_fill; keep both in sync.
// A public PDF is never a resale license: only a recorded license document, own
// content or a verified public-domain status can unlock a commercial use.

export const RIGHTS_CLASSES = [
  "own_content",
  "plr_verified",
  "mrr_verified",
  "resale_verified",
  "public_domain_verified",
  "free_no_resale",
  "unknown",
  "protected",
] as const;
export type RightsClass = (typeof RIGHTS_CLASSES)[number];

export const RIGHTS_LABEL: Record<RightsClass, string> = {
  own_content: "Conteúdo próprio",
  plr_verified: "Licença PLR verificada",
  mrr_verified: "Licença MRR verificada",
  resale_verified: "Licença de revenda verificada",
  public_domain_verified: "Domínio público verificado",
  free_no_resale: "Distribuição gratuita sem autorização de revenda",
  unknown: "Direitos desconhecidos",
  protected: "Protegido — não autorizado para revenda",
};

/** Classes that claim a third-party license and therefore need a license document. */
export const LICENSED_CLASSES: readonly RightsClass[] = ["plr_verified", "mrr_verified", "resale_verified", "public_domain_verified"];
/** Classes that can never be sold, whatever the other fields say. */
export const REFERENCE_ONLY: readonly RightsClass[] = ["free_no_resale", "unknown", "protected"];

export type RightsEvidence = {
  rights_class: RightsClass;
  holder?: string | null;
  origin?: string | null;
  url?: string | null;
  license_doc_url?: string | null;
  can_modify?: boolean | null;
  can_distribute?: boolean | null;
  can_resell?: boolean | null;
  restrictions?: string | null;
  valid_until?: string | null; // ISO date
  verified_at?: string | null;
  confirmed?: boolean | null; // person confirmed they read the license
};

export type RightsVerdict = {
  canAnalyze: true; // reference + analysis is always allowed
  canStoreFiles: boolean;
  canModify: boolean;
  canSell: boolean;
  reasons: string[];
};

const isHttps = (u?: string | null) => Boolean(u && /^https:\/\/[^\s]+$/i.test(u.trim()));

export function evaluateRights(e: RightsEvidence | null | undefined, today: Date = new Date()): RightsVerdict {
  const reasons: string[] = [];
  if (!e) return { canAnalyze: true, canStoreFiles: false, canModify: false, canSell: false, reasons: ["Direitos ainda não registrados."] };
  const cls = e.rights_class;

  if (cls === "own_content") {
    if (!e.confirmed) reasons.push("Confirme que o conteúdo é seu (autoria própria).");
    const ok = Boolean(e.confirmed);
    return { canAnalyze: true, canStoreFiles: ok, canModify: ok, canSell: ok, reasons };
  }

  if (REFERENCE_ONLY.includes(cls)) {
    reasons.push(
      cls === "protected"
        ? "Material protegido: só referência e análise. Para vender, crie um produto original."
        : cls === "free_no_resale"
          ? "Distribuição gratuita não autoriza revenda: só referência e análise."
          : "Direitos desconhecidos: só referência e análise até haver licença comprovada.",
    );
    return { canAnalyze: true, canStoreFiles: false, canModify: false, canSell: false, reasons };
  }

  // Licensed classes: need evidence.
  if (!isHttps(e.license_doc_url)) reasons.push("Falta o endereço (https) do documento da licença.");
  if (!e.verified_at) reasons.push("Falta a data da verificação.");
  if (!e.confirmed) reasons.push("Falta a sua confirmação de que leu a licença.");
  const expired = Boolean(e.valid_until && new Date(`${e.valid_until.slice(0, 10)}T23:59:59Z`) < today);
  if (expired) reasons.push("A licença venceu.");
  const evidenceOk = reasons.length === 0;

  const resaleAllowed = cls === "public_domain_verified" ? true : e.can_resell === true;
  if (evidenceOk && !resaleAllowed) reasons.push("A licença registrada não permite revender.");
  const modifyAllowed = cls === "public_domain_verified" ? true : e.can_modify === true;

  return {
    canAnalyze: true,
    canStoreFiles: evidenceOk && (cls === "public_domain_verified" || e.can_distribute === true || resaleAllowed),
    canModify: evidenceOk && modifyAllowed,
    canSell: evidenceOk && resaleAllowed,
    reasons,
  };
}

export type RightsFormErrors = Partial<Record<keyof RightsEvidence, string>>;

export function validateRightsInput(e: RightsEvidence): RightsFormErrors {
  const out: RightsFormErrors = {};
  if (!RIGHTS_CLASSES.includes(e.rights_class)) out.rights_class = "Escolha uma classificação.";
  if (e.url && !isHttps(e.url)) out.url = "Use um endereço que comece com https://";
  if (e.license_doc_url && !isHttps(e.license_doc_url)) out.license_doc_url = "Use um endereço que comece com https://";
  if (LICENSED_CLASSES.includes(e.rights_class) && !isHttps(e.license_doc_url)) out.license_doc_url = "Licença verificada exige o endereço do documento da licença.";
  if (e.valid_until && Number.isNaN(Date.parse(e.valid_until))) out.valid_until = "Data inválida.";
  if (e.restrictions && e.restrictions.length > 1000) out.restrictions = "Máximo de 1000 caracteres.";
  return out;
}
