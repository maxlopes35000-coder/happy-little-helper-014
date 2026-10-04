import type { PluginCapability } from "@/config/plugins";
export type PluginContext={projectId:string;pluginId:string;permissions:readonly PluginCapability[];auditContext:{actorUserId:string;requestId:string}};
export type PluginManifest={id:string;version:string;auth:"oauth2"|"server_secret"|"api_key";capabilities:readonly PluginCapability[]};
export interface NinjaPluginAdapter{
 manifest:PluginManifest;
 connect:(context:PluginContext)=>Promise<void>;
 health:(context:PluginContext)=>Promise<{ok:boolean;reason?:string}>;
 read:(context:PluginContext,input:unknown)=>Promise<unknown>;
 write:(context:PluginContext,input:unknown)=>Promise<unknown>;
 sync:(context:PluginContext,input:unknown)=>Promise<unknown>;
 disconnect:(context:PluginContext)=>Promise<void>;
 audit:(context:PluginContext,action:string,metadata?:Record<string,unknown>)=>Promise<void>;
}
export function assertPluginPermission(context:PluginContext,required:PluginCapability){
 if(!context.permissions.includes(required)) throw new Error("plugin_permission_denied");
}
