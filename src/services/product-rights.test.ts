import { describe, expect, it } from "vitest";
import { evaluateRights, validateRightsInput } from "./product-rights";
import { dedupeKey, forcedUnknownRights, sourceForUrl } from "./product-sources";

const today = new Date("2026-11-04T12:00:00Z");

describe("product rights", () => {
  it("never allows selling with unknown rights, free distribution or protected material", () => {
    for (const c of ["unknown", "free_no_resale", "protected"] as const) {
      const v = evaluateRights({ rights_class: c, can_resell: true, license_doc_url: "https://x.com/l", verified_at: "2026-11-01", confirmed: true }, today);
      expect(v.canSell).toBe(false);
      expect(v.canStoreFiles).toBe(false);
      expect(v.canAnalyze).toBe(true);
    }
  });

  it("a verified resale class still needs the license document, the date and the person's confirmation", () => {
    expect(evaluateRights({ rights_class: "resale_verified", can_resell: true, verified_at: "2026-11-01", confirmed: true }, today).canSell).toBe(false);
    expect(evaluateRights({ rights_class: "resale_verified", can_resell: true, license_doc_url: "https://x.com/l", verified_at: "2026-11-01", confirmed: false }, today).canSell).toBe(false);
    expect(evaluateRights({ rights_class: "resale_verified", can_resell: true, license_doc_url: "https://x.com/l", verified_at: "2026-11-01", confirmed: true }, today).canSell).toBe(true);
  });

  it("a PLR license that does not grant resale cannot be sold", () => {
    expect(evaluateRights({ rights_class: "plr_verified", can_resell: false, license_doc_url: "https://x.com/l", verified_at: "2026-11-01", confirmed: true }, today).canSell).toBe(false);
  });

  it("an expired license blocks the sale", () => {
    const v = evaluateRights({ rights_class: "mrr_verified", can_resell: true, license_doc_url: "https://x.com/l", verified_at: "2025-01-01", valid_until: "2026-10-31", confirmed: true }, today);
    expect(v.canSell).toBe(false);
    expect(v.reasons.join(" ")).toMatch(/venceu/);
  });

  it("own content needs the authorship confirmation", () => {
    expect(evaluateRights({ rights_class: "own_content", confirmed: false }, today).canSell).toBe(false);
    expect(evaluateRights({ rights_class: "own_content", confirmed: true }, today).canSell).toBe(true);
  });

  it("verified classes require a license document url in the form", () => {
    expect(validateRightsInput({ rights_class: "public_domain_verified" }).license_doc_url).toBeTruthy();
    expect(validateRightsInput({ rights_class: "unknown" }).license_doc_url).toBeUndefined();
  });
});

describe("product sources", () => {
  it("Drive de Pobre links are recognized and stay with unknown rights", () => {
    expect(sourceForUrl("https://www.drivedepobre.com/livros/abc")).toBe("drive_de_pobre");
    expect(forcedUnknownRights("drive_de_pobre")).toBe(true);
    expect(sourceForUrl("https://exemplo.com/x")).toBe("url_manual");
  });

  it("duplicate detection ignores case, punctuation, www and trailing slash", () => {
    expect(dedupeKey("Guia de Excel!", "https://www.site.com/p/")).toBe(dedupeKey("guia de excel", "http://site.com/p"));
    expect(dedupeKey("Guia A", null)).not.toBe(dedupeKey("Guia B", null));
  });
});
