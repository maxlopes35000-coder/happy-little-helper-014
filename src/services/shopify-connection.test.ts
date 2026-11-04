import { describe, expect, it } from "vitest";
import { normalizeShopDomain, planShopifyAuth, shopifyVerdict } from "./shopify-connection";

describe("normalizeShopDomain", () => {
  it("accepts the store name, the .myshopify.com address and a pasted admin link", () => {
    expect(normalizeShopDomain("minhaloja")).toBe("minhaloja.myshopify.com");
    expect(normalizeShopDomain("MinhaLoja.myshopify.com")).toBe("minhaloja.myshopify.com");
    expect(normalizeShopDomain("https://minhaloja.myshopify.com/admin/orders")).toBe("minhaloja.myshopify.com");
  });
  it("refuses custom domains and empty values", () => {
    expect(normalizeShopDomain("www.minhaloja.com.br")).toBeNull();
    expect(normalizeShopDomain("")).toBeNull();
  });
});

describe("planShopifyAuth", () => {
  it("prefers Client ID + Client secret (Dev Dashboard apps)", () => {
    const plan = planShopifyAuth(new Set(["SHOPIFY_STORE_DOMAIN", "SHOPIFY_CLIENT_ID", "SHOPIFY_CLIENT_SECRET", "SHOPIFY_ADMIN_ACCESS_TOKEN"]), "loja");
    expect(plan).toEqual({ kind: "client_credentials", domain: "loja.myshopify.com" });
  });
  it("accepts the fixed token of an old custom app", () => {
    expect(planShopifyAuth(new Set(["SHOPIFY_STORE_DOMAIN", "SHOPIFY_ADMIN_ACCESS_TOKEN"]), "loja").kind).toBe("legacy_token");
  });
  it("lists exactly what is missing", () => {
    expect(planShopifyAuth(new Set(), undefined)).toEqual({ kind: "missing", missing: ["SHOPIFY_STORE_DOMAIN", "SHOPIFY_CLIENT_ID", "SHOPIFY_CLIENT_SECRET"], invalidDomain: false });
    expect(planShopifyAuth(new Set(["SHOPIFY_STORE_DOMAIN", "SHOPIFY_CLIENT_ID", "SHOPIFY_CLIENT_SECRET"]), "minhaloja.com.br")).toEqual({ kind: "missing", missing: [], invalidDomain: true });
  });
});

describe("shopifyVerdict", () => {
  it("only a 200 with the shop name is connected", () => {
    expect(shopifyVerdict("shop", 200, { data: { shop: { name: "Loja X" } } })).toEqual({ status: "connected", shopName: "Loja X" });
    expect(shopifyVerdict("shop", 200, { data: {} }).status).toBe("error");
  });
  it("explains refused keys", () => {
    expect(shopifyVerdict("token", 401, null).reason).toContain("Client ID");
    expect(shopifyVerdict("shop", 404, null).reason).toContain("Loja não encontrada");
  });
});
