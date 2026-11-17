import { describe, expect, it } from "vitest";
import { parseShellPreferences } from "./shell-preferences";
describe("sidebar preference", () => {
  it("defaults open and remembers collapsed", () => {
    expect(parseShellPreferences({}).sidebarCollapsed).toBe(false);
    expect(parseShellPreferences({ sidebarCollapsed: true }).sidebarCollapsed).toBe(true);
    expect(parseShellPreferences({ sidebarCollapsed: "yes" }).sidebarCollapsed).toBe(false);
  });
});
