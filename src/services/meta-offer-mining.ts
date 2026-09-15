export type MetaOfferMiningReadiness = {
  configured: boolean;
  authorized: boolean;
  message: string;
};

/**
 * Provider boundary for Meta Ad Library research.
 * The browser must never receive a Meta access token. A server-side adapter
 * can call Meta's official API once the project has an authorized app/token.
 */
export function assessMetaOfferMiningReadiness(env: Record<string, string | undefined> = {}): MetaOfferMiningReadiness {
  const configured = Boolean(env["META_APP_ID"] && env["META_APP_SECRET"]);
  const authorized = Boolean(env["META_AD_LIBRARY_ACCESS_TOKEN"]);
  return {
    configured,
    authorized,
    message: authorized ? "API autorizada para pesquisa oficial" : configured ? "App configurado; autorização da API ainda não concluída" : "Configure o app Meta no servidor para habilitar a pesquisa oficial",
  };
}
