import { navigationRegistry } from "@/config/navigation-registry";

export type Command = { id: string; label: string; group: string; to: string };

export const commands: Command[] = navigationRegistry.flatMap((item) => {
  const entries: Command[] = [];
  if (item.to) entries.push({ id: item.id, label: item.label, group: item.group, to: item.to });
  for (const tab of item.tabs ?? []) {
    if (tab.to) entries.push({ id: `${item.id}:${tab.id}`, label: `${item.label} / ${tab.label}`, group: item.group, to: tab.to });
  }
  return entries;
});
