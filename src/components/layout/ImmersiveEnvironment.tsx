import { useShellPreferences } from "@/lib/shell-preferences";

/**
 * Fundo operacional do app: 100% CSS (malha tecnica + varredura de radar + aneis).
 * Sem canvas, sem WebGL e sem animacao 3D de fundo — leve em qualquer aparelho.
 */
export function ImmersiveEnvironment({ moduleId }: { moduleId?: string | undefined; pathname: string }) {
  const { effects } = useShellPreferences();
  const visible = effects !== "off";
  return (
    <div
      data-core-mode="ambient"
      data-core-module={moduleId}
      className="ninja-immersive-environment fixed inset-0 pointer-events-none"
      aria-hidden="true"
    >
      {visible && <div className="shadow-core-fallback"><i /><i /><i /></div>}
    </div>
  );
}
