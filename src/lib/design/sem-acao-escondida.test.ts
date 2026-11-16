import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** D3: nenhuma ação pode ficar invisível até passar o mouse (no celular não existe hover). */
function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

describe("ações sempre visíveis", () => {
  it("nenhum botão usa opacity-0/invisible que só aparece no hover", () => {
    const proibido = /className="[^"]*(?:\bopacity-0\b[^"]*group-hover:opacity-100|\binvisible\b[^"]*group-hover:visible)[^"]*"/;
    const culpados = arquivos("src").filter((f) => readFileSync(f, "utf8").split("\n").some((l) => /<button|<Botao|<a /.test(l) && proibido.test(l)));
    expect(culpados).toEqual([]);
  });
});
