/**
 * Saúde da plataforma (pure): turns what was read right now into a short list of checks, each with
 * a status, what it means and how to fix it. A failed read is "nao_verificado", never "ok".
 */
import { freshness, type RadarSource } from "./radar/sources";
import type { ConnectSetup } from "./connect-setup";

export type HealthStatus = "ok" | "atencao" | "falha" | "nao_verificado";
export type HealthCheck = { id: string; area: string; title: string; status: HealthStatus; detail: string; fix?: string; href?: string };

export type HealthIntegration = { id: string; name: string; status: string; setup?: ConnectSetup | undefined };

export type HealthInput = {
  hasProject: boolean | null;
  globePoints: number | null;
  sources: Pick<RadarSource, "slug" | "name" | "kind" | "state" | "collector_status" | "cadence_minutes" | "last_ok_at" | "last_error">[] | null;
  integrations: HealthIntegration[] | null;
  screensNotVerified: { label: string; href: string | null }[] | null;
  now: Date;
};

export const HEALTH_ORDER: HealthStatus[] = ["falha", "nao_verificado", "atencao", "ok"];

export function buildHealthChecks(input: HealthInput): HealthCheck[] {
  const out: HealthCheck[] = [];

  // Project
  if (input.hasProject === null) out.push({ id: "projeto", area: "Conta", title: "Projeto ativo", status: "nao_verificado", detail: "Não foi possível ler o seu projeto agora." });
  else if (!input.hasProject) out.push({ id: "projeto", area: "Conta", title: "Projeto ativo", status: "falha", detail: "Sua conta ainda não tem projeto, então as telas não têm onde guardar dados.", fix: "Concluir a configuração inicial", href: "/onboarding" });
  else out.push({ id: "projeto", area: "Conta", title: "Projeto ativo", status: "ok", detail: "Conta conectada e projeto carregado." });

  // Globe
  if (input.globePoints === null) out.push({ id: "globo", area: "Radar", title: "Globo de mercados", status: "nao_verificado", detail: "A leitura dos pontos do globo falhou.", fix: "Abrir o Radar", href: "/radar" });
  else if (input.globePoints === 0) out.push({ id: "globo", area: "Radar", title: "Globo de mercados", status: "atencao", detail: "Nenhum ponto coletado ainda: o globo fica parado até a primeira coleta.", fix: "Ver fontes do Radar", href: "/radar?aba=fontes" });
  else out.push({ id: "globo", area: "Radar", title: "Globo de mercados", status: "ok", detail: `${input.globePoints} ponto(s) com dado real no globo.`, href: "/radar" });

  // Radar collectors that should run automatically
  if (input.sources === null) {
    out.push({ id: "coletas", area: "Radar", title: "Coletas automáticas", status: "nao_verificado", detail: "A leitura das fontes do Radar falhou.", href: "/radar?aba=fontes" });
  } else {
    for (const src of input.sources.filter((x) => x.kind === "api_oficial" && x.collector_status === "pronto")) {
      const href = "/radar?aba=fontes";
      if (src.state === "erro" || src.state === "expirada") {
        out.push({ id: `fonte:${src.slug}`, area: "Radar", title: src.name, status: "falha", detail: src.last_error ? `Última coleta falhou: ${src.last_error}` : "Última coleta falhou.", fix: "Abrir Fontes e saúde", href });
      } else if (src.state === "aguardando_credenciais") {
        out.push({ id: `fonte:${src.slug}`, area: "Radar", title: src.name, status: "atencao", detail: src.last_error ?? "Aguardando as chaves de acesso desta fonte.", fix: "Ver como conectar", href });
      } else if (src.state === "cota_esgotada") {
        out.push({ id: `fonte:${src.slug}`, area: "Radar", title: src.name, status: "atencao", detail: "Cota do dia esgotada; volta a coletar amanhã.", href });
      } else if (src.state === "conectada") {
        const f = freshness({ lastCollectedAt: src.last_ok_at, cadenceMinutes: src.cadence_minutes, now: input.now });
        out.push(f.state === "desatualizado"
          ? { id: `fonte:${src.slug}`, area: "Radar", title: src.name, status: "atencao", detail: "Atrasada: passou mais que o dobro do intervalo sem nova coleta. As coletas automáticas só rodam no site publicado.", fix: "Abrir Fontes e saúde", href }
          : { id: `fonte:${src.slug}`, area: "Radar", title: src.name, status: "ok", detail: "Coletando no intervalo previsto.", href });
      } else if (src.state === "aguardando_primeira_coleta") {
        out.push({ id: `fonte:${src.slug}`, area: "Radar", title: src.name, status: "atencao", detail: "Pronta, mas ainda sem a primeira coleta.", fix: "Coletar agora em Fontes e saúde", href });
      }
    }
  }

  // Integrations
  if (input.integrations === null) {
    out.push({ id: "integracoes", area: "Integrações", title: "Conexões externas", status: "nao_verificado", detail: "A verificação das integrações falhou.", href: "/integrations" });
  } else {
    for (const it of input.integrations) {
      const s = it.setup;
      const href = "/integrations";
      if (it.status === "error") out.push({ id: `int:${it.id}`, area: "Integrações", title: it.name, status: "falha", detail: "A conexão existe, mas o provedor recusou a última verificação.", fix: "Abrir integrações", href });
      else if (it.status === "connected") out.push({ id: `int:${it.id}`, area: "Integrações", title: it.name, status: "ok", detail: s?.kind === "plataforma" ? "Ligado pela conexão da plataforma e verificado agora." : "Conectado e verificado.", href });
      else if (s?.kind === "endereco_retorno") out.push({ id: `int:${it.id}`, area: "Integrações", title: it.name, status: "falha", detail: "O Google recusa o login porque o endereço de retorno não está cadastrado no seu app Google.", fix: "Ver o endereço a cadastrar", href });
      else if (s?.kind === "faltam_chaves") out.push({ id: `int:${it.id}`, area: "Integrações", title: it.name, status: "atencao", detail: `Falta salvar no servidor: ${s.keys.join(", ")}.`, href });
      else if (s?.kind === "pronto") out.push({ id: `int:${it.id}`, area: "Integrações", title: it.name, status: "atencao", detail: "Pronto para conectar: falta você autorizar a sua conta.", fix: "Conectar", href });
    }
  }

  // Screens whose data could not be read
  if (input.screensNotVerified === null) {
    out.push({ id: "telas", area: "Telas", title: "Leitura das telas", status: "nao_verificado", detail: "A leitura das tabelas das telas ainda não terminou ou falhou." });
  } else if (input.screensNotVerified.length) {
    out.push({ id: "telas", area: "Telas", title: "Telas com falha de leitura", status: "falha", detail: input.screensNotVerified.map((x) => x.label).join(", "), fix: "Ver a lista de telas abaixo" });
  } else {
    out.push({ id: "telas", area: "Telas", title: "Leitura das telas", status: "ok", detail: "Todas as telas ativas leram seus dados sem erro." });
  }

  return out.sort((a, b) => HEALTH_ORDER.indexOf(a.status) - HEALTH_ORDER.indexOf(b.status));
}

export function healthSummary(checks: HealthCheck[]): Record<HealthStatus, number> {
  const out: Record<HealthStatus, number> = { ok: 0, atencao: 0, falha: 0, nao_verificado: 0 };
  for (const c of checks) out[c.status] += 1;
  return out;
}
