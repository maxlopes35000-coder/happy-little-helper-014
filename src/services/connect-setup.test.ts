import { describe, expect, it } from "vitest";
import { canStartLogin, decideConnectSetup, googleRedirectVerdict, type ConnectFacts } from "./connect-setup";

const base: ConnectFacts = { auth: "oauth", soon: false, flowExists: true, missingKeys: [], redirectCheck: "aceito", redirectUri: "https://app.exemplo/api/integrations/oauth/callback" };

describe("botão Conectar só aparece quando pode funcionar", () => {
  it("com chaves, fluxo e endereço aceito, o botão aparece", () => {
    const s = decideConnectSetup(base);
    expect(s.kind).toBe("pronto");
    expect(canStartLogin(s)).toBe(true);
  });

  it("sem as chaves do aplicativo, mostra quais faltam e esconde o botão", () => {
    const s = decideConnectSetup({ ...base, missingKeys: ["META_APP_ID", "META_APP_SECRET"] });
    expect(s).toEqual({ kind: "faltam_chaves", keys: ["META_APP_ID", "META_APP_SECRET"] });
    expect(canStartLogin(s)).toBe(false);
  });

  it("Google recusando o endereço de retorno esconde o botão e mostra o endereço a cadastrar", () => {
    const s = decideConnectSetup({ ...base, redirectCheck: "recusado" });
    expect(s).toEqual({ kind: "endereco_retorno", redirectUri: base.redirectUri });
    expect(canStartLogin(s)).toBe(false);
  });

  it("loja sem fluxo de login construído não mostra botão", () => {
    expect(decideConnectSetup({ ...base, flowExists: false }).kind).toBe("sem_fluxo");
  });

  it("conexão da plataforma vence o login por projeto", () => {
    const s = decideConnectSetup({ ...base, missingKeys: ["X"], platform: { present: true, verified: "verificado", usedIn: [{ label: "Pesquisa de demanda", to: "/demand-finder" }] } });
    expect(s.kind).toBe("plataforma");
    expect(canStartLogin(s)).toBe(false);
  });

  it("integração em breve ou por chave de servidor não oferece login", () => {
    expect(decideConnectSetup({ ...base, soon: true }).kind).toBe("nao_se_aplica");
    expect(decideConnectSetup({ ...base, auth: "server_secret" }).kind).toBe("nao_se_aplica");
  });
});

describe("leitura da resposta do Google", () => {
  it("redirect_uri_mismatch é recusado", () => {
    expect(googleRedirectVerdict("https://accounts.google.com/signin/oauth/error?authError=x", "Error 400: redirect_uri_mismatch")).toBe("recusado");
  });
  it("tela de login normal do Google é aceito", () => {
    expect(googleRedirectVerdict("https://accounts.google.com/v3/signin/identifier?x", "Fazer login")).toBe("aceito");
  });
  it("motivo codificado no endereço de erro do Google também conta como recusado", () => {
    expect(googleRedirectVerdict("https://accounts.google.com/signin/oauth/error?authError=ChVyZWRpcmVjdF91cmlfbWlzbWF0Y2gSsAEK&client_id=x", "Sign in with Google")).toBe("recusado");
  });
  it("outro erro do Google não é tratado como aceito", () => {
    expect(googleRedirectVerdict("https://accounts.google.com/signin/oauth/error?authError=y", "invalid_client")).toBe("desconhecido");
  });
});
