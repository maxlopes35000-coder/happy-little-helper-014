import type { EcoStatus } from "@/services/developer-ecosystem";

export const ECO_TONE: Record<EcoStatus, string> = {
  verde: "border-emerald-400/40 text-emerald-300 bg-emerald-400/5",
  amarelo: "border-amber-400/40 text-amber-200 bg-amber-400/5",
  vermelho: "border-[#FF4D4D]/50 text-[#FF8A8A] bg-[#FF4D4D]/5",
  cinza: "border-white/15 text-slate-400 bg-white/[.02]",
};
export const ECO_LED: Record<EcoStatus, string> = { verde: "bg-emerald-400", amarelo: "bg-amber-400", vermelho: "bg-[#FF4D4D]", cinza: "bg-slate-500" };
