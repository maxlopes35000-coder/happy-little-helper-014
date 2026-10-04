import { createFileRoute } from "@tanstack/react-router";
import { promises as dns } from "node:dns";
import { isIP } from "node:net";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { calculateCampaignQuality } from "@/services/campaign-quality-preview";
function privateIp(address: string) {
  if (isIP(address) === 4) { const [a,b,c] = address.split(".").map(Number); return a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a === 0; }
  if (net.isIP(address) === 6) { const value = address.toLowerCase(); return value === "::1" || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe8") || value.startsWith("fe9") || value.startsWith("fea") || value.startsWith("feb"); }
  return true;
}
async function safeUrl(value: string) {
  const parsed = new URL(value);
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error("landing_url_invalid");
  if (parsed.hostname === "localhost" || parsed.hostname.endsWith(".localhost") || parsed.hostname.endsWith(".local")) throw new Error("landing_url_blocked");
  const addresses = await dns.lookup(parsed.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((item) => privateIp(item.address))) throw new Error("landing_url_blocked");
  return parsed;
}
async function inspectLandingPage(value: string) {
  let current = await safeUrl(value); let response: Response | null = null; const started = Date.now();
  for (let i = 0; i < 4; i++) {
    response = await fetch(current, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "NinjaPromaxQualityPreview/1.0" } });
    if (response.status < 300 || response.status >= 400) break;
    const location = response.headers.get("location"); if (!location) break; current = await safeUrl(new URL(location, current).toString());
  }
  if (!response) throw new Error("landing_check_failed");
  const elapsedMs = Date.now() - started; const contentType = response.headers.get("content-type") ?? ""; let title = ""; let description = "";
  if (contentType.includes("text/html") && Number(response.headers.get("content-length") ?? 0) <= 1_000_000) { const body = (await response.text()).slice(0, 500_000); title = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, "").trim().slice(0, 160) ?? ""; description = body.match(/<meta[^>]+name=["\x27]description["\x27][^>]+content=["\x27]([^"\x27]*)["\x27]/i)?.[1]?.trim().slice(0, 240) ?? ""; }
  const statusScore = response.ok ? 40 : 0; const latencyScore = elapsedMs <= 800 ? 30 : elapsedMs <= 1500 ? 20 : elapsedMs <= 3000 ? 10 : 0; const clarityScore = title && description ? 30 : title || description ? 15 : 0;
  return { score: statusScore + latencyScore + clarityScore, detail: "HTTP " + response.status + "; resposta em " + elapsedMs + "ms; título/meta descrição " + (title && description ? "presentes" : title || description ? "parciais" : "não observados") + "." };
}
async function handler({ request }: { request: Request }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const authorization = request.headers.get("authorization") ?? ""; const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    if (!token) return Response.json({ error: "authentication_required" }, { status: 401 });
    const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token); if (authError || !auth.user) return Response.json({ error: "authentication_required" }, { status: 401 });
    const body = await request.json() as { projectId?: string; channel?: string; audience?: string; creativeText?: string; keywords?: string[]; landingPageUrl?: string };
    if (!body.projectId) return Response.json({ error: "project_required" }, { status: 400 });
    const { data: project } = await supabaseAdmin.from("projects").select("organization_id").eq("id", body.projectId).maybeSingle(); if (!project) return Response.json({ error: "project_not_found" }, { status: 404 });
    const { data: member } = await supabaseAdmin.from("organization_members").select("role").eq("organization_id", project.organization_id).eq("user_id", auth.user.id).maybeSingle(); if (!member) return Response.json({ error: "forbidden" }, { status: 403 });
    const channel = body.channel ?? "google";
    const { data: history } = await supabaseAdmin.from("daily_metrics").select("impressions,clicks").eq("project_id", body.projectId).eq("channel", channel).gt("impressions", 0).order("metric_date", { ascending: false }).limit(180);
    const impressions = (history ?? []).reduce((sum, row) => sum + Number(row.impressions ?? 0), 0); const clicks = (history ?? []).reduce((sum, row) => sum + Number(row.clicks ?? 0), 0);
    const historicalCtrPercent = impressions > 0 ? (clicks / impressions) * 100 : null;
    let landingPageScore: number | null = null; let landingDetail = "Sem URL de destino informada.";
    if (body.landingPageUrl?.trim()) { try { const landing = await inspectLandingPage(body.landingPageUrl.trim()); landingPageScore = landing.score; landingDetail = landing.detail; } catch (error) { landingDetail = error instanceof Error ? error.message : "landing_check_failed"; } }
    const result = calculateCampaignQuality({ channel, audience: body.audience ?? "", creativeText: body.creativeText ?? "", keywords: Array.isArray(body.keywords) ? body.keywords : [], historicalCtrPercent, landingPageScore });
    return Response.json({ ...result, evidence: { historicalCtr: historicalCtrPercent == null ? { source: "ESTIMADO", detail: "Histórico real suficiente não encontrado no projeto." } : { source: "OBSERVADO", detail: String(history?.length ?? 0) + " observações diárias do provider foram agregadas." }, landingPage: { source: landingPageScore == null ? "SEM_DADOS" : "OBSERVADO", detail: landingDetail } } });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "quality_preview_failed" }, { status: 500 }); }
}
export const Route = createFileRoute("/api/ads/quality-preview")({ server: { handlers: { POST: handler } } });