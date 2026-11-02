import { getStoredAccessToken } from "@/services/integration-accounts.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const ORGANIC_VIAS = ["search_seo","merchant_shopping","youtube_video","maps_local"] as const;
export type OrganicVia = typeof ORGANIC_VIAS[number];
export type OrganicStatus = "aguardando"|"processando"|"sucesso"|"erro";

type Query = PromiseLike<{ data: unknown; error: { message?: string } | null }> & {
  eq: (column:string,value:unknown)=>Query;
  lte: (column:string,value:unknown)=>Query;
  order: (column:string,options?:{ascending?:boolean})=>Query;
  limit: (value:number)=>Query;
  select: (...args:unknown[])=>Query;
  insert: (value:unknown)=>Query;
  update: (value:unknown)=>Query;
  maybeSingle: ()=>Promise<{data:Record<string,unknown>|null;error:{message?:string}|null}>;
  single: ()=>Promise<{data:Record<string,unknown>|null;error:{message?:string}|null}>;
};
type Db = { from:(table:string)=>Query };
const db = supabaseAdmin as unknown as Db;
const MAX_ATTEMPTS = Math.max(1, Number(process.env.NINJA_ORGANIC_MAX_ATTEMPTS ?? 4));

function safeMessage(error: unknown) {
  return (error instanceof Error ? error.message : "falha_na_publicacao").replace(/Bearer\s+[^\s]+/gi, "Bearer [redigido]").slice(0, 500);
}
function isRetryable(message: string) {
  return /429|408|409|425|500|502|503|504|timeout|temporar/i.test(message);
}
function requiredString(value: unknown, field: string) {
  if (typeof value !== "string" || !value.trim()) throw new Error(field + "_obrigatorio");
  return value.trim();
}
function httpsUrl(value: unknown, field: string) {
  const url = new URL(requiredString(value, field));
  if (url.protocol !== "https:") throw new Error(field + "_deve_usar_https");
  return url.toString();
}
function jsonRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
async function googleFetch(token: string, url: string, init: RequestInit = {}) {
  const response = await fetch(url, { ...init, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const text = await response.text();
  const body = (() => { try { return JSON.parse(text); } catch { return { raw: text.slice(0, 1000) }; } })();
  if (!response.ok) { const apiError = jsonRecord(jsonRecord(body).error); throw new Error("google_api_" + response.status + ":" + String(apiError.message ?? "request_failed").slice(0, 220)); }
  return body;
}

async function publishSearchSeo(token: string, payload: Record<string, unknown>) {
  const siteUrl = requiredString(payload.siteUrl, "siteUrl");
  const sitemapUrl = httpsUrl(payload.sitemapUrl, "sitemapUrl");
  const site = encodeURIComponent(siteUrl);
  const sitemap = encodeURIComponent(sitemapUrl);
  await googleFetch(token, `https://www.googleapis.com/webmasters/v3/sites/${site}/sitemaps/${sitemap}`, { method: "PUT", body: "{}" });
  const targetUrl = typeof payload.url === "string" ? payload.url : null;
  let indexing: "solicitada"|"nao_aplicavel" = "nao_aplicavel";
  if (targetUrl && ["JobPosting","BroadcastEvent"].includes(String(payload.contentType))) {
    await googleFetch(token, "https://indexing.googleapis.com/v3/urlNotifications:publish", { method: "POST", body: JSON.stringify({ url: httpsUrl(targetUrl, "url"), type: "URL_UPDATED" }) });
    indexing = "solicitada";
  }
  return { resourceId: sitemapUrl, indexing };
}

async function publishMerchant(token: string, payload: Record<string, unknown>) {
  const accountId = requiredString(payload.accountId, "accountId").replace(/[^0-9]/g, "");
  const dataSourceId = requiredString(payload.dataSourceId, "dataSourceId");
  const offerId = requiredString(payload.offerId, "offerId");
  const contentLanguage = requiredString(payload.contentLanguage ?? "pt", "contentLanguage");
  const feedLabel = requiredString(payload.feedLabel ?? "BR", "feedLabel");
  const attrs = jsonRecord(payload.productAttributes);
  const body = { offerId, contentLanguage, feedLabel, productAttributes: attrs };
  const result = jsonRecord(await googleFetch(token, `https://merchantapi.googleapis.com/products/v1/accounts/${accountId}/productInputs:insert?dataSource=${encodeURIComponent(`accounts/${accountId}/dataSources/${dataSourceId}`)}`, { method: "POST", body: JSON.stringify(body) }));
  return { resourceId: String(result.product ?? result.name ?? "") };
}

async function publishYoutube(token: string, payload: Record<string, unknown>) {
  const videoUrl = httpsUrl(payload.videoUrl, "videoUrl");
  const source = await fetch(videoUrl);
  if (!source.ok) throw new Error("video_fetch_" + source.status);
  const contentType = source.headers.get("content-type") ?? "video/mp4";
  if (!contentType.startsWith("video/") && contentType !== "application/octet-stream") throw new Error("video_url_invalida");
  const bytes = await source.arrayBuffer();
  const maxBytes = 256 * 1024 * 1024 * 1024;
  if (bytes.byteLength > maxBytes) throw new Error("video_excede_limite");
  const metadata = { snippet: { title: requiredString(payload.title, "title"), description: String(payload.description ?? ""), categoryId: String(payload.categoryId ?? "22"), tags: Array.isArray(payload.tags) ? payload.tags.filter((v): v is string => typeof v === "string").slice(0, 30) : undefined }, status: { privacyStatus: String(payload.privacyStatus ?? "private") } };
  const boundary = "ninja_" + crypto.randomUUID().replaceAll("-", "");
  const encoder = new TextEncoder();
  const head = encoder.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`);
  const tail = encoder.encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(head.byteLength + bytes.byteLength + tail.byteLength);
  body.set(head); body.set(new Uint8Array(bytes), head.byteLength); body.set(tail, head.byteLength + bytes.byteLength);
  const response = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?part=snippet,status&uploadType=multipart", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": `multipart/related; boundary=${boundary}` }, body });
  const text = await response.text();
  const result = (() => { try { return JSON.parse(text); } catch { return {}; } })();
  if (!response.ok) { const apiError = jsonRecord(jsonRecord(result).error); throw new Error("youtube_api_" + response.status + ":" + String(apiError.message ?? "upload_failed").slice(0, 220)); }
  return { resourceId: String(jsonRecord(result).id ?? "") };
}

async function publishMapsLocal(token: string, payload: Record<string, unknown>) {
  if (!payload.hasLocalAddress) throw new Error("maps_local_exige_endereco");
  const accountId = requiredString(payload.accountId, "accountId");
  const locationId = requiredString(payload.locationId, "locationId");
  const body = jsonRecord(payload.post);
  const result = jsonRecord(await googleFetch(token, `https://mybusiness.googleapis.com/v4/accounts/${encodeURIComponent(accountId)}/locations/${encodeURIComponent(locationId)}/localPosts`, { method: "POST", body: JSON.stringify(body) }));
  return { resourceId: String(result.name ?? "") };
}

async function executeVia(via: OrganicVia, token: string, payload: Record<string, unknown>) {
  if (via === "search_seo") return publishSearchSeo(token, payload);
  if (via === "merchant_shopping") return publishMerchant(token, payload);
  if (via === "youtube_video") return publishYoutube(token, payload);
  return publishMapsLocal(token, payload);
}

async function projectForUser(projectId: string, userId: string) {
  const { data, error } = await db.from("projects").select("id,workspace_id,organization_id").eq("id", projectId).maybeSingle();
  if (error || !data) throw new Error("project_not_found");
  const { data: membership } = await db.from("organization_members").select("role").eq("organization_id", data.organization_id).eq("user_id", userId).maybeSingle();
  if (!membership) throw new Error("project_access_denied");
  return data;
}

export async function enqueueOrganicPublication(input: { projectId:string; userId:string; via:OrganicVia; connectionId:string; payload:Record<string,unknown>; scheduledFor?:string|undefined }) {
  if (!ORGANIC_VIAS.includes(input.via)) throw new Error("via_invalida");
  const project = await projectForUser(input.projectId, input.userId);
  const scheduled = input.scheduledFor ? new Date(input.scheduledFor) : new Date();
  if (Number.isNaN(scheduled.getTime())) throw new Error("agendamento_invalido");
  const { data: connection } = await db.from("integration_connections").select("id,provider_id,status,project_id").eq("id", input.connectionId).eq("project_id", input.projectId).maybeSingle();
  if (!connection || connection.status !== "connected" || connection.provider_id !== "google-organic") throw new Error("conta_google_organica_nao_conectada");
  if (input.via === "maps_local" && !jsonRecord(input.payload).hasLocalAddress) throw new Error("maps_local_exige_endereco");
  const { data, error } = await db.from("fila_publicacao_organica").insert({
    project_id: input.projectId, workspace_id: project.workspace_id, via_utilizada: input.via, conta_conectada_id: input.connectionId,
    payload_dados: input.payload, agendado_para: scheduled.toISOString(), status_atual:"aguardando", tentativas:0, criado_por:input.userId, ultima_atualizacao:new Date().toISOString(),
  }).select("id,via_utilizada,status_atual,agendado_para,tentativas").single();
  if (error || !data) throw new Error("fila_publicacao_insert_failed");
  return data;
}

export async function listOrganicQueue(projectId:string,userId:string) {
  await projectForUser(projectId,userId);
  const { data,error }=await db.from("fila_publicacao_organica").select("id,via_utilizada,status_atual,agendado_para,tentativas,log_erro,google_resource_id,ultima_atualizacao,created_at").eq("project_id",projectId).order("created_at",{ascending:false}).limit(100);
  if(error) throw new Error("fila_publicacao_read_failed");
  return (Array.isArray(data) ? data : []) as Array<Record<string, unknown>>;
}

async function claimNext() {
  const { data,error }=await db.from("fila_publicacao_organica").select("id,project_id,via_utilizada,conta_conectada_id,payload_dados,tentativas").eq("status_atual","aguardando").lte("agendado_para",new Date().toISOString()).order("agendado_para",{ascending:true}).limit(1);
  if(error || !Array.isArray(data) || !data.length) return null;
  const row=jsonRecord(data[0]);
  const next=await db.from("fila_publicacao_organica").update({status_atual:"processando",ultima_atualizacao:new Date().toISOString()}).eq("id",row.id).eq("status_atual","aguardando").select("*").maybeSingle();
  return next.data ?? null;
}

/** maxItems keeps scheduled runs short (the scheduler cancels long calls); leftovers go on the next tick. */
export async function processOrganicPublicationQueue(opts: { maxItems?: number } = {}) {
  let processed=0, succeeded=0, failed=0, retrying=0;
  const max=Math.max(1, Math.min(10, opts.maxItems ?? 10));
  for(let i=0;i<max;i++){
    const row=await claimNext();
    if(!row) break;
    processed++;
    try{
      if(!row.conta_conectada_id) throw new Error("conta_google_organica_nao_conectada");
      const connection=await db.from("integration_connections").select("id,project_id,created_by").eq("id",row.conta_conectada_id).eq("project_id",row.project_id).maybeSingle();
      if(connection.error || !connection.data) throw new Error("conta_google_organica_nao_encontrada");
      const token=await getStoredAccessToken(String(row.conta_conectada_id),String(row.project_id),String(connection.data.created_by));
      const result=await executeVia(String(row.via_utilizada) as OrganicVia,token,jsonRecord(row.payload_dados));
      await db.from("fila_publicacao_organica").update({status_atual:"sucesso",google_resource_id:result.resourceId||null,log_erro:null,ultima_atualizacao:new Date().toISOString()}).eq("id",row.id);
      succeeded++;
    }catch(error){
      const message=safeMessage(error), attempts=Number(row.tentativas??0)+1, retry=isRetryable(message)&&attempts<MAX_ATTEMPTS;
      const nextAt=retry?new Date(Date.now()+Math.min(6*60*60_000,30_000*Math.pow(2,attempts-1))):new Date();
      await db.from("fila_publicacao_organica").update({status_atual:retry?"aguardando":"erro",tentativas:attempts,log_erro:message,agendado_para:nextAt.toISOString(),ultima_atualizacao:new Date().toISOString()}).eq("id",row.id);
      if (retry) retrying++; else failed++;
    }
  }
  return {processed,succeeded,failed,retrying,maxAttempts:MAX_ATTEMPTS};
}
