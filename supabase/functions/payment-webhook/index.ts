const encoder = new TextEncoder();

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyStripe(rawBody: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const parts = Object.fromEntries(
    signature.split(",").map((item) => item.split("=", 2) as [string, string]),
  );
  const timestamp = parts.t;
  const received = parts.v1;
  if (!timestamp || !received) return false;

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;

  const expected = await hmacHex(secret, `${timestamp}.${rawBody}`);
  return timingSafeEqual(encoder.encode(expected), encoder.encode(received));
}

async function verifyMercadoPago(
  body: Record<string, unknown>,
  signature: string | null,
  requestId: string | null,
  secret: string,
) {
  if (!signature || !requestId) return false;
  const parts = Object.fromEntries(
    signature.split(",").map((item) => item.split("=", 2) as [string, string]),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  const dataId = String((body.data as Record<string, unknown> | undefined)?.id ?? "").toLowerCase();
  if (!ts || !v1 || !dataId) return false;
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const expected = await hmacHex(secret, manifest);
  return timingSafeEqual(encoder.encode(expected), encoder.encode(v1));
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const url = new URL(request.url);
  const provider = url.searchParams.get("provider");
  if (provider !== "stripe" && provider !== "mercado_pago") {
    return json({ error: "unsupported_provider" }, 400);
  }

  const rawBody = await request.text();
  if (!rawBody) return json({ error: "empty_body" }, 400);

  try {
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const signature = request.headers.get(
      provider === "stripe" ? "stripe-signature" : "x-signature",
    );

    const verified = provider === "stripe"
      ? await verifyStripe(rawBody, signature, Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "")
      : await verifyMercadoPago(
          payload,
          signature,
          request.headers.get("x-request-id"),
          Deno.env.get("MERCADO_PAGO_WEBHOOK_SECRET") ?? "",
        );

    if (!verified) return json({ error: "invalid_signature" }, 401);

    const eventId = provider === "stripe"
      ? String(payload.id ?? "")
      : `${provider}:${String((payload.data as Record<string, unknown> | undefined)?.id ?? "")}`;

    if (!eventId) return json({ error: "missing_event_id" }, 400);

    return json({
      ok: true,
      verified: true,
      provider,
      eventId,
      receivedAt: new Date().toISOString(),
      // The event is returned as canonical input for the reconciliation layer.
      // No client-side secret or credential is ever returned.
      payload,
    });
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
});
