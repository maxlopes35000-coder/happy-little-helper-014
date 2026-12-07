/** Safe, actionable classification for Radar product-table read failures. Never expose raw DB messages. */
export type RadarProductsReadFailure = { error: string; errorCode: string };

export function radarProductsReadFailure(input: unknown): RadarProductsReadFailure {
  const rawCode = input && typeof input === "object" && "code" in input
    ? String((input as { code?: unknown }).code ?? "")
    : "";
  const errorCode = /^[A-Z0-9_]{2,32}$/.test(rawCode) ? rawCode : "RADAR_PRODUCTS_READ_FAILED";

  if (errorCode === "42501" || errorCode === "PGRST301") {
    return { error: "A leitura dos produtos foi bloqueada pelas permissões do projeto. Confira o acesso da sua conta e a política de leitura.", errorCode };
  }
  if (errorCode === "42P01" || errorCode === "PGRST205") {
    return { error: "A tabela de produtos do Radar não está disponível neste banco. A estrutura/migration precisa ser conferida.", errorCode };
  }
  if (errorCode === "42703" || errorCode === "PGRST204") {
    return { error: "A estrutura da tabela de produtos do Radar está diferente da versão esperada. É necessário alinhar as colunas.", errorCode };
  }
  if (errorCode === "401" || errorCode === "PGRST301") {
    return { error: "A sessão não foi aceita pelo banco. Entre novamente na plataforma e tente atualizar o Radar.", errorCode };
  }
  return { error: `Não foi possível ler os produtos do Radar (código técnico: ${errorCode}). Nenhum produto foi inventado.`, errorCode };
}
