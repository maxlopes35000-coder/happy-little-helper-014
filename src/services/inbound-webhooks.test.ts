import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { eventKey, hmacHex, maskEmail, summarize, testPayload, validateProviderSecret, verifyInbound, webhookBaseOrigin } from "./inbound-webhooks";

const h = (map: Record<string, string> = {}) => ({ get: (n: string) => map[n.toLowerCase()] ?? null });

describe("inbound webhooks — signatures", () => {
  const raw = '{"order_id":"abc","webhook_event_type":"order_approved","order_status":"paid"}';

  it("Kiwify: accepts HMAC-SHA1 of the raw body with the token, refuses any other", async () => {
    const sig = createHmac("sha1", "kiwify-token-123").update(raw).digest("hex");
    expect(await verifyInbound("kiwify", "kiwify-token-123", { raw, url: `https://x/y?signature=${sig}`, headers: h() })).toEqual({ ok: true, signed: true });
    expect(await verifyInbound("kiwify", "outro-token-999", { raw, url: `https://x/y?signature=${sig}`, headers: h() })).toEqual({ ok: false, reason: "invalid_signature" });
    expect(await verifyInbound("kiwify", "kiwify-token-123", { raw: raw + " ", url: `https://x/y?signature=${sig}`, headers: h() })).toEqual({ ok: false, reason: "invalid_signature" });
    expect(await verifyInbound("kiwify", "kiwify-token-123", { raw, url: "https://x/y", headers: h() })).toEqual({ ok: false, reason: "missing_signature" });
  });

  it("Hotmart: X-HOTMART-HOTTOK must equal the saved hottok", async () => {
    expect(await verifyInbound("hotmart", "hottok-abcdef", { raw, url: "https://x/y", headers: h({ "x-hotmart-hottok": "hottok-abcdef" }) })).toEqual({ ok: true, signed: false });
    expect(await verifyInbound("hotmart", "hottok-abcdef", { raw, url: "https://x/y", headers: h({ "x-hotmart-hottok": "hottok-abcdeX" }) })).toEqual({ ok: false, reason: "invalid_token" });
    expect(await verifyInbound("hotmart", "hottok-abcdef", { raw, url: "https://x/y", headers: h() })).toEqual({ ok: false, reason: "missing_token" });
  });

  it("Generic: token required; when a signature is sent it must be HMAC-SHA256 of the body", async () => {
    const secret = "segredo-generico-1";
    const sig = createHmac("sha256", secret).update(raw).digest("hex");
    expect(await verifyInbound("generic", secret, { raw, url: `https://x/y?token=${secret}`, headers: h() })).toEqual({ ok: true, signed: false });
    expect(await verifyInbound("generic", secret, { raw, url: `https://x/y?token=${secret}`, headers: h({ "x-ninja-signature": `sha256=${sig}` }) })).toEqual({ ok: true, signed: true });
    expect(await verifyInbound("generic", secret, { raw, url: `https://x/y?token=${secret}`, headers: h({ "x-ninja-signature": "sha256=00" }) })).toEqual({ ok: false, reason: "invalid_signature" });
    expect(await verifyInbound("generic", secret, { raw, url: "https://x/y?token=errado", headers: h() })).toEqual({ ok: false, reason: "invalid_token" });
  });
});

describe("inbound webhooks — identity and summary", () => {
  it("Kiwify dedupes by order + event type; Hotmart by event id", async () => {
    expect(await eventKey("kiwify", { order_id: "o1", webhook_event_type: "order_approved" }, "{}", h())).toBe("o1:order_approved");
    expect(await eventKey("kiwify", { order_id: "o1", webhook_event_type: "order_refunded" }, "{}", h())).toBe("o1:order_refunded");
    expect(await eventKey("hotmart", { id: "evt-9" }, "{}", h())).toBe("evt-9");
    expect(await eventKey("generic", {}, "{\"a\":1}", h())).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("Hotmart amount comes from purchase.price.value in cents; Kiwify amount is never guessed", () => {
    const hot = summarize("hotmart", { event: "PURCHASE_APPROVED", data: { purchase: { transaction: "HP1", status: "APPROVED", price: { value: 97.9, currency_value: "BRL" } }, product: { name: "Curso" }, buyer: { email: "maria@gmail.com" } } });
    expect(hot).toMatchObject({ event_type: "PURCHASE_APPROVED", order_id: "HP1", amount_cents: 9790, currency: "BRL", buyer: "ma***@gmail.com" });
    const kiw = summarize("kiwify", { order_id: "k1", webhook_event_type: "order_approved", Commissions: { charge_amount: "9700" } });
    expect(kiw.amount_cents).toBeUndefined();
  });

  it("masks e-mails and validates pasted tokens", () => {
    expect(maskEmail("joao@Exemplo.com")).toBe("jo***@exemplo.com");
    expect(maskEmail("sem-arroba")).toBeUndefined();
    expect(validateProviderSecret("kiwify", "curto")).not.toBeNull();
    expect(validateProviderSecret("hotmart", "hottok com espaco")).not.toBeNull();
    expect(validateProviderSecret("hotmart", "hottok-valido-123")).toBeNull();
    expect(validateProviderSecret("generic", "")).toBeNull();
  });

  it("test payloads are marked as tests", () => {
    expect(testPayload("kiwify", "n1")).toMatchObject({ ninja_test: true, webhook_event_type: "order_approved" });
    expect(testPayload("hotmart", "n1")).toMatchObject({ ninja_test: true, event: "PURCHASE_APPROVED" });
  });

  it("outside platforms always get the published address, never the preview", () => {
    expect(webhookBaseOrigin({ hostname: "id-preview--abc.lovable.app", origin: "https://id-preview--abc.lovable.app" })).toBe("https://happy-little-helper-014.lovable.app");
    expect(webhookBaseOrigin({ hostname: "localhost", origin: "http://localhost:8080" })).toBe("https://happy-little-helper-014.lovable.app");
    expect(webhookBaseOrigin({ hostname: "meusite.com", origin: "https://meusite.com" })).toBe("https://meusite.com");
  });
});

describe("zypher webhooks", () => {
  const secret = "zypher-client-secret-123";
  const raw = JSON.stringify({ type: "cashin", status: "confirmed", amount: 123.45, currency: "BRL", e2e: "E1" });
  const req = (ts: string, sig: string) => ({ raw, url: "https://x/api", headers: new Headers({ "x-webhook-timestamp": ts, "x-webhook-signature-v2": sig }) });
  it("accepts a V2 signature over timestamp.body", async () => {
    const sig = await hmacHex("SHA-256", secret, `1800000000.${raw}`);
    expect(await verifyInbound("zypher", secret, req("1800000000", sig), 1800000100)).toEqual({ ok: true, signed: true });
  });
  it("refuses a signature older than 5 minutes", async () => {
    const sig = await hmacHex("SHA-256", secret, `1800000000.${raw}`);
    expect((await verifyInbound("zypher", secret, req("1800000000", sig), 1800000301)).ok).toBe(false);
  });
  it("refuses a wrong secret", async () => {
    const sig = await hmacHex("SHA-256", "other", `1800000000.${raw}`);
    expect((await verifyInbound("zypher", secret, req("1800000000", sig), 1800000000)).ok).toBe(false);
  });
  it("reads amount and currency only as stated", () => {
    const s = summarize("zypher", JSON.parse(raw));
    expect(s.amount_cents).toBe(12345);
    expect(s.currency).toBe("BRL");
  });
});
