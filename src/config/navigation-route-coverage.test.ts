import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { navigationRegistry, tabStatus } from "./navigation-registry";

const routeTreeSource = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const registeredRoutePaths = new Set(
  [...routeTreeSource.matchAll(/\bpath:\s*'([^']+)'/g)].map((match) => match[1]),
);

function routePath(destination: string | undefined): string | undefined {
  return destination?.split("?")[0];
}

describe("cobertura real das rotas do menu", () => {
  it("toda rota de módulo e aba ativa existe no route tree gerado", () => {
    const missing: string[] = [];
    for (const module of navigationRegistry) {
      if (module.status !== "soon" && module.to) {
        const path = routePath(module.to);
        if (path && !registeredRoutePaths.has(path)) missing.push(module.id + ": " + path);
      }
      for (const tab of module.tabs ?? []) {
        if (tabStatus(module, tab) === "soon" || !tab.to) continue;
        const path = routePath(tab.to);
        if (path && !registeredRoutePaths.has(path)) missing.push(module.id + "/" + tab.id + ": " + path);
      }
    }
    expect(missing, "Destinos do menu sem rota gerada: " + missing.join(", ")).toEqual([]);
  });

  it("abas com query string usam uma rota base registrada", () => {
    const destinations = navigationRegistry.flatMap((module) =>
      (module.tabs ?? [])
        .filter((tab) => tabStatus(module, tab) !== "soon" && tab.to?.includes("?"))
        .map((tab) => routePath(tab.to)),
    );
    for (const path of destinations) {
      expect(path && registeredRoutePaths.has(path), "Rota base ausente: " + path).toBe(true);
    }
  });
});
