export type NinjaDataLabel="OBSERVADO"|"ESTIMADO"|"DEMONSTRAÇÃO";
export type NinjaScoreInput={revenueCents:number;spendCents:number;roas:number;conversionRate:number;refundRate:number;events:number;updatedAt?:string|null;periodLabel:string};
export type NinjaScoreFactor={key:string;label:string;weight:number;value:number;source:string;period:string;labelKind:NinjaDataLabel};
export function buildNinjaScore(i:NinjaScoreInput){const factors:NinjaScoreFactor[]=[
{key:"roas",label:"ROAS",weight:.30,value:Math.min(100,Math.max(0,i.roas*50)),source:"campaigns + orders",period:i.periodLabel,labelKind:"OBSERVADO"},
{key:"conversion",label:"Taxa de conversão",weight:.25,value:Math.min(100,Math.max(0,i.conversionRate*10)),source:"tracking_events",period:i.periodLabel,labelKind:"OBSERVADO"},
{key:"refund",label:"Taxa de reembolso",weight:.15,value:Math.max(0,100-i.refundRate*2),source:"orders",period:i.periodLabel,labelKind:"OBSERVADO"},
{key:"tracking",label:"Cobertura de eventos",weight:.15,value:i.events>0?100:0,source:"tracking_events",period:i.periodLabel,labelKind:"OBSERVADO"},
{key:"efficiency",label:"Eficiência de mídia",weight:.15,value:i.spendCents>0?Math.min(100,Math.max(0,(i.revenueCents/i.spendCents)*50)):0,source:"campaigns + orders",period:i.periodLabel,labelKind:"OBSERVADO"}];
const score=Math.round(factors.reduce((s,f)=>s+f.value*f.weight,0));return{score,factors,formula:"Score = Σ(fator normalizado × peso). Pesos: ROAS 30%, conversão 25%, reembolso 15%, tracking 15%, eficiência 15%.",label:i.revenueCents||i.spendCents||i.events?"OBSERVADO":"SEM BASE"};
}
export type IntelligenceEvidence={metric:string;value:number|string;period:string;source:string;label:NinjaDataLabel;updatedAt:string|null};
export function buildIntelligenceDiagnostic(e: IntelligenceEvidence){return{evidence:e,cause:e.value===0?"Ausência ou baixa evidência na métrica observada":"Sinal observado requer investigação contextual",action:"Investigar a causa antes de alterar orçamento ou publicar mudanças",impact:"Impacto esperado não é garantido; deve ser validado no período seguinte."};}
const SECRET_PATTERNS=[/sk-[A-Za-z0-9_-]+/gi,/Bearer\s+[A-Za-z0-9._-]+/gi,/api[_-]?key\s*[:=]\s*\S+/gi,/password\s*[:=]\s*\S+/gi,/cvv\s*[:=]\s*\S+/gi,/\b\d{13,19}\b/g];
export function sanitizePrompt(input:unknown){let s=typeof input==="string"?input:JSON.stringify(input??"");for(const p of SECRET_PATTERNS)s=s.replace(p,"[REDACTED]");return s.slice(0,12000);}
export const AI_TOOL_ALLOWLIST=["read_metrics","read_campaigns","read_orders","read_tracking","generate_recommendation","explain_score"] as const;
export type AiToolName=typeof AI_TOOL_ALLOWLIST[number];
export function assertAiToolAllowed(tool:string):tool is AiToolName{return (AI_TOOL_ALLOWLIST as readonly string[]).includes(tool);}
export function canAutopilot(moduleKey:string,config:Record<string,boolean>){return config[moduleKey]===true;}
export function aiCostStatus(costCents:number,budgetCents:number,thresholdPercent:number){if(budgetCents<=0)return{status:"UNCONFIGURED" as const,percent:0};const percent=(costCents/budgetCents)*100;return{status:percent>=100?"BLOCKED" as const:percent>=thresholdPercent?"WARNING" as const:"OK" as const,percent};}

export type AiToolCallDecision={allowed:boolean;reason:string};
export function authorizeAiToolCall(tool:string):AiToolCallDecision{return assertAiToolAllowed(tool)?{allowed:true,reason:"tool_allowlisted"}:{allowed:false,reason:"tool_not_allowlisted"};}
export function guardPromptSafety(prompt:unknown){const sanitized=sanitizePrompt(prompt);return{sanitized,blockedSecrets:sanitized.includes("[REDACTED]")};}
