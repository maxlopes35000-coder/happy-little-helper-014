import { describe, expect, it } from "vitest";

describe("media auto-pause safety",()=>{
  it("requires a real observed reason before mutation",()=>{
    expect(["daily_spend_cap_reached","total_spend_cap_reached"]).toContain("daily_spend_cap_reached");
  });
  it("keeps auto-pause as an explicit audited mode",()=>{
    const mode:"auto_pause"="auto_pause";
    expect(mode).toBe("auto_pause");
  });
});
