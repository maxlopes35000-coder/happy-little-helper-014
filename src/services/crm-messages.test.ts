import { describe, expect, it } from "vitest";
import { eligibility, fillTemplate, internationalDigits, mailtoLink, whatsappLink } from "./crm-messages";

const base = { id: "1", name: "Ana Souza", email: "ana@site.com", phone: "+55 11 91234-5678", consent_status: "granted", tags: [] };

describe("crm messages", () => {
  it("preenche nome e primeiro nome", () => {
    expect(fillTemplate("Oi {primeiro_nome}, tudo bem? ({nome})", base)).toEqual({ text: "Oi Ana, tudo bem? (Ana Souza)", missing: [] });
  });

  it("sem nome avisa e não inventa", () => {
    const r = fillTemplate("Oi {primeiro_nome}, tudo bem?", { name: null, email: "x@y.com" });
    expect(r.text).toBe("Oi, tudo bem?");
    expect(r.missing).toEqual(["nome"]);
  });

  it("WhatsApp exige código do país; nunca adivinha +55", () => {
    expect(internationalDigits("+55 11 91234-5678")).toBe("5511912345678");
    expect(internationalDigits("0055 11 91234-5678")).toBe("5511912345678");
    expect(internationalDigits("11 91234-5678")).toBeNull();
    expect(whatsappLink("+351 912 345 678", "olá")).toBe("https://wa.me/351912345678?text=ol%C3%A1");
  });

  it("só quem aceitou receber entra", () => {
    expect(eligibility({ ...base, consent_status: "unknown" }, "email").ok).toBe(false);
    expect(eligibility({ ...base, consent_status: "revoked" }, "whatsapp").ok).toBe(false);
    expect(eligibility(base, "email").ok).toBe(true);
    expect(eligibility({ ...base, phone: "11 91234-5678" }, "whatsapp").reason).toContain("código do país");
  });

  it("monta link de e-mail com assunto", () => {
    expect(mailtoLink("ana@site.com", "Novidade", "Oi Ana")).toBe("mailto:ana@site.com?subject=Novidade&body=Oi%20Ana");
    expect(mailtoLink("inválido", null, "x")).toBeNull();
  });
});
