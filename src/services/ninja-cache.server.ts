import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type RecordResult = { data: Record<string, unknown> | null; error: { message?: string } | null };
type Query = PromiseLike<{data:unknown;error:{message?:string}|null}> & {
  select: (...args: unknown[]) => Query; insert: (value:unknown) => Query; update:(value:unknown)=>Query;
  eq:(column:string,value:unknown)=>Query; delete:()=>Query; maybeSingle:()=>Promise<RecordResult>; single:()=>Promise<RecordResult>;
};
type Db={from:(table:string)=>Query};
const db=supabaseAdmin as unknown as Db;

export function cacheKey(value:unknown){return createHash("sha256").update(JSON.stringify(value),"utf8").digest("hex");}

export async function getNinjaCache<T>(scopeKey:string,namespace:string,key:string):Promise<T|null>{
  const {data,error}=await db.from("ninja_cache").select("value,expires_at").eq("scope_key",scopeKey).eq("namespace",namespace).eq("cache_key",key).maybeSingle();
  if(error || !data) return null;
  if(new Date(String(data.expires_at)).getTime()<=Date.now()){
    await db.from("ninja_cache").delete().eq("scope_key",scopeKey).eq("namespace",namespace).eq("cache_key",key);
    return null;
  }
  return data.value as T;
}

export async function setNinjaCache(input:{scopeKey:string;namespace:string;key:string;value:unknown;ttlSeconds:number;sourceUpdatedAt?:string|null}){
  const expiresAt=new Date(Date.now()+Math.max(1,input.ttlSeconds)*1000).toISOString();
  const {error}=await db.from("ninja_cache").insert({
    scope_key:input.scopeKey,namespace:input.namespace,cache_key:input.key,value:input.value,
    expires_at:expiresAt,source_updated_at:input.sourceUpdatedAt??null,updated_at:new Date().toISOString()
  });
  if(error && /duplicate|unique/i.test(error.message??"")){
    const update=await db.from("ninja_cache").update({value:input.value,expires_at:expiresAt,source_updated_at:input.sourceUpdatedAt??null,updated_at:new Date().toISOString()}).eq("scope_key",input.scopeKey).eq("namespace",input.namespace).eq("cache_key",input.key);
    if(update.error) throw new Error(update.error.message??"cache_update_failed");
    return;
  }
  if(error) throw new Error(error.message??"cache_insert_failed");
}
