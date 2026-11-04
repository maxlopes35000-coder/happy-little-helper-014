/**
 * "Testar tudo" (/diagnostico/conexoes): turns the server's readiness facts into one row per
 * integration with five checks — the server answered, required secret names exist, return address,
 * permission to write in the project, and account/token state. Pure; tested.
 */
import type { ConnectSetup } from "./connect-setup";
import { SECRET_REQUIREMENTS } from "./project-secrets";

export type Tone = "verde" | "amarelo" | "vermelho" | "cinza";

export type SelfTestInput = {
  id: string;
  name: string;
  status: "connected" | "configured" | "not_connected" | "error" | "soon";
  auth: string;
  reason?: string | undefined;
  setup?: ConnectSetup | undefined;
};

export type Check = { label: string; tone: Tone; detail: string };
export type SelfTestRow = { id: string; name: string; tone: Tone; checks: Check[]; cause: string; fix: { label: string; to: "/integrations" | "/permissoes" } | null };

const WORST: Tone[] = ["vermelho", "amarelo", "verde", "cinza"];
function worst(tones: Tone[]): Tone {
  const relevant = tones.filter((t): t is Exclude<Tone, "cinza"> => t !== "cinza");
  if (!relevant.length) return "cinza";
  return WORST.find((t) => (relevant as Tone[]).includes(t)) ?? "cinza";
}

export function buildSelfTest(items: readonly SelfTestInput[], facts: { presentSecretNames: ReadonlySet<string>; canWrite: boolean }): SelfTestRow[] {
  return items.map((item) => {
    if (item.status === "soon") {
      return { id: item.id, name: item.name, tone: "cinza", checks: [{ label: "Disponibilidade", tone: "cinza", detail: "Em breve: ainda não construída." }], cause: "Esta integração ainda não foi construída.", fix: null };
    }
    const checks: Check[] = [{ label: "Servidor responde", tone: "verde", detail: "A verificação do servidor respondeu agora." }];

    const req = SECRET_REQUIREMENTS.find((r) => r.integrationId === item.id);
    const platform = item.setup?.kind === "plataforma";
    if (platform) {
      checks.push({ label: "Segredos", tone: "verde", detail: "Usa a conexão da plataforma (nenhuma chave sua é necessária)." });
    } else if (req) {
      const missing = req.names.filter((n) => !facts.presentSecretNames.has(n));
      checks.push(missing.length
        ? { label: "Segredos", tone: item.status === "connected" ? "verde" : "amarelo", detail: item.status === "connected" ? "Conectado por outro caminho." : `Faltam: ${missing.join(", ")}` }
        : { label: "Segredos", tone: "verde", detail: `Presentes: ${req.names.join(", ")}` });
    } else {
      checks.push({ label: "Segredos", tone: "cinza", detail: "Não precisa de chave no servidor." });
    }

    const setup = item.setup;
    if (setup?.kind === "endereco_retorno") checks.push({ label: "Endereço de retorno", tone: "vermelho", detail: `O Google recusa este endereço: ${setup.redirectUri}` });
    else if (setup?.kind === "pronto") checks.push({ label: "Endereço de retorno", tone: "verde", detail: "Aceito pelo provedor (ou não exigido)." });
    else checks.push({ label: "Endereço de retorno", tone: "cinza", detail: "Não se aplica agora." });

    checks.push(facts.canWrite
      ? { label: "Permissão para gravar", tone: "verde", detail: "Seu papel pode gravar dados neste projeto." }
      : { label: "Permissão para gravar", tone: "vermelho", detail: "Seu papel só permite ver; peça a um Dono/Admin." });

    const accountTone: Tone = item.status === "connected" ? "verde" : item.status === "configured" ? "amarelo" : item.status === "error" ? "vermelho" : "amarelo";
    const accountDetail = item.status === "connected" ? "Conta verificada agora." : item.status === "configured" ? (item.reason ?? "Configurada, sem prova externa ainda.") : item.status === "error" ? (item.reason ?? "O provedor recusou a conexão.") : "Ainda não conectada.";
    checks.push({ label: "Conta / token", tone: accountTone, detail: accountDetail });

    const tone = worst(checks.map((c) => c.tone));
    const firstBad = checks.find((c) => c.tone === "vermelho") ?? checks.find((c) => c.tone === "amarelo");
    const cause = firstBad ? `${firstBad.label}: ${firstBad.detail}` : "Tudo certo nesta integração.";
    const fix: SelfTestRow["fix"] = tone === "verde" ? null : facts.canWrite ? { label: "Corrigir", to: "/integrations" } : { label: "Ver papéis", to: "/permissoes" };
    return { id: item.id, name: item.name, tone, checks, cause, fix };
  });
}

export function summarizeSelfTest(rows: readonly SelfTestRow[]): Record<Tone, number> {
  const out: Record<Tone, number> = { verde: 0, amarelo: 0, vermelho: 0, cinza: 0 };
  for (const r of rows) out[r.tone] += 1;
  return out;
}
