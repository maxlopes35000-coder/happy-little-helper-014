import { describe, expect, it } from "vitest";
import { adLibraryUrl, competitionFor, isLowTicket, rankProducts, validateProductRow } from "./product-heat";

describe("product-heat", () => {
  it("low ticket is up to 30 by default and needs a price", () => {
    expect(isLowTicket({ price: 30 })).toBe(true);
    expect(isLowTicket({ price: 31 })).toBe(false);
    expect(isLowTicket({ price: null })).toBe(false);
  });
  it("info products come before physical ones", () => {
    const r = rankProducts([{ product_kind: "fisico" as const, sales_signal: 99 }, { product_kind: "info" as const, sales_signal: 1 }]);
    expect(r[0]!.product_kind).toBe("info");
  });
  it("never claims low competition without demand data", () => {
    expect(competitionFor(0, 0).state).toBe("sem_base");
    expect(competitionFor(5, 1).state).toBe("pouca");
    expect(competitionFor(5, 3).state).toBe("alta");
  });
  it("refuses non-https links and bad commission", () => {
    expect(validateProductRow({ platform: "hotmart", product_kind: "info", country_code: "br", title: "X", affiliate_url: "http://a" }).ok).toBe(false);
    expect(validateProductRow({ platform: "hotmart", product_kind: "info", country_code: "br", title: "X", commission_pct: 120 }).ok).toBe(false);
  });
  it("ad library link carries country and term", () => {
    expect(adLibraryUrl("emagrecer", "pt")).toContain("country=PT");
  });
});
