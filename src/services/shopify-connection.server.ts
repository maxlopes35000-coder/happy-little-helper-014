import { SHOPIFY_API_VERSION, SHOPIFY_ENV, planShopifyAuth, shopifyVerdict, type ShopifyAuthPlan, type ShopifyVerdict } from "@/services/shopify-connection";

const CACHE_MS = 10 * 60_000;
let cache: { at: number; key: string; value: ShopifyVerdict } | null = null;

function presentNames(): Set<string> {
  return new Set(Object.values(SHOPIFY_ENV).filter((name) => Boolean(process.env[name]?.trim())));
}

export function shopifyPlan(): ShopifyAuthPlan {
  return planShopifyAuth(presentNames(), process.env[SHOPIFY_ENV.domain]);
}

/** Real check against the store: gets a token (client credentials or fixed) and asks for the shop name. */
export async function verifyShopify(plan: Exclude<ShopifyAuthPlan, { kind: "missing" }>): Promise<ShopifyVerdict> {
  const key = `${plan.kind}|${plan.domain}`;
  if (cache && cache.key === key && Date.now() - cache.at < CACHE_MS) return cache.value;
  let value: ShopifyVerdict;
  try {
    let token = process.env[SHOPIFY_ENV.legacyToken]?.trim() ?? "";
    if (plan.kind === "client_credentials") {
      const res = await fetch(`https://${plan.domain}/admin/oauth/access_token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: process.env[SHOPIFY_ENV.clientId]?.trim() ?? "",
          client_secret: process.env[SHOPIFY_ENV.clientSecret]?.trim() ?? "",
        }),
        signal: AbortSignal.timeout(8_000),
      });
      const body = (await res.json().catch(() => null)) as { access_token?: string } | null;
      if (!res.ok || !body?.access_token) {
        console.error(`Shopify token request failed [${res.status}]`);
        value = shopifyVerdict("token", res.ok ? 500 : res.status, body);
        cache = { at: Date.now(), key, value };
        return value;
      }
      token = body.access_token;
    }
    const res = await fetch(`https://${plan.domain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
      body: JSON.stringify({ query: "{ shop { name } }" }),
      signal: AbortSignal.timeout(8_000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) console.error(`Shopify shop check failed [${res.status}]`);
    value = shopifyVerdict("shop", res.status, body);
  } catch {
    value = { status: "error", reason: "A loja Shopify não respondeu a tempo. Confira o endereço .myshopify.com e tente de novo." };
  }
  cache = { at: Date.now(), key, value };
  return value;
}
