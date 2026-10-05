import { describe, expect, it } from "vitest";
import { formatMoneyLocalized, formatDateTimeLocalized, getMessages, setLocaleSettings } from "./runtime";

describe("C14 globalization runtime", () => {
  it("supports pt-BR, English and Spanish message packs", () => {
    expect(getMessages("pt-BR").app.commandCenter).toBe("CENTRAL DE COMANDO");
    expect(getMessages("en-US").app.commandCenter).toBe("COMMAND CENTER");
    expect(getMessages("es-ES").app.commandCenter).toBe("CENTRO DE COMANDO");
  });
  it("formats currency without silently mixing currency codes", () => {
    setLocaleSettings({ locale: "pt-BR", currency: "BRL", timezone: "America/Sao_Paulo", country: "BR" });
    expect(formatMoneyLocalized(123456)).toContain("R$");
    setLocaleSettings({ locale: "en-US", currency: "USD", timezone: "America/New_York", country: "US" });
    expect(formatMoneyLocalized(123456)).toContain("$");
  });
  it("formats dates with an explicit timezone", () => {
    setLocaleSettings({ locale: "pt-BR", currency: "BRL", timezone: "America/Sao_Paulo", country: "BR" });
    expect(formatDateTimeLocalized("2026-01-01T03:00:00.000Z")).toContain("01/01/2026");
  });
});
