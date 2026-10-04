import { describe, expect, it } from "vitest";
import { probeLanding } from "./campaign-landing-probe.server";
describe("C1 landing probe", () => {
  it("extracts public landing signals", async () => {
    const result = await probeLanding("https://example.com", async () => new Response("<html><head><title>Oferta</title><meta name=\"description\" content=\"Oferta de tráfego\"></head><body><h1>Gestão de tráfego</h1></body></html>", { status: 200 }), () => 1000);
    expect(result.reachable).toBe(true); expect(result.status).toBe(200); expect(result.hasTitle).toBe(true); expect(result.hasMetaDescription).toBe(true); expect(result.https).toBe(true); expect(result.responseMs).toBe(0);
  });
  it("fails closed for private landing targets", async () => { const result = await probeLanding("http://127.0.0.1"); expect(result.reachable).toBe(false); expect(result.error).toContain("bloqueado"); });
  it("rejects unsafe redirect targets", async () => { const result = await probeLanding("https://example.com", async () => new Response("", { status: 302, headers: { location: "http://192.168.1.10/admin" } })); expect(result.reachable).toBe(false); expect(result.error).toContain("bloqueado"); });
});