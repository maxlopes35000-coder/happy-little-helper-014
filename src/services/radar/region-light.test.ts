import { describe, expect, it } from "vitest";
import { decidirSemaforo, intensidade, luzesPorPais, type Sinal } from "./region-light";
import type { GlobePoint } from "./globe-points";

const s = (lado: "favor" | "contra", fonte: string, forte = false): Sinal => ({ id: fonte, lado, forte, texto: fonte, fonte });
const now = new Date("2026-11-11T00:00:00Z");
const pt = (o: Partial<GlobePoint>): GlobePoint => ({ key: "k", layer: "busca", iso2: "BR", name: "Brasil", lat: 0, lng: 0, color: "verde", size: 1, brightness: 1, count: 1, label: "", lastCollectedAt: "2026-11-10T23:00:00Z", cadenceMinutes: null, sources: [], trend: null, maxScore: null, nextDate: null, demo: false, ...o });

describe("semáforo por região", () => {
  it("sem dado é cinza, nunca vermelho", () => expect(decidirSemaforo([], null).cor).toBe("cinza"));
  it("2 sinais a favor de fontes diferentes = verde", () => expect(decidirSemaforo([s("favor", "Busca"), s("favor", "Ofertas")], 60).cor).toBe("verde"));
  it("só 1 sinal = amarelo", () => expect(decidirSemaforo([s("favor", "Busca")], 60).cor).toBe("amarelo"));
  it("1 contra forte = vermelho", () => expect(decidirSemaforo([s("favor", "Busca"), s("favor", "Ofertas"), s("contra", "Anúncios", true)], 60).cor).toBe("vermelho"));
  it("dado com mais de 14 dias = amarelo", () => expect(decidirSemaforo([s("favor", "Busca"), s("favor", "Ofertas")], 15 * 1440).cor).toBe("amarelo"));
  it("intensidade 0 sem sinal e cai com a idade", () => { expect(intensidade(0, 10)).toBe(0); expect(intensidade(4, 10)).toBeGreaterThan(intensidade(4, 20 * 1440)); });
  it("saturação acima de 60 registros fica vermelho", () => expect(luzesPorPais([pt({ layer: "anuncios", count: 61 })], now)[0]!.cor).toBe("vermelho"));
  it("demonstração nunca vira cor", () => expect(luzesPorPais([pt({ trend: "alta", demo: true })], now)).toHaveLength(0));
});
