/**
 * "Segredos do projeto" and "O que falta eu fazer".
 * Lists, per integration, the NAMES of the server secrets it needs (never values), and builds one ordered
 * to-do list of what only the owner can do (create a developer app, paste keys, register a return address).
 * Pure: the server only reports which names exist; this module decides the list.
 */

export type SecretRequirement = {
  integrationId: string;
  integrationName: string;
  names: readonly string[];
  /** Where the owner gets these values. */
  whereToGet: string;
  url: string;
  /** Server-side location where the owner configures the variable; values never pass through chat. */
  storageUrl?: string;
  /** Lower = do first. Free sources without approval come first. */
  priority: number;
};

export const SECRET_REQUIREMENTS: readonly SecretRequirement[] = [
  { integrationId: "google-analytics", integrationName: "Google Analytics", names: ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET"], whereToGet: "Google Cloud → APIs e serviços → Credenciais → ID do cliente OAuth (Aplicativo da Web).", url: "https://console.cloud.google.com/apis/credentials", priority: 1 },
  { integrationId: "exa-ai", integrationName: "Exa AI", names: ["EXA_API_KEY"], whereToGet: "Exa Dashboard → API Keys → Create API Key (nunca colar no frontend ou no GitHub).", url: "https://dashboard.exa.ai/api-keys", priority: 2 },
  { integrationId: "youtube-radar", integrationName: "YouTube Data API (Radar)", names: ["YOUTUBE_API_KEY"], whereToGet: "Google Cloud Console → APIs e serviços → Biblioteca → ativar YouTube Data API v3 → Credenciais → Criar chave de API; restrinja a chave somente à YouTube Data API v3.", url: "https://console.cloud.google.com/apis/credentials", storageUrl: "https://vercel.com/dashboard", priority: 2 },
  { integrationId: "meta-ads", integrationName: "Meta Ads", names: ["META_APP_ID", "META_APP_SECRET"], whereToGet: "Meta for Developers → Meus apps → Criar app (tipo Empresa) → Configurações do app → Básico.", url: "https://developers.facebook.com/apps", priority: 2 },
  { integrationId: "tiktok-ads", integrationName: "TikTok Ads", names: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"], whereToGet: "TikTok for Business Developers → My Apps → criar app → App ID e Secret. Exige aprovação do TikTok (alguns dias).", url: "https://business-api.tiktok.com/portal/apps", priority: 4 },
  { integrationId: "mercado-livre", integrationName: "Mercado Livre", names: ["MERCADOLIVRE_CLIENT_ID", "MERCADOLIVRE_CLIENT_SECRET"], whereToGet: "Mercado Livre Developers → Minhas aplicações → Criar aplicação → Client ID e Client Secret.", url: "https://developers.mercadolivre.com.br/devcenter", priority: 3 },
  { integrationId: "stripe", integrationName: "Stripe", names: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"], whereToGet: "Painel Stripe (modo teste) → Desenvolvedores → Chaves de API e Webhooks.", url: "https://dashboard.stripe.com/test/apikeys", priority: 9 },
  { integrationId: "mercado-pago", integrationName: "Mercado Pago", names: ["MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_WEBHOOK_SECRET"], whereToGet: "Mercado Pago Developers → Suas integrações → Credenciais de produção/teste e Webhooks.", url: "https://www.mercadopago.com.br/developers/panel", priority: 9 },
  { integrationId: "hotmart", integrationName: "Hotmart", names: ["HOTMART_CLIENT_ID", "HOTMART_CLIENT_SECRET"], whereToGet: "Opcional: as vendas já chegam pelo webhook (cartão Hotmart → Gerar URL do webhook). A chave de API só serve para buscar vendas antigas: Hotmart → Ferramentas → Credenciais Hotmart → Criar credencial.", url: "https://app-vlc.hotmart.com/tools/credentials", priority: 8 },
  { integrationId: "kiwify", integrationName: "Kiwify", names: ["KIWIFY_API_KEY"], whereToGet: "Opcional: as vendas já chegam pelo webhook (cartão Kiwify → Gerar URL do webhook). A chave de API só serve para buscar vendas antigas: Kiwify → Apps → API → Criar chave de API.", url: "https://dashboard.kiwify.com.br/apps", priority: 8 },
  { integrationId: "shopify", integrationName: "Shopify", names: ["SHOPIFY_STORE_DOMAIN", "SHOPIFY_CLIENT_ID", "SHOPIFY_CLIENT_SECRET"], whereToGet: "Shopify Dev Dashboard → Criar app → Versões: marque read_orders, read_products e read_customers → Lançar → Instalar na sua loja → Configurações: copie Client ID e Client secret. O endereço é o da loja, por exemplo minhaloja.myshopify.com. (Loja com app antigo criado no painel: pode usar SHOPIFY_ADMIN_ACCESS_TOKEN no lugar das duas chaves.)", url: "https://dev.shopify.com/dashboard", priority: 7 },
  { integrationId: "woocommerce", integrationName: "WooCommerce", names: ["WOOCOMMERCE_URL", "WOOCOMMERCE_CONSUMER_KEY", "WOOCOMMERCE_CONSUMER_SECRET"], whereToGet: "Seu WordPress → WooCommerce → Configurações → Avançado → REST API → Adicionar chave (Leitura).", url: "https://woocommerce.com/document/woocommerce-rest-api/", priority: 7 },
];

export type SecretStatus = { name: string; present: boolean };

export type TodoItem = {
  id: string;
  integrationId: string;
  title: string;
  steps: string[];
  url?: string | undefined;
  /** Link to the server-side environment variable settings. */
  storageUrl?: string | undefined;
  /** Text to copy (variable names only, or a return address). */
  copyText?: string | undefined;
  priority: number;
};

export type TodoFacts = {
  /** Secret names the server has (only names). */
  presentNames: ReadonlySet<string>;
  /** Integrations whose Google login is refused because of the return address, with that address. */
  redirectRefused: readonly { integrationId: string; name: string; redirectUri: string }[];
  /** Integrations already working through the platform connection (nothing to do). */
  connectedIds: ReadonlySet<string>;
};

/** Secret names and whether each one exists, per integration (values are never read here). */
export function secretInventory(present: ReadonlySet<string>): { requirement: SecretRequirement; secrets: SecretStatus[]; complete: boolean }[] {
  return SECRET_REQUIREMENTS.map((requirement) => {
    const secrets = requirement.names.map((name) => ({ name, present: present.has(name) }));
    return { requirement, secrets, complete: secrets.every((s) => s.present) };
  });
}

/** One ordered list of what only the owner can do. Connected or complete integrations produce no item. */
export function buildTodoList(facts: TodoFacts): TodoItem[] {
  const items: TodoItem[] = [];
  for (const refused of facts.redirectRefused) {
    if (facts.connectedIds.has(refused.integrationId)) continue;
    items.push({
      id: `redirect:${refused.integrationId}`,
      integrationId: refused.integrationId,
      title: `${refused.name}: cadastrar o endereço de retorno no Google`,
      steps: [
        "Abra o Google Cloud → APIs e serviços → Credenciais.",
        "Clique no seu ID do cliente OAuth.",
        "Em \"URIs de redirecionamento autorizados\", clique em Adicionar URI e cole o endereço abaixo.",
        "Salve e volte aqui. Clique em \"Verificar agora\".",
      ],
      url: "https://console.cloud.google.com/apis/credentials",
      copyText: refused.redirectUri,
      priority: 0,
    });
  }
  for (const { requirement, secrets, complete } of secretInventory(facts.presentNames)) {
    if (complete || facts.connectedIds.has(requirement.integrationId)) continue;
    const missing = secrets.filter((s) => !s.present).map((s) => s.name);
    items.push({
      id: `secrets:${requirement.integrationId}`,
      integrationId: requirement.integrationId,
      title: `${requirement.integrationName}: configurar ${missing.length === 1 ? "a chave" : `${missing.length} chaves`} no servidor`,
      steps: [
        `Onde obter: ${requirement.whereToGet}`,
        "No Vercel, abra o projeto happy-little-helper-014 → Settings → Environment Variables.",
        `Cadastre exatamente: ${missing.join(", ")}. Selecione Production e Preview (e Development se usar ambiente local); use o valor somente no campo seguro do Vercel.`,
        "Salve e faça um novo deploy para a variável entrar em vigor. Depois volte ao NINJA PROMAX e clique em Verificar agora / Testar conexão.",
        "Nunca cole o valor da chave no chat, no GitHub, no frontend ou em logs.",
      ],
      url: requirement.url,
      storageUrl: requirement.storageUrl ?? "https://vercel.com/dashboard",
      copyText: missing.join("\n"),
      priority: requirement.priority,
    });
  }
  return items.sort((a, b) => a.priority - b.priority || a.title.localeCompare(b.title, "pt-BR"));
}

/** Every secret name the platform may need (for the server to report presence). */
export function allSecretNames(): string[] {
  return [...new Set(SECRET_REQUIREMENTS.flatMap((r) => r.names))];
}
