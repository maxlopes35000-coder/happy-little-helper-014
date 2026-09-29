import { navigationRegistry } from "@/config/navigation-registry";

export type Command = { id: string; label: string; group: string; to?: string };

export const commands: Command[] = navigationRegistry.flatMap((item) => [
  { id: item.id, label: item.label, group: item.group, to: item.to },
  ...(item.tabs ?? []).map((tab) => ({
    id: `${item.id}:${tab.id}`,
    label: `${item.label} / ${tab.label}`,
    group: item.group,
    to: tab.to,
  })),
]).filter((command) => Boolean(command.to));
