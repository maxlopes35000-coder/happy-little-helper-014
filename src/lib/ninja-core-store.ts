export type Role="Owner"|"Admin"|"Manager"|"Analyst"|"Operator"|"Viewer";
export type Organization={id:string;name:string;createdAt:string};
export type Workspace={id:string;organizationId:string;name:string};
export type Project={id:string;workspaceId:string;name:string};
export type CoreState={organizations:Organization[];workspaces:Workspace[];projects:Project[]};
const key="ninja-promax-core-v1";
const fallback:CoreState={organizations:[{id:"org-ninja",name:"NINJA Organization",createdAt:new Date().toISOString()}],workspaces:[{id:"ws-command",organizationId:"org-ninja",name:"Command Workspace"}],projects:[{id:"project-ninja",workspaceId:"ws-command",name:"NINJA PROMAX"}]};
export function loadCore():CoreState{if(typeof window==="undefined")return fallback;try{return JSON.parse(localStorage.getItem(key)||"null")||fallback}catch{return fallback}}
export function saveCore(state:CoreState){localStorage.setItem(key,JSON.stringify(state))}
export function createId(prefix:string){return prefix+"-"+crypto.randomUUID().slice(0,8)}
