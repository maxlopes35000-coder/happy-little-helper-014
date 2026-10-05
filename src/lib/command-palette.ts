import { navigationRegistry } from "@/config/navigation-registry";

export type Command = { id: string; label: string; group: string; to?: string; action?: "dashboard_customize" | "refresh" | "clear_filters" };

const navigationCommands: Command[] = navigationRegistry.flatMap((item) => {
  const entries: Command[] = [];
  if (item.to) entries.push({ id: item.id, label: item.label, group: item.group, to: item.to });
  for (const tab of item.tabs ?? []) {
    if (tab.to) entries.push({ id: `${item.id}:${tab.id}`, label: `${item.label} / ${tab.label}`, group: item.group, to: tab.to });
  }
  return entries;
});

export const commands: Command[] = [
  ...navigationCommands,
  { id: "action:dashboard-customize", label: "Personalizar Visão Geral", group: "Ações", to: "/dashboard", action: "dashboard_customize" },
  { id: "action:refresh", label: "Atualizar dados da tela", group: "Ações", action: "refresh" },
  { id: "action:clear-filters", label: "Limpar filtros persistidos", group: "Ações", action: "clear_filters" },
];
