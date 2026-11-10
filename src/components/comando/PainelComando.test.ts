import { describe, expect, it } from "vitest";
import { haQuanto } from "./PainelComando";
const agora = Date.parse("2026-11-10T12:00:00Z");
describe("haQuanto", () => {
  it("menos de 1 min = agora", () => expect(haQuanto("2026-11-10T11:59:40Z", agora)).toBe("agora"));
  it("minutos", () => expect(haQuanto("2026-11-10T11:48:00Z", agora)).toBe("há 12 min"));
  it("horas", () => expect(haQuanto("2026-11-10T09:00:00Z", agora)).toBe("há 3 h"));
});
