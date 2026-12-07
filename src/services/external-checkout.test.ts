import { describe, expect, it } from "vitest";
import {
  detectPlatform,
  monthlyCents,
  monthsPerCycle,
  parseExternalCheckout,
  readExternalCheckout,
  subscriptionStatusLabel,
  summarizeSubscriptions,
  withExternalCheckout,
} from "./external-checkout";

describe("parseExternalCheckout", () => {
  it("aceita https público de plataforma conhecida", () => {
    const parsed = parseExternalCheckout("https://pay.kiwify.com.br/abc123");
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.url).toBe("https://pay.kiwify.com.br/abc123");
      expect(parsed.platform).toBe("kiwify");
    }
  });

  it("recusa http, link vazio e endereço local", () => {
    expect(parseExternalCheckout("http://pay.hotmart.com/x").ok).toBe(false);
    expect(parseExternalCheckout("").ok).toBe(false);
    expect(parseExternalCheckout("https://localhost/checkout").ok).toBe(false);
    expect(parseExternalCheckout("https://192.168.0.10/checkout").ok).toBe(false);
  });

  it("recusa credenciais embutidas e domínio sem ponto", () => {
    expect(parseExternalCheckout("https://user:pass@pay.hotmart.com/x").ok).toBe(false);
    expect(parseExternalCheckout("https://checkout/x").ok).toBe(false);
  });

  it("não deixa passar link acima do limite", () => {
    expect(parseExternalCheckout(`https://pay.hotmart.com/${"a".repeat(2100)}`).ok).toBe(false);
  });
});

describe("detectPlatform", () => {
  it("identifica pelos subdomínios e pelo domínio raiz", () => {
    expect(detectPlatform("https://pay.hotmart.com/x")).toBe("hotmart");
    expect(detectPlatform("https://hotmart.com/x")).toBe("hotmart");
    expect(detectPlatform("https://sun.eduzz.com/x")).toBe("eduzz");
    expect(detectPlatform("https://buy.stripe.com/x")).toBe("stripe");
    expect(detectPlatform("https://mpago.la/x")).toBe("mercadopago");
  });

  it("não confunde domínio parecido e cai em outro", () => {
    expect(detectPlatform("https://hotmart.evil.example/x")).toBe("outro");
    expect(detectPlatform("https://notkiwify.com.br/x")).toBe("outro");
    expect(detectPlatform("texto solto")).toBe("outro");
  });
});

describe("metadata do conector", () => {
  it("grava e lê preservando as outras chaves", () => {
    const next = withExternalCheckout({ tags: ["x"] }, { url: "https://pay.hotmart.com/a", platform: "hotmart", savedAt: "2026-01-01T00:00:00.000Z" });
    expect(next["tags"]).toEqual(["x"]);
    const read = readExternalCheckout(next);
    expect(read?.platform).toBe("hotmart");
  });

  it("descarta conector salvo inválido", () => {
    expect(readExternalCheckout({ externalCheckout: { url: "http://local/x" } })).toBeNull();
    expect(readExternalCheckout(null)).toBeNull();
    expect(readExternalCheckout({})).toBeNull();
  });

  it("remove a chave ao limpar", () => {
    const next = withExternalCheckout({ externalCheckout: { url: "x" }, outro: 1 }, null);
    expect(next["externalCheckout"]).toBeUndefined();
    expect(next["outro"]).toBe(1);
  });
});

describe("recorrência", () => {
  it("normaliza ciclos para mês", () => {
    expect(monthlyCents(9000, "month")).toBe(9000);
    expect(monthlyCents(90000, "year")).toBe(7500);
    expect(monthlyCents(1000, "week")).toBe(4286);
    expect(monthlyCents(3000, "month", 3)).toBe(1000);
    expect(monthsPerCycle("decade")).toBeNull();
    expect(monthlyCents(1000, "decade")).toBeNull();
  });

  it("resume só o que está ativo e não cancelado no fim do ciclo", () => {
    const summary = summarizeSubscriptions([
      { status: "active", amount_cents: 5000, currency: "BRL", interval: "month", interval_count: 1, cancel_at_period_end: false },
      { status: "active", amount_cents: 2000, currency: "BRL", interval: "month", interval_count: 1, cancel_at_period_end: true },
      { status: "past_due", amount_cents: 9000, currency: "BRL", interval: "month", interval_count: 1, cancel_at_period_end: false },
      { status: "canceled", amount_cents: 9000, currency: "BRL", interval: "month", interval_count: 1, cancel_at_period_end: false },
    ]);
    expect(summary.active).toBe(2);
    expect(summary.pastDue).toBe(1);
    expect(summary.canceled).toBe(1);
    expect(summary.mrrCents).toBe(5000);
    expect(summary.byCurrency.get("BRL")).toBe(5000);
  });

  it("traduz status conhecidos e mantém desconhecido", () => {
    expect(subscriptionStatusLabel("past_due")).toBe("Pagamento atrasado");
    expect(subscriptionStatusLabel("weird")).toBe("weird");
  });
});
