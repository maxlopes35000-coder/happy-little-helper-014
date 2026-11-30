export type IntegrationStatus = "connected" | "configured" | "not_connected" | "error" | "soon";

export type IntegrationCategory =
  | "advertising"
  | "analytics"
  | "commerce"
  | "payments"
  | "automation"
  | "developer"
  | "website"
  | "creative";

export type IntegrationDefinition = {
  id: string;
  name: string;
  category: IntegrationCategory;
  status: IntegrationStatus;
  auth: "oauth" | "server_secret" | "webhook" | "api_key" | "none";
  capabilities: readonly ("read" | "write" | "sync" | "webhook")[];
  requirements: readonly string[];
  description: string;
};

export const INTEGRATIONS: readonly IntegrationDefinition[] = [
  { id: "meta-ads", name: "Meta Ads", category: "advertising", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["OAuth autorizado","Access token válido","Ad Account ID"], description: "Campanhas e métricas observadas de mídia Meta; controles de escrita entram no bloco operacional." },
  { id: "google-ads", name: "Google Ads", category: "advertising", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["OAuth autorizado","Customer ID"], description: "Campanhas Search e métricas observadas de Google Ads; controles de escrita entram no bloco operacional." },
  { id: "tiktok-ads", name: "TikTok Ads", category: "advertising", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["App TikTok for Business","URL de autorização de anunciante","Advertiser ID"], description: "Campanhas e métricas observadas de TikTok Ads; controles de orçamento entram no bloco operacional." },
  { id: "webflow", name: "Webflow", category: "website", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["App Webflow Data Client","OAuth autorizado","Permissão sites:read"], description: "Leitura e inventário dos sites autorizados no Webflow; publicação e edição permanecem desativadas nesta fase." },
  { id: "klaviyo", name: "Klaviyo", category: "automation", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["App OAuth Klaviyo","OAuth autorizado","Permissões de leitura"], description: "Leitura de conta, campanhas, fluxos, formulários, listas, métricas, perfis e segmentos; sem envio ou alteração nesta fase." },
  { id: "canva", name: "Canva", category: "creative", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["App Canva público/privado","OAuth com PKCE","Permissões de leitura"], description: "Leitura de perfil, ativos e metadados de designs; criação, edição e publicação permanecem desativadas nesta fase." },
  { id: "microsoft-ads", name: "Microsoft Ads", category: "advertising", status: "soon", auth: "oauth", capabilities: ["read","write","sync"], requirements: ["OAuth autorizado","Customer ID","Account ID"], description: "Integração Microsoft Ads preparada para expansão." },
  { id: "google-analytics", name: "Google Analytics", category: "analytics", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["OAuth autorizado","Property ID"], description: "Eventos e métricas de aquisição e comportamento." },
  { id: "search-console", name: "Google Search Console", category: "analytics", status: "not_connected", auth: "oauth", capabilities: ["read","sync"], requirements: ["OAuth autorizado","Property verificada"], description: "Consultas, páginas, cliques e impressões orgânicas." },
  { id: "stripe", name: "Stripe", category: "payments", status: "not_connected", auth: "server_secret", capabilities: ["read","write","sync","webhook"], requirements: ["Secret key no servidor","Webhook signing secret","Endpoint HTTPS"], description: "Pagamentos, assinaturas, clientes e eventos." },
  { id: "mercado-pago", name: "Mercado Pago", category: "payments", status: "not_connected", auth: "server_secret", capabilities: ["read","write","sync","webhook"], requirements: ["Access token no servidor","Webhook secret","Endpoint HTTPS"], description: "Pagamentos e eventos Mercado Pago." },
  { id: "shopify", name: "Shopify", category: "commerce", status: "not_connected", auth: "api_key", capabilities: ["read","sync","webhook"], requirements: ["Endereço da loja (.myshopify.com)","Client ID e Client secret do app (Dev Dashboard)","App instalado na loja com leitura de pedidos, produtos e clientes"], description: "Pedidos, produtos e clientes da sua loja Shopify, por chave colada (sem login). Só fica Conectado depois que a loja responde de verdade." },
  { id: "woocommerce", name: "WooCommerce", category: "commerce", status: "not_connected", auth: "api_key", capabilities: ["read","write","sync","webhook"], requirements: ["URL da loja","Consumer key","Consumer secret"], description: "Produtos, pedidos e catálogo WooCommerce." },
  { id: "hotmart", name: "Hotmart", category: "commerce", status: "not_connected", auth: "api_key", capabilities: ["read","sync","webhook"], requirements: ["Credenciais oficiais","Webhook"], description: "Vendas, produtos, assinaturas e eventos Hotmart." },
  { id: "kiwify", name: "Kiwify", category: "commerce", status: "not_connected", auth: "api_key", capabilities: ["read","sync","webhook"], requirements: ["Credenciais oficiais","Webhook"], description: "Vendas e eventos Kiwify." },
  { id: "webhooks", name: "Webhooks", category: "automation", status: "not_connected", auth: "webhook", capabilities: ["read","write","sync","webhook"], requirements: ["Endpoint HTTPS","Assinatura verificada","Idempotência","Logs"], description: "Entrada e saída segura de eventos para sistemas externos." },
];

export const INTEGRATION_CATEGORIES: readonly { id: IntegrationCategory; label: string }[] = [
  { id: "advertising", label: "Publicidade" },
  { id: "analytics", label: "Analytics e SEO" },
  { id: "commerce", label: "Comércio" },
  { id: "payments", label: "Pagamentos" },
  { id: "automation", label: "Automação" },
  { id: "developer", label: "Desenvolvimento" },
  { id: "website", label: "Sites e presença digital" },
  { id: "creative", label: "Criação e design" },
];

/** Portuguese labels shown on the cards (the ids stay in English internally). */
export const CAPABILITY_LABELS: Record<IntegrationDefinition["capabilities"][number], string> = {
  read: "Leitura",
  write: "Escrita",
  sync: "Sincronização",
  webhook: "Webhook (recebe avisos)",
};

export const AUTH_LABELS: Record<IntegrationDefinition["auth"], string> = {
  oauth: "Login na conta do provedor (OAuth)",
  server_secret: "Chave secreta guardada no servidor",
  webhook: "Aviso automático (webhook)",
  api_key: "Chave de API",
  none: "Sem credencial",
};

export function categoryLabel(id: IntegrationCategory): string {
  return INTEGRATION_CATEGORIES.find((item) => item.id === id)?.label ?? id;
}

export function getIntegration(id: string) {
  return INTEGRATIONS.find((integration) => integration.id === id);
}
