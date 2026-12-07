import type { CatalogEntry } from "@/config/connection-catalog";
import type { IntegrationDefinition } from "@/config/integrations";
import type { ConnectSetup } from "@/services/connect-setup";

export type ConnectionMethod = {
  kind: "platform" | "login" | "credentials" | "webhook" | "manual" | "approval" | "public" | "planned";
  label: string;
  steps: readonly string[];
  canAuthorize: boolean;
};

/** Readiness, not a catalog's OAuth label, decides whether consent can actually start. */
export function connectionMethod(input: {
  entry?: CatalogEntry | undefined;
  integration?: IntegrationDefinition | undefined;
  setup?: ConnectSetup | undefined;
}): ConnectionMethod {
  const { entry, integration, setup } = input;
  const method = (kind: ConnectionMethod["kind"], label: string, steps: readonly string[], canAuthorize = false): ConnectionMethod => ({ kind, label, steps, canAuthorize });
  if (entry?.accessKind === "regra" || entry?.accessKind === "em_breve" || entry?.phase === "EM BREVE" || integration?.status === "soon") {
    return method("planned", "Planejado", ["Não forneça chaves: esta conexão ainda não está disponível."]);
  }
  if (entry?.accessKind === "assistido") return method("manual", "Consulta manual", ["Abra a fonte oficial e registre os dados manualmente.", "Não forneça senha ou token. Não há coleta automática."]);
  if (setup?.kind === "plataforma") {
    return method("platform", "Conexão gerenciada pela Lovable", [
      setup.verified === "verificado" ? "Preserve a autorização existente; não precisa colar outra chave neste cartão." : setup.verified === "falhou" ? "A verificação falhou. Confira o motivo antes de alterar a autorização nas conexões da Lovable." : "A autorização existe, mas a leitura ainda não foi confirmada. Verifique novamente.",
      "Chave salva ou autorização concedida não substitui a verificação dos dados.",
    ]);
  }
  if (entry?.integrationId === "tiktok-ads" || integration?.id === "tiktok-ads") {
    return method("approval", "Marketing API — preparo pendente", ["Use o aplicativo oficial TikTok for Business, não o login de perfil e vídeos.", "Aprovação, permissões e retorno para anúncios ainda precisam ser validados aqui. Não forneça novas chaves para este fluxo agora."]);
  }
  if (setup?.kind === "pronto") return method("login", "Autorizar no provedor", ["Entre na página oficial e confira as permissões antes de autorizar.", "A senha fica no provedor; a conexão só será confirmada após a verificação."], true);
  if (setup?.kind === "faltam_chaves") return method("credentials", "Preparar aplicativo e autorizar", ["Confira primeiro a opção de conexão gerenciada pela Lovable, sem substituir uma autorização existente.", "Se usar aplicativo próprio, obtenha ID e segredo no provedor. Guarde-os em Configurações do projeto → Segredos da Lovable, nunca no chat.", "Depois verifique o preparo; só então autorize sua conta no provedor."]);
  if (setup?.kind === "endereco_retorno") return method("login", "Corrigir endereço de retorno", ["Cadastre no aplicativo do provedor o endereço exato informado neste cartão.", "Depois execute a verificação novamente antes de tentar autorizar."]);
  if (entry?.accessKind === "aprovacao") return method("approval", "Aprovação do provedor", ["Confira os requisitos na documentação oficial e obtenha a aprovação necessária.", "Não forneça credenciais até haver um fluxo disponível e validado para este serviço."]);
  if (entry?.accessKind === "sem_credencial") return method("public", "Fonte pública oficial", ["Esta fonte não exige chave nem login.", "Disponibilidade e coleta só são confirmadas por uma leitura real."]);
  if (setup?.kind === "sem_fluxo" || (entry && !entry.integrationId)) return method("planned", "Integração ainda não construída", ["Consulte a documentação oficial. Não há autorização automática disponível neste cartão.", "Não forneça credenciais antes de concluir e testar o fluxo."]);
  if (integration?.auth === "none") return method("public", "Fonte automática da plataforma", ["Esta fonte usa a chave da própria plataforma: você não cola nada.", "Ela só aparece conectada quando a leitura real responde; sem resposta, fica em erro."]);
  if (integration?.auth === "webhook" || entry?.accessKind === "webhook") return method("webhook", "Receber eventos assinados", ["Gere o endereço neste cartão e cadastre-o no provedor.", "Configure a assinatura pelo campo seguro; confirme a chegada de um evento válido antes de considerar conectado."]);
  if (integration?.auth === "api_key" || integration?.auth === "server_secret" || entry?.accessKind === "chave") return method("credentials", "Credenciais protegidas no servidor", ["Confira a conexão gerenciada pela Lovable quando disponível; para credenciais próprias, use a documentação oficial do serviço.", "Guarde valores em Configurações do projeto → Segredos da Lovable. Nunca no chat, código ou armazenamento do navegador.", "Uma chave salva não prova conexão: execute a verificação. Para vendas, confirme também um evento assinado."]);
  return method("planned", "Aguardando verificação do preparo", ["Aguarde a leitura do estado real antes de fornecer credenciais ou iniciar o login."]);
}