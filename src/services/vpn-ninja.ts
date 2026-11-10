/** VPN Ninja: pure rules. The site never acts as a VPN; it only reads the public IP the browser shows. */
export type IpSnapshot = { ip: string; country: string; countryCode: string; city: string; isp: string; at: string };

export type VpnVerdict =
  | { kind: "sem-base"; text: string }
  | { kind: "igual"; text: string }
  | { kind: "trocou-ip"; text: string }
  | { kind: "trocou-pais"; text: string };

/** Compares the current reading with the "VPN off" reading the person saved. */
export function compareSnapshots(base: IpSnapshot | null, now: IpSnapshot): VpnVerdict {
  if (!base) return { kind: "sem-base", text: "Salve uma leitura com a VPN desligada para comparar." };
  if (base.ip === now.ip) return { kind: "igual", text: "Mesmo endereço da leitura sem VPN: a VPN não está mudando sua saída." };
  if (base.countryCode !== now.countryCode)
    return { kind: "trocou-pais", text: `Saída mudou de ${base.country} para ${now.country}: a VPN está ativa.` };
  return { kind: "trocou-ip", text: "Endereço mudou, mas o país é o mesmo: provável VPN com servidor no seu país." };
}

/** Parses the ipwho.is reply; returns null when the reply is not usable (never invents fields). */
export function parseIpReply(raw: unknown, at: string): IpSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.success === false || typeof r.ip !== "string" || !r.ip) return null;
  const conn = (r.connection ?? {}) as Record<string, unknown>;
  const s = (v: unknown) => (typeof v === "string" && v ? v : "—");
  return { ip: r.ip, country: s(r.country), countryCode: s(r.country_code), city: s(r.city), isp: s(conn.isp), at };
}

export type VpnGuide = { id: string; name: string; url: string; freePlan: boolean; changesCountry: boolean; note: string };

/** Official links only. Prices change: the screen always sends to the official page instead of showing a number. */
export const VPN_GUIDES: VpnGuide[] = [
  { id: "proton", name: "Proton VPN", url: "https://protonvpn.com", freePlan: true, changesCountry: true, note: "Plano grátis com poucos países; pago libera todos os servidores." },
  { id: "mullvad", name: "Mullvad", url: "https://mullvad.net", freePlan: false, changesCountry: true, note: "Não pede e-mail; preço único mensal no site oficial." },
  { id: "windscribe", name: "Windscribe", url: "https://windscribe.com", freePlan: true, changesCountry: true, note: "Plano grátis com limite mensal de dados." },
  { id: "warp", name: "Cloudflare WARP (1.1.1.1)", url: "https://one.one.one.one", freePlan: true, changesCountry: false, note: "Protege a conexão em Wi-Fi público, mas não troca o país." },
];
