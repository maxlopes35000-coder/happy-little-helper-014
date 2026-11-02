import { describe, expect, it } from "vitest";
import { categorize, panelCount, parsePreferences, showsInPanel } from "./notifications";

describe("preferências de notificação", () => {
  it("separa os alertas por tipo de regra", () => {
    expect(categorize({ severity: "warning", rule_id: "roas_drop" })).toBe("desempenho");
    expect(categorize({ severity: "critical", rule_id: "no_conversion" })).toBe("conversao");
    expect(categorize({ severity: "critical", rule_id: "tracking_stopped" })).toBe("rastreamento");
    expect(categorize({ severity: "warning", source: "ninja_ai_recommendation" })).toBe("ia");
    expect(categorize({ severity: "info" })).toBe("outros");
  });

  it("sem escolha salva, todo alerta aparece no painel", () => {
    expect(showsInPanel({ severity: "info", rule_id: "roas_drop" }, {})).toBe(true);
  });

  it("painel desligado esconde o tipo inteiro do sino", () => {
    const prefs = parsePreferences([{ category: "desempenho", panel: false, min_severity: "info" }]);
    expect(showsInPanel({ severity: "critical", rule_id: "roas_drop" }, prefs)).toBe(false);
    expect(showsInPanel({ severity: "info", rule_id: "no_conversion" }, prefs)).toBe(true);
  });

  it("'só crítico' esconde atenção e informação daquele tipo", () => {
    const prefs = parsePreferences([{ category: "outros", panel: true, min_severity: "critical" }]);
    expect(showsInPanel({ severity: "warning" }, prefs)).toBe(false);
    expect(showsInPanel({ severity: "critical" }, prefs)).toBe(true);
  });

  it("nível desconhecido conta como crítico para não esconder algo grave", () => {
    const prefs = parsePreferences([{ category: "outros", panel: true, min_severity: "critical" }]);
    expect(showsInPanel({ severity: "estranho" }, prefs)).toBe(true);
  });

  it("o sino conta mostrados e silenciados", () => {
    const prefs = parsePreferences([{ category: "desempenho", panel: false, min_severity: "info" }]);
    expect(panelCount([{ severity: "warning", rule_id: "ctr_drop" }, { severity: "critical", rule_id: "no_conversion" }], prefs)).toEqual({ shown: 1, muted: 1 });
  });
});
