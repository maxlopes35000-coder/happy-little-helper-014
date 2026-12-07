import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { navigationRegistry, tabStatus } from "./navigation-registry";

// TanStack Router generates this manifest from src/routes. A menu destination is not valid
// merely because it is a string: it must also exist in the generated route tree.
const routeTreeSource = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const registeredRoutePaths = new Set(
  [...routeTreeSource.matchAll(/\\bpath:\\s*'([^']+)'/g)].map((match) => match[1]),
);

function routePath(destination: string | undefined): string | undefined {
  if (!destination) return undefined;
  return destination.split("?")[0];
}

describe("cobertura real das rotas do menu", () => {
  it("toda rota de módulo marcada como ativa existe no route tree gerado", () => {
    const missing: string[] = [];

    for (const module of navigationRegistry) {
      if (module.status !== "soon" && module.to) {
        const path = routePath(module.to);
        if (path && !registeredRoutePaths.has(path)) missing.push(`${module.id}: ${path}`);
      }

      for (const tab of module.tabs ?? []) {
        if (tabStatus(module, tab) === "soon" || !tab.to) continue;
        const path = routePath(tab.to);
        if (path && !registeredRoutePaths.has(path)) missing.push(`${module.id}/${tab.id}: ${path}`);
      }
    }

    expect(missing, `Destinos do menu sem rota gerada: ${missing.join(", ")}`).toEqual([]);
  });

  it("a rota gerada usada por abas com query string tem caminho base registrado", () => {
    const destinations = navigationRegistry.flatMap((module) =>
      (module.tabs ?? [])
        .filter((tab) => tabStatus(module, tab) !== "soon" && tab.to?.includes("?"))
        .map((tab) => routePath(tab.to)),
    );

    for (const path of destinations) {
      expect(path && registeredRoutePaths.has(path), `Rota base ausente: ${path}`).toBe(true);
    }
  });
});
