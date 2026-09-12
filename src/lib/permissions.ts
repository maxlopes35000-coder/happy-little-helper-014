import type { Role } from "./domain";

export type Permission =
  | "view_dashboard"
  | "manage_products"
  | "manage_orders"
  | "manage_campaigns"
  | "manage_integrations"
  | "manage_api_keys"
  | "manage_users"
  | "view_finance"
  | "manage_automation"
  | "manage_security"
  | "manage_infrastructure";

const matrix: Record<Permission, Role[]> = {
  view_dashboard: ["Owner", "Admin", "Manager", "Analyst", "Operator", "Viewer"],
  manage_products: ["Owner", "Admin", "Manager", "Operator"],
  manage_orders: ["Owner", "Admin", "Manager", "Operator"],
  manage_campaigns: ["Owner", "Admin", "Manager", "Operator"],
  manage_integrations: ["Owner", "Admin"],
  manage_api_keys: ["Owner", "Admin"],
  manage_users: ["Owner", "Admin"],
  view_finance: ["Owner", "Admin", "Manager", "Analyst"],
  manage_automation: ["Owner", "Admin", "Manager", "Operator"],
  manage_security: ["Owner", "Admin"],
  manage_infrastructure: ["Owner", "Admin"],
};

export function can(role: Role, permission: Permission) {
  return matrix[permission].includes(role);
}

export function requirePermission(role: Role, permission: Permission) {
  if (!can(role, permission)) {
    throw new Error(`Forbidden: missing permission "${permission}"`);
  }
}
