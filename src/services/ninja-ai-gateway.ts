import type { NinjaDataDisclosure } from "../lib/domain-contracts";

export type NinjaAiRequest = {
  system?: string;
  prompt: string;
  disclosure: NinjaDataDisclosure;
};

export type NinjaAiResult =
  | { status: "not_connected"; provider: null; message: string; disclosure: NinjaDataDisclosure }
  | { status: "ready"; provider: string; text: string; disclosure: NinjaDataDisclosure };

export interface NinjaAiProvider {
  readonly name: string;
  generate(request: NinjaAiRequest): Promise<NinjaAiResult>;
}

/**
 * Safe default: the product remains useful without an external LLM.
 * No provider is treated as connected until credentials and an adapter are configured.
 */
export class DisconnectedNinjaAiProvider implements NinjaAiProvider {
  readonly name = "none";

  async generate(request: NinjaAiRequest): Promise<NinjaAiResult> {
    return {
      status: "not_connected",
      provider: null,
      message: "Ninja AI não está conectado a um provedor LLM. Use a inteligência determinística observada enquanto nenhum provedor estiver configurado.",
      disclosure: request.disclosure,
    };
  }
}

export function createNinjaAiProvider(): NinjaAiProvider {
  return new DisconnectedNinjaAiProvider();
}
