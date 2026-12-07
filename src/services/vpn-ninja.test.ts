import { describe, expect, it } from "vitest";
import { compareSnapshots, parseIpReply, parseIpapiReply, scorePrivacidade, type IpSnapshot } from "./vpn-ninja";
const snap = (ip: string, cc: string): IpSnapshot => ({ ip, country: cc, countryCode: cc, city: "—", isp: "—", at: "2026-11-10T00:00:00Z" });
describe("vpn-ninja", () => {
  it("sem base pede leitura sem VPN", () => expect(compareSnapshots(null, snap("1.1.1.1", "BR")).kind).toBe("sem-base"));
  it("mesmo IP = VPN não muda saída", () => expect(compareSnapshots(snap("1.1.1.1", "BR"), snap("1.1.1.1", "BR")).kind).toBe("igual"));
  it("país diferente = VPN ativa", () => expect(compareSnapshots(snap("1.1.1.1", "BR"), snap("2.2.2.2", "US")).kind).toBe("trocou-pais"));
  it("IP diferente mesmo país", () => expect(compareSnapshots(snap("1.1.1.1", "BR"), snap("2.2.2.2", "BR")).kind).toBe("trocou-ip"));
  it("resposta com falha vira null", () => expect(parseIpReply({ success: false }, "x")).toBeNull());
  it("segunda fonte também é lida", () => {
    const s = parseIpapiReply({ ip: "9.9.9.9", country_name: "Brasil", country_code: "BR", city: "SP", org: "ISP" }, "agora");
    expect(s?.ip).toBe("9.9.9.9");
    expect(s?.countryCode).toBe("BR");
  });
  it("VPN com país novo e WebRTC igual fica forte", () => {
    const r = scorePrivacidade({ base: snap("1.1.1.1", "BR"), now: snap("2.2.2.2", "US"), webrtc: ["2.2.2.2"] });
    expect(r.level).toBe("forte");
    expect(r.score).toBeGreaterThanOrEqual(85);
  });
  it("WebRTC com IP diferente reduz a nota", () => {
    const r = scorePrivacidade({ base: snap("1.1.1.1", "BR"), now: snap("2.2.2.2", "US"), webrtc: ["3.3.3.3"] });
    expect(r.notas.join(" ")).toContain("vazamento");
    expect(r.level).not.toBe("forte");
  });
});
