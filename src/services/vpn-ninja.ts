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

/** Parses ipapi.co as a second source; the screen never depends on a single provider. */
export function parseIpapiReply(raw: unknown, at: string): IpSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.error === true || typeof r.ip !== "string" || !r.ip) return null;
  const s = (v: unknown) => (typeof v === "string" && v ? v : "—");
  return {
    ip: r.ip,
    country: s(r.country_name),
    countryCode: s(r.country_code),
    city: s(r.city),
    isp: s(r.org),
    at,
  };
}

export type PrivacyLevel = "critico" | "exposto" | "protegido" | "forte";

export type PrivacyScore = {
  score: number;
  level: PrivacyLevel;
  notas: string[];
};

/**
 * Score de exposição: só usa o que foi observado (IP atual, base sem VPN e vazamentos WebRTC).
 * Não promete anonimato; aponta o que ainda entrega a saída real.
 */
export function scorePrivacidade(input: {
  base: IpSnapshot | null;
  now: IpSnapshot | null;
  webrtc: readonly string[];
}): PrivacyScore {
  const { base, now, webrtc } = input;
  if (!now) return { score: 0, level: "critico", notas: ["Sem leitura de IP agora: não há como avaliar a saída."] };

  const notas: string[] = [];
  let score = 55;

  if (!base) {
    notas.push("Salve uma leitura com a VPN desligada para comparar a troca de saída.");
  } else if (base.ip === now.ip) {
    score -= 25;
    notas.push("O IP é o mesmo da leitura sem VPN: a VPN não está mudando sua saída.");
  } else {
    score += 20;
    notas.push("O IP mudou em relação à leitura sem VPN.");
    if (base.countryCode !== now.countryCode) {
      score += 15;
      notas.push(`O país de saída mudou (${base.countryCode} → ${now.countryCode}).`);
    } else {
      notas.push("O país de saída continuou o mesmo; troque de servidor se quiser outra jurisdição.");
    }
  }

  const publicos = webrtc.filter((ip) => !ip.startsWith("10.") && !ip.startsWith("192.168.") && !/^172\.(1[6-9]|2\d|3[01])\./.test(ip) && !ip.startsWith("127."));
  if (publicos.length === 0) {
    notas.push(webrtc.length === 0
      ? "O teste WebRTC não retornou candidatos (pode estar bloqueado); isso não confirma ausência de vazamento."
      : "Nenhum IP público apareceu no WebRTC; a saída observada continua sendo a da VPN.");
  } else if (publicos.every((ip) => ip === now.ip)) {
    score += 5;
    notas.push("O WebRTC mostrou o mesmo IP da VPN; não há vazamento de saída diferente.");
  } else {
    score -= 35;
    notas.push("O WebRTC revelou um IP diferente da VPN: há vazamento de rede a corrigir.");
  }

  const final = Math.min(100, Math.max(0, score));
  const level: PrivacyLevel = final >= 85 ? "forte" : final >= 60 ? "protegido" : final >= 35 ? "exposto" : "critico";
  return { score: final, level, notas };
}


export type VpnGuide = { id: string; name: string; url: string; freePlan: boolean; changesCountry: boolean; note: string };

/** Official links only. Prices change: the screen always sends to the official page instead of showing a number. */
export const VPN_GUIDES: VpnGuide[] = [
  { id: "proton", name: "Proton VPN", url: "https://protonvpn.com", freePlan: true, changesCountry: true, note: "Plano grátis com poucos países; pago libera todos os servidores." },
  { id: "mullvad", name: "Mullvad", url: "https://mullvad.net", freePlan: false, changesCountry: true, note: "Não pede e-mail; preço único mensal no site oficial." },
  { id: "windscribe", name: "Windscribe", url: "https://windscribe.com", freePlan: true, changesCountry: true, note: "Plano grátis com limite mensal de dados." },
  { id: "warp", name: "Cloudflare WARP (1.1.1.1)", url: "https://one.one.one.one", freePlan: true, changesCountry: false, note: "Protege a conexão em Wi-Fi público, mas não troca o país." },
];
