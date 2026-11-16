import { describe, expect, it } from "vitest";
import { nivelDemanda } from "./VisaoGeralVivo";
describe("nivelDemanda", () => {
  it("usa só a nota real", () => { expect(nivelDemanda(85)).toBe("alta"); expect(nivelDemanda(50)).toBe("média"); expect(nivelDemanda(10)).toBe("baixa"); expect(nivelDemanda(null)).toBeNull(); expect(nivelDemanda(NaN)).toBeNull(); });
});
