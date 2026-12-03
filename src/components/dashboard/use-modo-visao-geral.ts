import { useState } from "react";

/** Always opens on the dense panel (no scroll story in the way); the 3D story is opt-in per visit. */
export function useModoVisaoGeral(): [modo: "historia" | "denso", setModo: (m: "historia" | "denso") => void] {
  const [modo, setModoState] = useState<"historia" | "denso">("denso");
  return [modo, setModoState];
}
