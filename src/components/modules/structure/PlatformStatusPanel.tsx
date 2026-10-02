import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function PlatformStatusPanel({ organizationId }: { organizationId?: string }) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => { let active = true; (async () => { const { data: userData } = await supabase.auth.getUser(); if (!userData.user || !organizationId) { if (active) setAllowed(false); return; } const { data } = await supabase.from("organization_members").select("role").eq("organization_id", organizationId).eq("user_id", userData.user.id).maybeSingle(); if (active) setAllowed(Boolean(data && ["Owner","Admin"].includes(String(data.role)))); })(); return () => { active = false; }; }, [organizationId]);
  if (allowed !== true) return null;
  return <section className="ninja-cyber-panel rounded-xl p-4">
    <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">ZONA AVANÇADA</p><h2 className="mt-1 text-sm font-semibold text-white">Status da plataforma</h2></div><ShieldCheck size={16} className="text-red-300"/></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{[["REQUISIÇÕES/S","—","TELEMETRIA NÃO INSTRUMENTADA"],["TAXA DE ERRO","—","SEM FONTE"],["LATÊNCIA","—","SEM FONTE"],["DISPONIBILIDADE","—","SEM FONTE"]].map(([label,value,state])=><div key={label} className="rounded-lg border border-white/7 bg-black/20 p-3"><p className="font-mono text-[7px] text-slate-600">{label}</p><p className="mt-2 text-xl text-white">{value}</p><p className="mt-1 text-[7px] text-slate-700">{state}</p></div>)}</div>
    <div className="mt-4 rounded-lg border border-dashed border-white/8 bg-black/15 p-3 text-[8px] leading-4 text-slate-600">Este painel não fabrica telemetria. Quando a instrumentação do próprio sistema fornecer esses sinais, os valores poderão ser exibidos aqui.</div>
  </section>;
}
