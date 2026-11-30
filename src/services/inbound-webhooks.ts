/**
 * Inbound webhooks (generic, Kiwify, Hotmart): signature checks, event identity and a small
 * normalized summary. Pure (WebCrypto only), so the same rules run in the public route, the
 * test-event button and the unit tests.
 *
 * - Kiwify: `?signature=` = HMAC-SHA1 (hex) of the raw body, key = the webhook token (docs.kiwify.com.br).
 * - Hotmart: header `X-HOTMART-HOTTOK` must equal the account hottok (developers.hotmart.com, webhook 2.0.0).
 * - Zypher: `X-Webhook-Signature-V2` = HMAC-SHA256 (hex) of "{X-Webhook-Timestamp}.{raw body}", key = the
 *   account client_secret; timestamps older than 5 min are refused (zypher.lat/docs/webhooks).
 * - Generic: `?token=` must equal the endpoint secret; when `X-Ninja-Signature` is sent it must be
 *   HMAC-SHA256 (hex, optional "sha256=" prefix) of the raw body with the same secret.
 */

export type InboundProvider = "generic" | "kiwify" | "hotmart" | "zypher";

export const PROVIDER_LABEL: Record<InboundProvider, string> = {
  generic: "Webhook genérico",
  kiwify: "Kiwify",
  hotmart: "Hotmart",
  zypher: "Zypher",
};

/** Integration card id → inbound provider. */
export const CARD_PROVIDER: Record<string, InboundProvider> = {
  webhooks: "generic",
  kiwify: "kiwify",
  hotmart: "hotmart",
};

export const PUBLISHED_ORIGIN = "https://happy-little-helper-014.lovable.app";

/** Outside platforms must call the published site; the editor preview sits behind a login. */
export function webhookBaseOrigin(
  location: { hostname: string; origin: string },
  configuredOrigin?: string,
): string {
  const h = location.hostname;
  const isPreview = h === "localhost" || h === "127.0.0.1" || h.startsWith("id-preview--") || h.endsWith(".lovableproject.com") || h.includes("-dev.");
  const fallbackOrigin =
    configuredOrigin?.trim().startsWith("https://")
      ? configuredOrigin.trim().replace(/\/$/, "")
      : (import.meta.env?.["VITE_PUBLIC_SITE_URL"]?.trim()?.startsWith("https://")
          ? import.meta.env["VITE_PUBLIC_SITE_URL"].trim().replace(/\/$/, "")
          : PUBLISHED_ORIGIN);
  return isPreview ? fallbackOrigin : location.origin;
}

export function webhookPath(endpointId: string): string {
  return `/api/public/webhooks/inbound/${endpointId}`;
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function hmacHex(algorithm: "SHA-1" | "SHA-256", key: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: algorithm }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(message: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(message));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export type InboundRequest = { raw: string; url: string; headers: { get(name: string): string | null } };

export type VerifyResult = { ok: true; signed: boolean } | { ok: false; reason: "missing_signature" | "invalid_signature" | "missing_token" | "invalid_token" };

export const ZYPHER_MAX_SKEW_SECONDS = 300;

export async function verifyInbound(provider: InboundProvider, secret: string, req: InboundRequest, nowSeconds = Math.floor(Date.now() / 1000)): Promise<VerifyResult> {
  const params = new URL(req.url).searchParams;
  if (provider === "zypher") {
    const ts = (req.headers.get("x-webhook-timestamp") ?? "").trim();
    const sig = (req.headers.get("x-webhook-signature-v2") ?? "").trim().toLowerCase();
    if (!ts || !sig) return { ok: false, reason: "missing_signature" };
    if (!/^\d{9,11}$/.test(ts) || Math.abs(nowSeconds - Number(ts)) > ZYPHER_MAX_SKEW_SECONDS) return { ok: false, reason: "invalid_signature" };
    const expected = await hmacHex("SHA-256", secret, `${ts}.${req.raw}`);
    return constantTimeEqual(sig, expected) ? { ok: true, signed: true } : { ok: false, reason: "invalid_signature" };
  }
  if (provider === "kiwify") {
    const signature = (params.get("signature") ?? "").trim().toLowerCase();
    if (!signature) return { ok: false, reason: "missing_signature" };
    const expected = await hmacHex("SHA-1", secret, req.raw);
    return constantTimeEqual(signature, expected) ? { ok: true, signed: true } : { ok: false, reason: "invalid_signature" };
  }
  if (provider === "hotmart") {
    const hottok = (req.headers.get("x-hotmart-hottok") ?? "").trim();
    if (!hottok) return { ok: false, reason: "missing_token" };
    return constantTimeEqual(hottok, secret) ? { ok: true, signed: false } : { ok: false, reason: "invalid_token" };
  }
  const token = (params.get("token") ?? req.headers.get("x-ninja-token") ?? "").trim();
  if (!token) return { ok: false, reason: "missing_token" };
  if (!constantTimeEqual(token, secret)) return { ok: false, reason: "invalid_token" };
  const header = (req.headers.get("x-ninja-signature") ?? "").trim().toLowerCase().replace(/^sha256=/, "");
  if (!header) return { ok: true, signed: false };
  const expected = await hmacHex("SHA-256", secret, req.raw);
  return constantTimeEqual(header, expected) ? { ok: true, signed: true } : { ok: false, reason: "invalid_signature" };
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : undefined);

/** Identity used to drop repeated deliveries (providers retry). */
export async function eventKey(provider: InboundProvider, body: Json, raw: string, headers: { get(name: string): string | null }): Promise<string> {
  if (provider === "kiwify") {
    const order = str(body.order_id);
    const type = str(body.webhook_event_type) ?? str(body.order_status);
    if (order && type) return `${order}:${type}`.slice(0, 300);
  }
  if (provider === "hotmart") {
    const id = str(body.id);
    if (id) return id.slice(0, 300);
  }
  if (provider === "zypher") {
    const id = str(body.e2e) ?? str(body.transaction_id) ?? str(body.request_number);
    const status = str(body.status);
    if (id && status) return `${id}:${status}`.slice(0, 300);
  }
  if (provider === "generic") {
    const id = str(headers.get("x-ninja-event-id")) ?? str(body.event_id) ?? str(body.id);
    if (id) return id.slice(0, 300);
  }
  return `sha256:${await sha256Hex(raw)}`;
}

/** "maria@gmail.com" → "ma***@gmail.com": enough to recognise a sale, without keeping the full address. */
export function maskEmail(value: unknown): string | undefined {
  const email = str(value);
  if (!email || !email.includes("@")) return undefined;
  const [user, domain] = email.split("@");
  if (!user || !domain) return undefined;
  return `${user.slice(0, 2)}***@${domain.toLowerCase()}`;
}

export type InboundSummary = {
  event_type?: string | undefined;
  order_id?: string | undefined;
  status?: string | undefined;
  product?: string | undefined;
  /** Only when the provider states the value explicitly; never derived. */
  amount_cents?: number | undefined;
  currency?: string | undefined;
  buyer?: string | undefined;
  keys: string[];
};

function centsFromDecimal(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
}

export function summarize(provider: InboundProvider, body: Json): InboundSummary {
  const keys = Object.keys(body).slice(0, 30);
  if (provider === "kiwify") {
    const product = obj(body.Product);
    const customer = obj(body.Customer);
    return {
      event_type: str(body.webhook_event_type),
      order_id: str(body.order_id),
      status: str(body.order_status),
      product: str(product.product_name),
      buyer: maskEmail(customer.email),
      keys,
    };
  }
  if (provider === "hotmart") {
    const data = obj(body.data);
    const purchase = obj(data.purchase);
    const price = obj(purchase.price);
    return {
      event_type: str(body.event),
      order_id: str(purchase.transaction),
      status: str(purchase.status),
      product: str(obj(data.product).name),
      amount_cents: centsFromDecimal(price.value),
      currency: str(price.currency_value),
      buyer: maskEmail(obj(data.buyer).email),
      keys,
    };
  }
  if (provider === "zypher") {
    return {
      event_type: [str(body.type), str(body.status)].filter(Boolean).join(".") || undefined,
      order_id: str(body.external_id) ?? str(body.transaction_id) ?? str(body.request_number),
      status: str(body.status),
      amount_cents: centsFromDecimal(body.amount),
      currency: str(body.currency)?.toUpperCase(),
      keys,
    };
  }
  const amount = typeof body.amount_cents === "number" && Number.isInteger(body.amount_cents) && body.amount_cents >= 0 ? body.amount_cents : undefined;
  return {
    event_type: str(body.event) ?? str(body.type) ?? str(body.event_type),
    order_id: str(body.order_id),
    status: str(body.status),
    product: str(body.product),
    amount_cents: amount,
    currency: amount !== undefined ? str(body.currency)?.toUpperCase() : undefined,
    buyer: maskEmail(body.email),
    keys,
  };
}

/** A clearly marked test delivery, shaped like the provider's real payload. */
export function testPayload(provider: InboundProvider, nonce: string): Json {
  if (provider === "kiwify") {
    return { order_id: `teste-${nonce}`, order_status: "paid", webhook_event_type: "order_approved", Product: { product_name: "EVENTO DE TESTE NINJA" }, Customer: { email: "teste@ninja.invalid" }, ninja_test: true };
  }
  if (provider === "hotmart") {
    return { id: `teste-${nonce}`, event: "PURCHASE_APPROVED", version: "2.0.0", data: { product: { name: "EVENTO DE TESTE NINJA" }, purchase: { transaction: `TESTE${nonce}`, status: "APPROVED", price: { value: 1, currency_value: "BRL" } }, buyer: { email: "teste@ninja.invalid" } }, ninja_test: true };
  }
  if (provider === "zypher") {
    return { type: "cashin", status: "confirmed", amount: 1, fee: 0, currency: "BRL", request_number: `teste-${nonce}`, transaction_id: `teste-${nonce}`, e2e: `TESTE${nonce}`, provider: "Zypher Global", ninja_test: true };
  }
  return { event_id: `teste-${nonce}`, event: "teste", status: "ok", product: "EVENTO DE TESTE NINJA", ninja_test: true };
}

export const VERIFY_MESSAGE: Record<Exclude<VerifyResult, { ok: true }>["reason"], string> = {
  missing_signature: "O aviso chegou sem assinatura. Confira se a URL colada na plataforma é exatamente a gerada aqui.",
  invalid_signature: "A assinatura não confere. O token colado aqui é diferente do token cadastrado na plataforma.",
  missing_token: "O aviso chegou sem o código de verificação.",
  invalid_token: "O código de verificação não confere com o salvo aqui.",
};

export function validateProviderSecret(provider: InboundProvider, value: string): string | null {
  if (provider === "generic") return null;
  const v = value.trim();
  if (v.length < 8 && provider === "zypher") return "Cole o Client Secret da Zypher (pelo menos 8 caracteres).";
  if (v.length < 8) return provider === "kiwify" ? "Cole o token do webhook da Kiwify (pelo menos 8 caracteres)." : "Cole o Hottok de verificação da Hotmart (pelo menos 8 caracteres).";
  if (v.length > 500 || /\s/.test(v)) return "O código não pode ter espaços nem mais de 500 caracteres.";
  return null;
}
