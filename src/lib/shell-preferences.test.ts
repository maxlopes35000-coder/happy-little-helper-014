import { describe, expect, it } from "vitest";
import { parseShellPreferences } from "./shell-preferences";

describe("preferências da barra superior", () => {
  it("som começa desligado", () => {
    expect(parseShellPreferences({}).sound).toBe(false);
    expect(parseShellPreferences({ sound: "true" }).sound).toBe(false);
  });

  it("modo de exibição padrão é Automático e aceita só Automático/Celular/Computador", () => {
    expect(parseShellPreferences({}).displayMode).toBe("auto");
    expect(parseShellPreferences({ displayMode: "mobile" }).displayMode).toBe("mobile");
    expect(parseShellPreferences({ displayMode: "tablet" }).displayMode).toBe("auto");
  });

  it("efeitos aceitam só Completo/Reduzido/Desligado", () => {
    expect(parseShellPreferences({ effects: "off" }).effects).toBe("off");
    expect(parseShellPreferences({ effects: "max" }).effects).toBe("full");
  });
});
