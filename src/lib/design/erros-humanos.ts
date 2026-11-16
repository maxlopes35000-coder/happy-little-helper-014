/** D3 · traduz códigos técnicos em frase curta + passos. Desconhecido nunca vira "ok". */
export type EstadoLed = "ok" | "aviso" | "erro" | "espera" | "desligado" | "carregando";
export type ErroHumano = { frase: string; passos: string[]; corrigirEm?: string };

const DICIONARIO: Record<string, ErroHumano> = {
  sem_conexao: { frase: "Conta ainda não conectada", passos: ["Abra Integrações", "Toque em Conectar no serviço", "Volte aqui e atualize"], corrigirEm: "/integrations" },
  token_expirado: { frase: "Acesso expirou", passos: ["Abra Integrações", "Reconecte o serviço"], corrigirEm: "/integrations" },
  sessao_expirada: { frase: "Seu login expirou", passos: ["Entre de novo"], corrigirEm: "/auth" },
  rede: { frase: "Sem internet ou servidor fora", passos: ["Confira sua internet", "Tente de novo em 1 minuto"] },
  limite: { frase: "Limite de uso atingido", passos: ["Espere a cota renovar", "Tente mais tarde"] },
  permissao: { frase: "Você não tem permissão aqui", passos: ["Confira se está no projeto certo"] },
};

export function erroHumano(codigo: string | null | undefined): ErroHumano {
  return (codigo && DICIONARIO[codigo]) || { frase: "Algo falhou e não sabemos o motivo exato", passos: ["Tente de novo", "Se repetir, mande para a Caixa Ninja"], corrigirEm: "/caixa-ninja" };
}

/** Converte um resultado de verificação em estado de LED. Verde só com verificação real. */
export function lerEstado(v: { verificado: boolean; ok?: boolean; aguardando?: boolean; aviso?: boolean; carregando?: boolean }): EstadoLed {
  if (v.carregando) return "carregando";
  if (v.aguardando) return "espera";
  if (!v.verificado) return "desligado";
  if (v.ok === false) return "erro";
  if (v.aviso) return "aviso";
  return v.ok ? "ok" : "desligado";
}
