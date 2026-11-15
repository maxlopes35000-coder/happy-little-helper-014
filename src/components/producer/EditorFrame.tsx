import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export function EditorFrame({ embedded, children }: { embedded?: boolean; children: ReactNode }) {
  return embedded ? <div className="producer-editor">{children}</div> : <AppShell>{children}</AppShell>;
}