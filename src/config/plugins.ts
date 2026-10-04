export type PluginStatus = "connected" | "not_connected" | "error" | "soon";
export type PluginAuth = "oauth2" | "server_secret" | "api_key";
export type PluginCapability = "read" | "write" | "sync" | "webhook";
export type PluginDefinition = {
  id: string; providerId: string; name: string;
  category: "development" | "cloud" | "ai" | "marketing" | "analytics" | "payments";
  description: string; auth: PluginAuth; capabilities: readonly PluginCapability[];
  defaultPermissions: readonly PluginCapability[]; oauthSupported: boolean;
};
export const PLUGINS: readonly PluginDefinition[] = [
  { id:"github-code",providerId:"github-code",name:"GitHub / Code",category:"development",description:"Repositórios, código e automações de desenvolvimento.",auth:"oauth2",capabilities:["read","write","sync"],defaultPermissions:["read","sync"],oauthSupported:true },
  { id:"cloud-provider",providerId:"cloud-provider",name:"Provedor de nuvem",category:"cloud",description:"Infraestrutura e serviços de nuvem por credencial controlada.",auth:"server_secret",capabilities:["read","write","sync"],defaultPermissions:["read"],oauthSupported:false },
  { id:"openai-api",providerId:"openai-api",name:"OpenAI / ChatGPT API",category:"ai",description:"Modelos de IA via API própria do projeto.",auth:"api_key",capabilities:["read","write"],defaultPermissions:["read"],oauthSupported:false },
  { id:"anthropic-api",providerId:"anthropic-api",name:"Anthropic / Claude API",category:"ai",description:"Modelos Claude via API própria do projeto.",auth:"api_key",capabilities:["read","write"],defaultPermissions:["read"],oauthSupported:false },
  { id:"meta-ads",providerId:"meta-ads",name:"Meta Ads",category:"marketing",description:"Campanhas e dados observados de mídia Meta.",auth:"oauth2",capabilities:["read","write","sync"],defaultPermissions:["read","sync"],oauthSupported:true },
  { id:"google-ads",providerId:"google-ads",name:"Google Ads",category:"marketing",description:"Campanhas, métricas e operação de mídia Google.",auth:"oauth2",capabilities:["read","write","sync"],defaultPermissions:["read","sync"],oauthSupported:true },
  { id:"google-analytics",providerId:"google-analytics",name:"Google Analytics",category:"analytics",description:"Aquisição, eventos e comportamento.",auth:"oauth2",capabilities:["read","sync"],defaultPermissions:["read","sync"],oauthSupported:true },
  { id:"search-console",providerId:"search-console",name:"Search Console",category:"analytics",description:"Pesquisa orgânica, páginas, cliques e impressões.",auth:"oauth2",capabilities:["read","sync"],defaultPermissions:["read","sync"],oauthSupported:true },
  { id:"stripe",providerId:"stripe",name:"Stripe",category:"payments",description:"Pagamentos, assinaturas, clientes e webhooks.",auth:"server_secret",capabilities:["read","write","sync","webhook"],defaultPermissions:["read","sync"],oauthSupported:false },
  { id:"mercado-pago",providerId:"mercado-pago",name:"Mercado Pago",category:"payments",description:"Pagamentos e eventos do Mercado Pago.",auth:"server_secret",capabilities:["read","write","sync","webhook"],defaultPermissions:["read","sync"],oauthSupported:false }
];
export const PLUGIN_CATEGORIES = [
  {id:"all",label:"Todos"},{id:"development",label:"Desenvolvimento"},{id:"cloud",label:"Nuvem"},
  {id:"ai",label:"IA"},{id:"marketing",label:"Marketing"},{id:"analytics",label:"Analytics"},{id:"payments",label:"Pagamentos"}
] as const;
export function getPlugin(id:string){ return PLUGINS.find((plugin)=>plugin.id===id); }
