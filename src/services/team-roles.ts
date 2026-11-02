/**
 * Papéis da organização — regras puras.
 * O banco é a autoridade (RLS + organization_members_guard): só Dono mexe em Dono, sempre fica pelo menos um Dono,
 * convite nunca dá papel de Dono e só vale para o e-mail convidado.
 */

export type AppRole = "Owner" | "Admin" | "Manager" | "Analyst" | "Operator" | "Viewer";
export const ROLES: AppRole[] = ["Owner", "Admin", "Manager", "Analyst", "Operator", "Viewer"];
export const INVITABLE_ROLES: AppRole[] = ["Admin", "Manager", "Analyst", "Operator", "Viewer"];

export const ROLE_INFO: Record<AppRole, { label: string; can: string }> = {
  Owner: { label: "Dono", can: "Tudo, inclusive passar ou tirar o papel de Dono." },
  Admin: { label: "Administrador", can: "Tudo do projeto, convidar pessoas e ver a auditoria. Não mexe em Donos." },
  Manager: { label: "Gerente", can: "Editar tudo do projeto e gerenciar integrações." },
  Analyst: { label: "Analista", can: "Editar dados do projeto (produtos, clientes, campanhas)." },
  Operator: { label: "Operador", can: "Editar dados do projeto no dia a dia." },
  Viewer: { label: "Leitor", can: "Só ver. Não altera nada nem vê chaves de API." },
};

export function canManageTeam(myRole: AppRole | null | undefined): boolean {
  return myRole === "Owner" || myRole === "Admin";
}

/** Which roles `me` may assign to someone who currently has `target`. Empty = cannot change. */
export function assignableRoles(me: AppRole | null | undefined, target: AppRole): AppRole[] {
  if (!canManageTeam(me)) return [];
  if (me === "Owner") return ROLES;
  return target === "Owner" ? [] : ROLES.filter((r) => r !== "Owner");
}

export function canRemove(me: AppRole | null | undefined, target: AppRole, ownerCount: number, isSelf: boolean): boolean {
  if (target === "Owner" && ownerCount <= 1) return false;
  if (isSelf) return true; // leaving is allowed unless last owner (checked above)
  if (!canManageTeam(me)) return false;
  return me === "Owner" || target !== "Owner";
}

export const INVITE_PATH = "/convite";

export function buildInviteLink(origin: string, token: string): string {
  const url = new URL(INVITE_PATH, origin);
  url.searchParams.set("token", token);
  return url.toString();
}

export type InviteRow = { id: string; email: string; role: AppRole; expires_at: string; accepted_at: string | null; revoked_at: string | null; created_at: string };
export type InviteState = "pendente" | "aceito" | "cancelado" | "expirado";
export const INVITE_STATE_LABEL: Record<InviteState, string> = { pendente: "Aguardando", aceito: "Aceito", cancelado: "Cancelado", expirado: "Expirado" };

export function inviteState(i: Pick<InviteRow, "expires_at" | "accepted_at" | "revoked_at">, now = Date.now()): InviteState {
  if (i.accepted_at) return "aceito";
  if (i.revoked_at) return "cancelado";
  if (Date.parse(i.expires_at) <= now) return "expirado";
  return "pendente";
}

export function validateInvite(email: string, role: AppRole): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "E-mail inválido.";
  if (!INVITABLE_ROLES.includes(role)) return "Convite não pode dar o papel de Dono.";
  return null;
}

export function teamErrorMessage(error: unknown): string {
  const msg = (error as { message?: string } | null)?.message ?? "";
  if (msg.includes("last_owner_required")) return "A organização precisa ter pelo menos um Dono.";
  if (msg.includes("only_owner_can_manage_owners")) return "Só um Dono pode dar, mudar ou tirar o papel de Dono.";
  if (msg.includes("owner_not_invitable")) return "Convite não pode dar o papel de Dono.";
  if (msg.includes("invalid_email")) return "E-mail inválido.";
  if (msg.includes("invite_email_mismatch")) return "Este convite é para outro e-mail. Entre com a conta do e-mail convidado.";
  if (msg.includes("invite_expired")) return "Este convite expirou. Peça um novo.";
  if (msg.includes("invite_revoked")) return "Este convite foi cancelado.";
  if (msg.includes("invite_already_used")) return "Este convite já foi usado.";
  if (msg.includes("invite_not_found")) return "Convite não encontrado. Confira o link.";
  if (msg.includes("not_authenticated")) return "Entre na sua conta para aceitar o convite.";
  if (msg.includes("row-level security") || (error as { code?: string } | null)?.code === "42501") return "Só Donos e Administradores podem fazer isso.";
  return "Não foi possível concluir. Tente de novo.";
}
