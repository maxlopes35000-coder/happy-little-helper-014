import { supabaseAdmin } from "@/integrations/supabase/client.server";
const { data: src } = await supabaseAdmin.from("radar_sources").select("id").eq("slug", "banco_mundial").single();
const { data, error } = await supabaseAdmin.from("radar_collections").insert({ source_id: src!.id, status: "rodando", trigger: "manual" }).select("id").single();
console.log("inserted", data?.id, error?.message);
await new Promise((r) => setTimeout(r, 3000));
const up = await supabaseAdmin.from("radar_collections").update({ status: "sucesso", finished_at: new Date().toISOString(), rows_written: 0 }).eq("id", data!.id);
console.log("updated", up.error?.message ?? "ok");
await supabaseAdmin.from("radar_collections").delete().eq("id", data!.id);
