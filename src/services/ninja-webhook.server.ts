import { createHmac, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { enqueueNinjaJob } from "@/services/ninja-queue.server";
type Result = { data: unknown; error: { message?: string } | null };

type Query = PromiseLike<Result> & { insert: (value: unknown) => Query; select: (...args: unknown[]) => Query; single: () => Promise<{data:Record<string,unknown>|null;error:{message?:string}|null}> };
type Db = { from: (table:string) => Query };
const db = supabaseAdmin as unknown as Db;

function secretFor(provider:string) {
  const key = `NINJA_WEBHOOK_SECRET_${provider.toUpperCase().replace(/[^A-Z0-9]/g,"_")}`;
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`webhook_secret_not_configured:${provider}`);
  return value;
}

function verifySignature(raw:string, signature:string, secret:string) {
  const clean = signature.replace(/^sha256=/i,"").trim();
  const expected = createHmac("sha256",secret).update(raw,"utf8").digest("hex");
  const a=Buffer.from(clean,"utf8"), b=Buffer.from(expected,"utf8");
  return a.length===b.length && timingSafeEqual(a,b);
}

export async function handleNinjaWebhook(request:Request, provider:string) {
  if(request.method!=="POST") return new Response("Method Not Allowed",{status:405});
  const normalized=provider.trim().toLowerCase();
  if(!normalized) return Response.json({error:"provider_required"},{status:400});
  const eventId=request.headers.get("x-ninja-event-id")?.trim() || request.headers.get("x-webhook-id")?.trim();
  const signature=request.headers.get("x-ninja-webhook-signature")?.trim();
  if(!eventId || !signature) return Response.json({error:"signature_and_event_id_required"},{status:401});
  const safeEventId = eventId ?? "";
  const safeSignature = signature ?? "";
  const raw=await request.text();
  let payload:unknown;
  try { payload=JSON.parse(raw); } catch { return Response.json({error:"invalid_json"},{status:400}); }
  try {
    if(!verifySignature(raw,safeSignature,secretFor(normalized))) return Response.json({error:"invalid_signature"},{status:401});
  } catch(error) {
    return Response.json({error:error instanceof Error?error.message:"webhook_not_configured"},{status:503});
  }
  const {data,error}=await db.from("ninja_webhook_events").insert({
    provider_id:normalized,event_id:safeEventId,signature_verified:true,signature_scheme:"hmac-sha256",
    payload,processing_status:"queued"
  }).select("id").single();
  if(error && !/duplicate|unique/i.test(error.message ?? "")) return Response.json({error:"webhook_persist_failed"},{status:500});
  if(error) return Response.json({ok:true,deduplicated:true,evidence:"OBSERVADO"},{status:200});
  if(!data?.id) return Response.json({error:"webhook_persist_failed"},{status:500});
  const job=await enqueueNinjaJob({jobType:"webhook.process",providerId:normalized,payload:{webhookEventId:data.id},idempotencyKey:safeEventId});
  if(!job) return Response.json({error:"webhook_queue_failed"},{status:500});
  return Response.json({ok:true,queued:true,jobId:job.id,evidence:"OBSERVADO"},{status:202});
}

export async function processNinjaWebhookJob(job: { payload: Record<string, unknown> }) {
  const webhookEventId = String(job.payload.webhookEventId ?? "").trim();
  if (!webhookEventId) throw new Error("webhook_event_id_missing");
  throw new Error("provider_webhook_handler_not_registered");
}
