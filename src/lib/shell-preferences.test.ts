import { describe, expect, it } from "vitest";
import { parseShellPreferences } from "./shell-preferences";

describe("preferências da barra superior", () => {
  it("intensidade vai de 0 a 100 e preserva o modo Otimizada", () => {
    expect(parseShellPreferences({ effectIntensity: -10 }).effectIntensity).toBe(0);
    expect(parseShellPreferences({ effectIntensity: 120 }).effectIntensity).toBe(100);
    expect(parseShellPreferences({ effectIntensity: 40, effects: "reduced" })).toMatchObject({ effectIntensity: 40, effects: "reduced" });
    expect(parseShellPreferences({}).effectIntensity).toBe(100);
  });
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
