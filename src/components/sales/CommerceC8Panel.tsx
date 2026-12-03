import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Row = Record<string, unknown>;

export function CommerceC8Panel({ projectId }: { projectId: string }) {
  const [policies,setPolicies]=useState<Row[]>([]);
  const [seals,setSeals]=useState<Row[]>([]);
  const [affiliates,setAffiliates]=useState<Row[]>([]);
  const [skus,setSkus]=useState<Row[]>([]);
  const [shipping,setShipping]=useState<Row[]>([]);
  const [taxes,setTaxes]=useState<Row[]>([]);
  const [fx,setFx]=useState<Row[]>([]);
  const [providerSetups,setProviderSetups]=useState<Row[]>([]);
  const [providerMode,setProviderMode]=useState("sandbox");
  const [status,setStatus]=useState("");
  const [policyTitle,setPolicyTitle]=useState("");
  const [policyBody,setPolicyBody]=useState("");
  const [affiliateName,setAffiliateName]=useState("");
  const [affiliateCode,setAffiliateCode]=useState("");
  const [commission,setCommission]=useState("");
  const [stock,setStock]=useState("");
  const [refundWindow,setRefundWindow]=useState("");
  const [sealLabel,setSealLabel]=useState("");
  const [sealPolicyId,setSealPolicyId]=useState("");
  const [shippingCountry,setShippingCountry]=useState("BR");
  const [shippingMethod,setShippingMethod]=useState("");
  const [shippingPrice,setShippingPrice]=useState("");
  const [shippingCurrency,setShippingCurrency]=useState("");
  const [taxCountry,setTaxCountry]=useState("BR");
  const [taxName,setTaxName]=useState("");
  const [taxRate,setTaxRate]=useState("");
  const [taxSource,setTaxSource]=useState("");
  const [fxBase,setFxBase]=useState("");
  const [fxQuote,setFxQuote]=useState("");
  const [fxRate,setFxRate]=useState("");
  const [fxSource,setFxSource]=useState("");

  const load = useCallback(async () => {
    const [p,s,a,k,sh,t,f]=await Promise.all([
      supabase.from("trust_policies" as never).select("*").eq("project_id",projectId).order("created_at",{ascending:false}),
      supabase.from("trust_seals" as never).select("*").eq("project_id",projectId).order("created_at",{ascending:false}),
      supabase.from("affiliate_partners" as never).select("*").eq("project_id",projectId).order("created_at",{ascending:false}),
      supabase.from("physical_skus" as never).select("*").eq("project_id",projectId).order("created_at",{ascending:false}),
      supabase.from("shipping_rules" as never).select("*").eq("project_id",projectId).order("created_at",{ascending:false}),
      supabase.from("tax_rules" as never).select("*").eq("project_id",projectId).order("created_at",{ascending:false}),
      supabase.from("fx_rates" as never).select("*").eq("project_id",projectId).order("observed_at",{ascending:false}),
    ]);
    setPolicies((p.data ?? []) as Row[]); setSeals((s.data ?? []) as Row[]); setAffiliates((a.data ?? []) as Row[]);
    setSkus((k.data ?? []) as Row[]); setShipping((sh.data ?? []) as Row[]); setTaxes((t.data ?? []) as Row[]); setFx((f.data ?? []) as Row[]);
    const {data: providerRows}=await supabase.from("payment_provider_setups" as never).select("*").eq("project_id",projectId).order("provider");
    setProviderSetups((providerRows ?? []) as Row[]);
    const {data: settings}=await supabase.from("commerce_settings" as never).select("affiliate_refund_window_days").eq("project_id",projectId).maybeSingle();
    setRefundWindow(settings && typeof (settings as Row).affiliate_refund_window_days === "number" ? String((settings as Row).affiliate_refund_window_days) : "");
  }, [projectId]);
  useEffect(()=>{void load()},[load]);

async function saveProviderSetup(provider: "stripe" | "mercado_pago") {
    const webhookUrl = typeof window !== "undefined"
      ? `${window.location.origin}/functions/v1/payment-webhook`
      : "";
    const requiredSecretNames = provider === "stripe"
      ? ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"]
      : ["MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_WEBHOOK_SECRET"];
    const { error } = await supabase.from("payment_provider_setups" as never).upsert({
      project_id: projectId,
      provider,
      mode: providerMode,
      status: "not_configured",
      webhook_url: webhookUrl,
      required_secret_names: requiredSecretNames,
    } as never, { onConflict: "project_id,provider" });
    setStatus(error ? `Não foi possível preparar ${provider}.` : `${provider} preparado: aguardando credenciais reais.`);
    if (!error) void load();
  }

  async function createPolicy() {
    if (policyBody.trim().length < 40) { setStatus("Política bloqueada: informe pelo menos 40 caracteres de política real."); return; }
    const { error }=await supabase.from("trust_policies" as never).insert({project_id:projectId,kind:"guarantee",title:policyTitle.trim(),body:policyBody.trim(),status:"draft"} as never);
    setStatus(error ? "Não foi possível cadastrar a política." : "Política cadastrada como rascunho. Publique-a antes de criar o selo."); if(!error){setPolicyTitle("");setPolicyBody("");void load();}
  }
  async function publishPolicy(id:string) {
    const {error}=await supabase.from("trust_policies" as never).update({status:"published",effective_from:new Date().toISOString()} as never).eq("id",id).eq("project_id",projectId);
    setStatus(error ? "Não foi possível publicar a política." : "Política publicada."); void load();
  }
  async function createSeal() {
    if (!sealLabel.trim() || !sealPolicyId) { setStatus("Selo bloqueado: selecione uma política publicada."); return; }
    const {data: policy}=await supabase.from("trust_policies" as never).select("id,status,effective_from,effective_until").eq("id",sealPolicyId).eq("project_id",projectId).maybeSingle();
    if (!policy || (policy as Row).status !== "published") { setStatus("Selo bloqueado: política não publicada."); return; }
    const {error}=await supabase.from("trust_seals" as never).insert({project_id:projectId,policy_id:sealPolicyId,label:sealLabel.trim(),status:"active"} as never);
    setStatus(error ? "Não foi possível criar o selo." : "Selo criado com política real."); if(!error){setSealLabel("");void load();}
  }
  async function createAffiliate() {
    const value=Number(commission); if(!affiliateName.trim()||!affiliateCode.trim()||!Number.isInteger(value)||value<0||value>100){setStatus("Afiliado bloqueado: dados inválidos.");return;}
    const {error}=await supabase.from("affiliate_partners" as never).insert({project_id:projectId,name:affiliateName.trim(),code:affiliateCode.trim().toUpperCase(),commission_type:"percentage",commission_value:value,status:"active"} as never);
    setStatus(error ? "Não foi possível cadastrar o afiliado." : "Afiliado cadastrado."); if(!error){setAffiliateName("");setAffiliateCode("");void load();}
  }
  async function createShippingRule() {
    const price=Number(shippingPrice);
    if (!shippingCountry.match(/^[A-Z]{2}$/) || !shippingMethod.trim() || !shippingCurrency.match(/^[A-Z]{3}$/) || !Number.isInteger(price) || price < 0) { setStatus("Regra de frete inválida."); return; }
    const {error}=await supabase.from("shipping_rules" as never).insert({project_id:projectId,country_code:shippingCountry,method:shippingMethod.trim(),currency:shippingCurrency,price_cents:price,active:true} as never);
    setStatus(error ? "Não foi possível salvar o frete." : "Regra de frete salva."); if(!error){setShippingMethod("");setShippingPrice("");void load();}
  }
  async function createTaxRule() {
    const bps=Number(taxRate);
    if (!taxCountry.match(/^[A-Z]{2}$/) || !taxName.trim() || !taxSource.trim() || !Number.isInteger(bps) || bps < 0 || bps > 10000) { setStatus("Regra de imposto inválida."); return; }
    const {error}=await supabase.from("tax_rules" as never).insert({project_id:projectId,country_code:taxCountry,name:taxName.trim(),rate_bps:bps,min_order_cents:0,valid_from:new Date().toISOString().slice(0,10),source_note:taxSource.trim(),active:true} as never);
    setStatus(error ? "Não foi possível salvar o imposto." : "Regra de imposto salva."); if(!error){setTaxName("");setTaxRate("");setTaxSource("");void load();}
  }
  async function createFxRate() {
    const rate=Number(fxRate);
    if (!fxBase.match(/^[A-Z]{3}$/) || !fxQuote.match(/^[A-Z]{3}$/) || fxBase===fxQuote || !fxSource.trim() || !Number.isFinite(rate) || rate <= 0) { setStatus("Taxa de câmbio inválida."); return; }
    const {error}=await supabase.from("fx_rates" as never).insert({project_id:projectId,base_currency:fxBase,quote_currency:fxQuote,rate,source:fxSource.trim(),observed_at:new Date().toISOString()} as never);
    setStatus(error ? "Não foi possível salvar o câmbio." : "Taxa de câmbio salva."); if(!error){setFxRate("");setFxSource("");void load();}
  }
  async function saveRefundWindow() {
    const days=Number(refundWindow);
    if(!Number.isInteger(days)||days<0||days>365){setStatus("Janela anti-reembolso inválida.");return;}
    const {error}=await supabase.from("commerce_settings" as never).upsert({project_id:projectId,affiliate_refund_window_days:days} as never,{onConflict:"project_id"});
    setStatus(error ? "Não foi possível salvar a janela." : "Janela anti-reembolso salva."); void load();
  }
  async function adjustStock(id:string,delta:number) {
    if (!Number.isInteger(delta) || delta === 0) { setStatus("Informe um ajuste inteiro diferente de zero."); return; }
    const {error}=await supabase.rpc("commerce_adjust_stock" as never,{_sku:id,_delta:delta,_reason:"ajuste operacional C8"} as never);
    setStatus(error ? "Estoque não alterado." : "Estoque atualizado por RPC auditada."); void load();
  }
  return <section className="rounded-3xl border border-white/10 bg-black/20 p-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs tracking-[.2em] text-cyan-300">C8 / COMMERCE</p><h2 className="mt-1 text-xl font-semibold text-white">Operação comercial protegida</h2><p className="mt-1 text-xs text-slate-500">Somente configuração persistida. Sem moeda, taxa, frete, imposto ou selo inventado.</p></div><span className="text-xs text-slate-500">{status}</span></div>
    <div className="mt-5 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4"><h3 className="font-semibold text-white">Gate de pagamento real</h3><p className="mt-1 text-xs text-slate-400">Esta área prepara cada provider sem guardar chaves secretas. As credenciais ficam nos Secrets do ambiente; depois o teste sandbox pode ser executado e o status pode ser verificado.</p><div className="mt-3 flex flex-wrap gap-2 items-center"><select value={providerMode} onChange={e=>setProviderMode(e.target.value)} className="rounded-lg bg-black/30 p-2 text-xs text-white"><option value="sandbox">Sandbox / teste</option><option value="production">Produção</option></select><button onClick={()=>void saveProviderSetup("stripe")} className="rounded-lg border border-cyan-300/30 px-3 py-2 text-xs text-cyan-200">Preparar Stripe</button><button onClick={()=>void saveProviderSetup("mercado_pago")} className="rounded-lg border border-cyan-300/30 px-3 py-2 text-xs text-cyan-200">Preparar Mercado Pago</button></div><div className="mt-3 grid gap-2 md:grid-cols-2">{(["stripe","mercado_pago"] as const).map(provider=>{const p=providerSetups.find(x=>x.provider===provider);return <div key={provider} className="rounded-lg border border-white/10 p-3 text-xs text-slate-300"><div className="font-semibold text-white">{provider==="stripe"?"Stripe":"Mercado Pago"}</div><div className="mt-1">Status: {String(p?.status ?? "not_configured")} · modo: {String(p?.mode ?? "sandbox")}</div><div className="mt-1 text-slate-500">Secrets necessários: {provider==="stripe"?"STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET":"MERCADOPAGO_ACCESS_TOKEN + MERCADOPAGO_WEBHOOK_SECRET"}</div><div className="mt-1 text-slate-500">Webhook: {p?.webhook_url ? String(p.webhook_url) : "será exibido após preparação"}</div></div>})}</div></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-3">
      <div className="rounded-2xl border border-white/10 p-4"><h3 className="font-semibold text-white">Trust / políticas</h3><input value={policyTitle} onChange={e=>setPolicyTitle(e.target.value)} placeholder="Título da política" className="mt-3 w-full rounded-lg bg-black/30 p-2 text-sm text-white"/><textarea value={policyBody} onChange={e=>setPolicyBody(e.target.value)} placeholder="Política real cadastrada pelo vendedor" className="mt-2 h-24 w-full rounded-lg bg-black/30 p-2 text-sm text-white"/><button onClick={()=>void createPolicy()} className="mt-2 rounded-lg border border-cyan-300/30 px-3 py-2 text-xs text-cyan-200">Cadastrar política</button><div className="mt-3 space-y-2">{policies.slice(0,4).map(p=><div key={String(p.id)} className="rounded-lg border border-white/10 p-2 text-xs text-slate-300">{String(p.title)} · {String(p.status)}{p.status==="draft"?<button onClick={()=>void publishPolicy(String(p.id))} className="ml-2 text-cyan-300">Publicar</button>:null}</div>)}{policies.length===0?<p className="text-xs text-slate-500">SEM POLÍTICA CADASTRADA</p>:null}</div><p className="mt-3 text-xs text-slate-500">Selos ativos: {seals.filter(s=>s.status==="active").length}. O banco bloqueia selo sem política publicada/vigente.</p><select value={sealPolicyId} onChange={e=>setSealPolicyId(e.target.value)} className="mt-2 w-full rounded-lg bg-black/30 p-2 text-sm text-white"><option value="">Política publicada...</option>{policies.filter(p=>p.status==="published").map(p=><option key={String(p.id)} value={String(p.id)}>{String(p.title)}</option>)}</select><input value={sealLabel} onChange={e=>setSealLabel(e.target.value)} placeholder="Texto do selo" className="mt-2 w-full rounded-lg bg-black/30 p-2 text-sm text-white"/><button onClick={()=>void createSeal()} className="mt-2 rounded-lg border border-cyan-300/30 px-3 py-2 text-xs text-cyan-200">Criar selo vinculado</button></div>
      <div className="rounded-2xl border border-white/10 p-4"><h3 className="font-semibold text-white">Afiliados</h3><input value={affiliateName} onChange={e=>setAffiliateName(e.target.value)} placeholder="Nome" className="mt-3 w-full rounded-lg bg-black/30 p-2 text-sm text-white"/><input value={affiliateCode} onChange={e=>setAffiliateCode(e.target.value)} placeholder="Código rastreável" className="mt-2 w-full rounded-lg bg-black/30 p-2 text-sm text-white"/><input value={commission} onChange={e=>setCommission(e.target.value)} inputMode="numeric" placeholder="% comissão" className="mt-2 w-full rounded-lg bg-black/30 p-2 text-sm text-white"/><button onClick={()=>void createAffiliate()} className="mt-2 rounded-lg border border-cyan-300/30 px-3 py-2 text-xs text-cyan-200">Cadastrar afiliado</button><div className="mt-3 space-y-2">{affiliates.slice(0,5).map(a=><div key={String(a.id)} className="rounded-lg border border-white/10 p-2 text-xs text-slate-300">{String(a.code)} · {String(a.commission_value)}% · {String(a.status)}</div>)}{affiliates.length===0?<p className="text-xs text-slate-500">SEM AFILIADOS</p>:null}</div><p className="mt-3 text-xs text-slate-500">Comissão confirmada nasce PENDENTE e só pode ser aprovada após a janela anti-reembolso.</p></div>
      <div className="rounded-2xl border border-white/10 p-4"><h3 className="font-semibold text-white">Físico / estoque</h3><input value={stock} onChange={e=>setStock(e.target.value)} inputMode="numeric" placeholder="Quantidade de ajuste" className="mt-3 w-full rounded-lg bg-black/30 p-2 text-sm text-white"/><div className="mt-3 space-y-2">{skus.slice(0,6).map(k=><div key={String(k.id)} className="rounded-lg border border-white/10 p-2 text-xs text-slate-300 flex justify-between gap-2"><span>{String(k.sku)} · estoque {String(k.stock_on_hand)}</span><button onClick={()=>void adjustStock(String(k.id),Number(stock)||0)} className="text-cyan-300">Ajustar</button></div>)}{skus.length===0?<p className="text-xs text-slate-500">SEM SKU FÍSICO CONFIGURADO</p>:null}</div><p className="mt-3 text-xs text-slate-500">Baixa de venda só ocorre após webhook confirmado.</p></div>
    </div>
    <div className="mt-4 grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border border-white/10 p-4"><h3 className="font-semibold text-white">Anti-reembolso</h3><p className="mt-2 text-xs text-slate-500">Sem janela configurada, comissão permanece pendente.</p><div className="mt-2 flex gap-2"><input value={refundWindow} onChange={e=>setRefundWindow(e.target.value)} inputMode="numeric" placeholder="dias" className="w-24 rounded-lg bg-black/30 p-2 text-sm text-white"/><button onClick={()=>void saveRefundWindow()} className="rounded-lg border border-cyan-300/30 px-3 py-2 text-xs text-cyan-200">Salvar</button></div></div>
      <div className="rounded-2xl border border-white/10 p-4"><h3 className="font-semibold text-white">Frete</h3><p className="mt-2 text-xs text-slate-500">{shipping.length ? String(shipping.length)+" regra(s) configurada(s)" : "SEM REGRA DE FRETE — não inventar preço."}</p><div className="mt-2 grid grid-cols-2 gap-2"><input value={shippingCountry} onChange={e=>setShippingCountry(e.target.value.toUpperCase())} maxLength={2} placeholder="BR" className="rounded bg-black/30 p-2 text-xs text-white"/><input value={shippingCurrency} onChange={e=>setShippingCurrency(e.target.value.toUpperCase())} maxLength={3} placeholder="BRL" className="rounded bg-black/30 p-2 text-xs text-white"/></div><input value={shippingMethod} onChange={e=>setShippingMethod(e.target.value)} placeholder="Método" className="mt-2 w-full rounded bg-black/30 p-2 text-xs text-white"/><input value={shippingPrice} onChange={e=>setShippingPrice(e.target.value)} inputMode="numeric" placeholder="Preço em centavos" className="mt-2 w-full rounded bg-black/30 p-2 text-xs text-white"/><button onClick={()=>void createShippingRule()} className="mt-2 rounded border border-cyan-300/30 px-2 py-1 text-xs text-cyan-200">Adicionar regra</button></div>
      <div className="rounded-2xl border border-white/10 p-4"><h3 className="font-semibold text-white">Impostos</h3><p className="mt-2 text-xs text-slate-500">{taxes.length ? String(taxes.length)+" regra(s) configurada(s)" : "SEM REGRA FISCAL — não inventar alíquota."}</p><input value={taxName} onChange={e=>setTaxName(e.target.value)} placeholder="Nome da regra" className="mt-2 w-full rounded bg-black/30 p-2 text-xs text-white"/><div className="mt-2 grid grid-cols-2 gap-2"><input value={taxCountry} onChange={e=>setTaxCountry(e.target.value.toUpperCase())} maxLength={2} placeholder="BR" className="rounded bg-black/30 p-2 text-xs text-white"/><input value={taxRate} onChange={e=>setTaxRate(e.target.value)} inputMode="numeric" placeholder="bps (ex. 1000)" className="rounded bg-black/30 p-2 text-xs text-white"/></div><input value={taxSource} onChange={e=>setTaxSource(e.target.value)} placeholder="Fonte/regra real" className="mt-2 w-full rounded bg-black/30 p-2 text-xs text-white"/><button onClick={()=>void createTaxRule()} className="mt-2 rounded border border-cyan-300/30 px-2 py-1 text-xs text-cyan-200">Adicionar regra</button></div>
      <div className="rounded-2xl border border-white/10 p-4"><h3 className="font-semibold text-white">Câmbio</h3><p className="mt-2 text-xs text-slate-500">{fx.length ? String(fx.length)+" taxa(s) observada(s)" : "SEM FONTE DE CÂMBIO — conversão bloqueada."}</p><div className="mt-2 grid grid-cols-2 gap-2"><input value={fxBase} onChange={e=>setFxBase(e.target.value.toUpperCase())} maxLength={3} placeholder="USD" className="rounded bg-black/30 p-2 text-xs text-white"/><input value={fxQuote} onChange={e=>setFxQuote(e.target.value.toUpperCase())} maxLength={3} placeholder="BRL" className="rounded bg-black/30 p-2 text-xs text-white"/></div><input value={fxRate} onChange={e=>setFxRate(e.target.value)} inputMode="decimal" placeholder="Taxa observada" className="mt-2 w-full rounded bg-black/30 p-2 text-xs text-white"/><input value={fxSource} onChange={e=>setFxSource(e.target.value)} placeholder="Fonte real" className="mt-2 w-full rounded bg-black/30 p-2 text-xs text-white"/><button onClick={()=>void createFxRate()} className="mt-2 rounded border border-cyan-300/30 px-2 py-1 text-xs text-cyan-200">Adicionar taxa</button></div>
    </div>
  </section>;
}
