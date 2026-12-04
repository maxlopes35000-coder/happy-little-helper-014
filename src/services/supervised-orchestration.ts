/** Planejamento multiagente supervisionado. Registra intenção e aprovações locais; não executa agentes nem altera código. */
export type OrchestrationStatus="rascunho"|"aguardando_aprovacao"|"aprovada"|"em_execucao"|"concluida"|"bloqueada";
export type OrchestrationStep={id:string;title:string;done:boolean};
export type OrchestrationEvent={at:string;action:string;detail:string};
export type OrchestrationTask={id:string;title:string;objective:string;role:string;status:OrchestrationStatus;steps:OrchestrationStep[];createdAt:string;updatedAt:string;history:OrchestrationEvent[]};
export type OrchestrationState={version:1;tasks:OrchestrationTask[]};
export const ORCHESTRATION_STORAGE_KEY="ninja-orchestration:v1";
export const EMPTY_ORCHESTRATION_STATE:OrchestrationState={version:1,tasks:[]};
const STATUSES=new Set<OrchestrationStatus>(["rascunho","aguardando_aprovacao","aprovada","em_execucao","concluida","bloqueada"]);
function cleanText(value:unknown,max:number){return typeof value==="string"?value.trim().slice(0,max):"";}
export function parseOrchestrationState(raw:string|null):OrchestrationState{
 if(!raw)return {version:1,tasks:[]};
 try{
  const value=JSON.parse(raw) as Partial<OrchestrationState>;
  if(value.version!==1||!Array.isArray(value.tasks))return {version:1,tasks:[]};
  const tasks=value.tasks.filter((t):t is OrchestrationTask=>!!t&&typeof t==="object"&&typeof t.id==="string"&&typeof t.createdAt==="string"&&typeof t.updatedAt==="string"&&STATUSES.has(t.status)&&Array.isArray(t.steps)&&Array.isArray(t.history))
   .map(t=>({id:cleanText(t.id,80),title:cleanText(t.title,120),objective:cleanText(t.objective,600),role:cleanText(t.role,60),status:t.status,createdAt:t.createdAt,updatedAt:t.updatedAt,
    steps:t.steps.filter(s=>s&&typeof s.id==="string"&&typeof s.done==="boolean").map(s=>({id:cleanText(s.id,80),title:cleanText(s.title,180),done:s.done})).filter(s=>s.id&&s.title),
    history:t.history.filter(e=>e&&typeof e.at==="string").slice(-100).map(e=>({at:e.at,action:cleanText(e.action,60),detail:cleanText(e.detail,240)}))}))
   .filter(t=>t.id&&t.title&&t.objective);
  return {version:1,tasks};
 }catch{return {version:1,tasks:[]};}
}
function record(task:OrchestrationTask,status:OrchestrationStatus,action:string,detail:string,now:string):OrchestrationTask{
 return {...task,status,updatedAt:now,history:[...task.history,{at:now,action,detail}].slice(-100)};
}
export function createOrchestrationTask(input:{id:string;title:string;objective:string;role:string;firstStep:string;now?:string}):OrchestrationTask|null{
 const title=cleanText(input.title,120),objective=cleanText(input.objective,600),firstStep=cleanText(input.firstStep,180),now=input.now??new Date().toISOString();
 if(!input.id||!title||!objective||!firstStep)return null;
 return {id:input.id,title,objective,role:cleanText(input.role,60)||"não atribuído",status:"rascunho",steps:[{id:input.id+"-step-1",title:firstStep,done:false}],createdAt:now,updatedAt:now,history:[{at:now,action:"criada",detail:"Tarefa criada como rascunho; nenhum agente foi executado."}]};
}
export function addOrchestrationStep(task:OrchestrationTask,id:string,title:string,now=new Date().toISOString()):OrchestrationTask{
 const text=cleanText(title,180);if(task.status!=="rascunho"||!text||task.steps.some(s=>s.id===id))return task;
 return {...task,steps:[...task.steps,{id,title:text,done:false}],updatedAt:now,history:[...task.history,{at:now,action:"etapa_adicionada",detail:text}].slice(-100)};
}
export function submitOrchestrationForApproval(task:OrchestrationTask,now=new Date().toISOString()):OrchestrationTask{
 if(task.status!=="rascunho"||task.steps.length===0)return task;
 return record(task,"aguardando_aprovacao","enviada_para_aprovacao","Aguardando aprovação explícita do dono.",now);
}
export function approveOrchestrationTask(task:OrchestrationTask,now=new Date().toISOString()):OrchestrationTask{
 if(task.status!=="aguardando_aprovacao")return task;
 return record(task,"aprovada","aprovada","Aprovação registrada; execução continua desativada nesta versão.",now);
}
export function startOrchestrationTask(task:OrchestrationTask,now=new Date().toISOString()):OrchestrationTask{
 if(task.status!=="aprovada")return task;
 return record(task,"em_execucao","iniciada_manual","Quadro iniciado manualmente; nenhum agente ou ferramenta externa foi chamado.",now);
}
export function toggleOrchestrationStep(task:OrchestrationTask,stepId:string,now=new Date().toISOString()):OrchestrationTask{
 if(task.status!=="em_execucao")return task;
 const steps=task.steps.map(s=>s.id===stepId?{...s,done:!s.done}:s);
 if(steps.every(s=>s.done)===task.steps.every(s=>s.done))return task;
 return {...task,steps,updatedAt:now,history:[...task.history,{at:now,action:"etapa_atualizada",detail:task.steps.find(s=>s.id===stepId)?.title??stepId}].slice(-100)};
}
export function completeOrchestrationTask(task:OrchestrationTask,now=new Date().toISOString()):OrchestrationTask{
 if(task.status!=="em_execucao"||task.steps.length===0||!task.steps.every(s=>s.done))return task;
 return record(task,"concluida","concluida_manual","Concluída manualmente pelo dono; não representa execução automática de agentes.",now);
}
export function blockOrchestrationTask(task:OrchestrationTask,reason:string,now=new Date().toISOString()):OrchestrationTask{
 if(task.status==="concluida"||task.status==="bloqueada")return task;
 const detail=cleanText(reason,240);if(!detail)return task;
 return record(task,"bloqueada","bloqueada",detail,now);
}
export function upsertOrchestrationTask(state:OrchestrationState,task:OrchestrationTask):OrchestrationState{
 return {version:1,tasks:[task,...state.tasks.filter(t=>t.id!==task.id)].slice(0,100)};
}