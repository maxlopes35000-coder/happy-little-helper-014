/** Pure: which 3D environment each section gets and how the camera follows scroll. */
export type EnvKind = "hangar" | "tunel" | "pilares" | "grade" | "forja";
export interface SectionEnv { kind: EnvKind; blades: number; turbines: number; }
const MAP: Record<string, EnvKind> = {
  radar: "grade", "global-intelligence": "grade", fabrica: "forja", creator: "forja", produtora: "forja",
  "conversa-ia": "tunel", promax: "tunel", vendas: "pilares", crm: "pilares", funis: "pilares", afiliados: "pilares",
};
export function sectionEnv(moduleId?: string): SectionEnv {
  const kind = (moduleId && MAP[moduleId]) || "hangar";
  const blades = kind === "forja" ? 14 : kind === "tunel" ? 10 : 12;
  const turbines = kind === "hangar" ? 4 : kind === "grade" ? 2 : 3;
  return { kind, blades, turbines };
}
/** Camera path: starts wide, dollies in and orbits ~35° as the page scrolls. */
export function scrollCamera(progress: number) {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const angle = p * 0.6;
  return { orbit: angle, height: 0.7 + p * 1.4, zoom: 1 - p * 0.28 };
}
