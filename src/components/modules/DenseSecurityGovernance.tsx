import { KeyRound, LockKeyhole, ShieldCheck, UserCog } from "lucide-react";

const checks = [
  ["Sessão e autenticação","Acesso protegido pela sessão autenticada."],
  ["Isolamento de projeto","Dados e operações respeitam o contexto do projeto."],
  ["RLS","Políticas de banco fazem parte da camada de persistência."],
  ["Segredos","Tokens e credenciais de providers ficam fora do cliente."],
  ["Ações externas","Mutações críticas exigem confirmação e guardrails."],
  ["Auditoria","Operações críticas geram registros seguros quando implementadas."],
];

export function DenseSecurityGovernance() {
 return <section className="mt-6 grid gap-3 xl:grid-cols-[1.2fr_.8fr]">
  <article className="ninja-cyber-panel rounded-xl p-5"><div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA SHIELD</p><h2 className="mt-1 text-sm font-semibold text-white">Governança de segurança</h2></div><ShieldCheck size={18} className="text-red-300"/></div>
   <div className="mt-5 grid gap-2 sm:grid-cols-2">{checks.map(([name,detail],i)=><div key={name} className="rounded-lg border border-white/7 bg-black/20 p-3"><div className="flex items-center gap-2"><span className="font-mono text-[7px] text-slate-700">0{i+1}</span><span className="text-[10px] text-slate-200">{name}</span></div><p className="mt-2 text-[8px] leading-4 text-slate-600">{detail}</p></div>)}</div>
  </article>
  <article className="ninja-cyber-panel rounded-xl p-5"><p className="font-mono text-[8px] tracking-[.2em] text-red-300">CONTROLE DE ACESSO</p><h2 className="mt-1 text-sm font-semibold text-white">Papéis e ações</h2><div className="mt-5 space-y-2">{[["OWNER","Administração total"],["ADMIN","Configuração e segurança"],["MANAGER","Operação e automação"],["OPERATOR","Execução operacional"]].map(([role,desc])=><div key={role} className="flex items-center gap-3 rounded-lg border border-white/7 p-3"><UserCog size={14} className="text-red-300"/><div><p className="font-mono text-[8px] text-slate-300">{role}</p><p className="text-[8px] text-slate-700">{desc}</p></div></div>)}</div><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-lg border border-white/7 p-3"><KeyRound size={14} className="text-red-300"/><p className="mt-2 text-[8px] text-slate-600">SEGREDOS</p><p className="mt-1 text-[9px] text-white">SERVER-SIDE</p></div><div className="rounded-lg border border-white/7 p-3"><LockKeyhole size={14} className="text-red-300"/><p className="mt-2 text-[8px] text-slate-600">AÇÕES</p><p className="mt-1 text-[9px] text-white">GUARDRAIL</p></div></div></article>
 </section>;
}