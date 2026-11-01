import { navigationRegistry, moduleHref, tabHref, tabStatus } from "@/config/navigation-registry";

export type Command = { id: string; label: string; group: string; to?: string; search?: Record<string, string>; soon?: boolean; action?: "dashboard_customize" | "refresh" | "clear_filters" };

const navigationCommands: Command[] = navigationRegistry.flatMap((item) => {
  const entries: Command[] = [{ id: item.id, label: item.label, group: item.group, to: moduleHref(item), soon: item.status === "soon" }];
  for (const tab of item.tabs ?? []) {
    entries.push({ id: `${item.id}:${tab.id}`, label: `${item.label} / ${tab.label}`, group: item.group, to: tabHref(item, tab), soon: tabStatus(item, tab) === "soon" });
  }
  return entries;
});

export const commands: Command[] = [
  ...navigationCommands,
  { id: "action:dashboard-customize", label: "Personalizar Visão Geral", group: "Ações", to: "/dashboard", action: "dashboard_customize" },
  { id: "action:refresh", label: "Atualizar dados da tela", group: "Ações", action: "refresh" },
  { id: "action:clear-filters", label: "Limpar filtros persistidos", group: "Ações", action: "clear_filters" },
  { id: "action:capabilities", label: "Ver todas as funções da plataforma", group: "Ações", to: "/capacidades" },
];
