import { describe, expect, it } from "vitest";
import { normalizeAdMetrics } from "./ads-metrics-normalizer";

describe("media guardrail contracts",()=>{
  it("fails closed for missing conversion denominator",()=>{
    const m=normalizeAdMetrics({spend:100,clicks:10,conversions:0});
    expect(m.cpa).toBeNull();
    expect(m.roas).toBeNull();
  });
  it("never invents revenue for guardrail decisions",()=>{
    const m=normalizeAdMetrics({spend:100,clicks:10,conversions:2});
    expect(m.revenue).toBeNull();
    expect(m.roas).toBeNull();
  });
});
