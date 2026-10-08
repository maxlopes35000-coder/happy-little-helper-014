import { PLUGINS, type PluginCapability } from "@/config/plugins";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { verifyOpenAICredential } from "@/services/openai-credential.server";
export type PluginReadiness = {
  id:string; status:"connected"|"not_connected"|"error"|"soon"; source:"integration_connections"|"registry"|"server_environment";
  connectionId?:string; accountName?:string|undefined; grantedPermissions:PluginCapability[]; grantedScopes:string[];
  lastError?:string|undefined; lastSyncAt?:string|undefined;
};
export async function getStoredPermissions(projectId:string,pluginId:string,fallback:readonly PluginCapability[]):Promise<PluginCapability[]>{
  const {data}=await supabaseAdmin.from("plugin_permissions").select("permissions").eq("project_id",projectId).eq("plugin_id",pluginId).maybeSingle();
  const permissions=Array.isArray(data?.permissions)?data.permissions.map(String):[];
  return permissions.length?permissions.filter((v):v is PluginCapability=>["read","write","sync","webhook"].includes(v)):[...fallback];
}
export async function getPluginReadiness(projectId:string):Promise<PluginReadiness[]>{
  const result=new Map<string,PluginReadiness>(PLUGINS.map((p)=>[p.id,{id:p.id,status:"not_connected",source:"registry",grantedPermissions:[...p.defaultPermissions],grantedScopes:[]}]));
  const {data,error}=await supabaseAdmin.from("integration_connections").select("id,provider_id,account_name,status,scopes,last_error,last_sync_at").eq("project_id",projectId).order("updated_at",{ascending:false});
  if(error) throw error;
  for(const connection of data??[]){
    const plugin=PLUGINS.find((p)=>p.providerId===String(connection.provider_id));
    if(!plugin || result.get(plugin.id)?.source==="integration_connections") continue;
    const permissions=await getStoredPermissions(projectId,plugin.id,plugin.defaultPermissions);
    result.set(plugin.id,{id:plugin.id,status:connection.status==="connected"?"connected":["error","expired"].includes(String(connection.status))?"error":"not_connected",source:"integration_connections",connectionId:String(connection.id),accountName:typeof connection.account_name==="string"?connection.account_name:undefined,grantedPermissions:permissions,grantedScopes:Array.isArray(connection.scopes)?connection.scopes.map(String):[],lastError:typeof connection.last_error==="string"?connection.last_error.slice(0,240):undefined,lastSyncAt:typeof connection.last_sync_at==="string"?connection.last_sync_at:undefined});
  }
  const openai=result.get("openai-api");
  if(openai && openai.status!=="connected"){
    const check=await verifyOpenAICredential();
    if(check.configured){
      const plugin=PLUGINS.find((p)=>p.id==="openai-api")!;
      const permissions=await getStoredPermissions(projectId,plugin.id,plugin.defaultPermissions);
      result.set("openai-api",{...openai,status:check.verified?"connected":"error",source:"server_environment",accountName:check.verified?`Credencial do servidor (OPENAI_API_KEY_2)${check.modelCount!==undefined?` · ${check.modelCount} modelos disponíveis`:""}`:undefined,grantedPermissions:permissions,lastError:check.error,lastSyncAt:check.checkedAt});
    }
  }
  return [...result.values()];
}
