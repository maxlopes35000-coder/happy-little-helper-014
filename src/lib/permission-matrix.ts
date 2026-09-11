import type { NinjaRole } from "./domain-contracts";

export type NinjaPermission =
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

const matrix: Record<NinjaPermission, NinjaRole[]> = {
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

export const canAccess = (role: NinjaRole, permission: NinjaPermission) =>
  matrix[permission].includes(role);
