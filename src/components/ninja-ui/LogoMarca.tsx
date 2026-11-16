import { marca } from "@/lib/design/marcas";
/** D3 · selo da plataforma (sigla + cor). Não usa arquivo de logo de terceiros. */
export function LogoMarca({ id, tamanho = 28 }: { id: string; tamanho?: number }) {
  const m = marca(id);
  return <span role="img" aria-label={m.nome} title={m.nome} className="inline-grid shrink-0 place-items-center rounded-md font-bold ring-1 ring-white/20" style={{ width: tamanho, height: tamanho, background: m.cor, color: m.texto, fontSize: tamanho * 0.38 }}>{m.sigla}</span>;
}
