# Cérebro gratuito da plataforma — registrado em 11/11/2026 (UTC)

Não existe IA ao mesmo tempo a mais forte, ilimitada e grátis. A plataforma usa um TIME de modelos grátis pela ponte da A10 (`src/lib/free-ai.server.ts`, ordem em `src/services/free-ai-router.ts`). Nunca usa a IA da Lovable.

## O que está ligado hoje (OBSERVADO em 11/11/2026)
| Uso | Provedor | Modelo | Estado |
|---|---|---|---|
| Conversa/mascote (privado) | Groq | openai/gpt-oss-120b | chave configurada; modelo listado na conta |
| Conversa reserva (privado) | Cloudflare Workers AI | @cf/meta/llama-3.3-70b-instruct-fp8-fast | chave configurada |
| Imagens | Groq qwen/qwen3.8-27b → Cloudflare llama-4-scout | | testado 10/11 |
| Voz → texto | Groq whisper-large-v3 → Groq whisper-large-v3-turbo → Cloudflare whisper-large-v3-turbo | | os três responderam a um áudio de teste em 11/11 |
| Voz da Ninja | fala do próprio navegador | | grátis, sem servidor |

Modelos listados na conta Groq em 11/11: gpt-oss-120b, gpt-oss-20b, qwen3.8-27b, whisper-large-v3, whisper-large-v3-turbo (entre outros). O gpt-oss-120b já é o mais forte da lista.

## Reforços opcionais (prontos no código, faltam chave + nome do modelo)
- **Gemini (plano grátis)**: `GEMINI_API_KEY` + `GEMINI_MODEL`. Chave RESTRITA à API de linguagem. [CONFIRMAR] na documentação do Google: a camada grátis pode cobrir só Flash/Flash-Lite, limites variam e o Google pode usar o conteúdo para treinar.
- **Mistral (plano grátis)**: `MISTRAL_API_KEY` + `MISTRAL_MODEL`. [CONFIRMAR] limites e uso de dados.
- **OpenRouter (modelos `:free`)**: `OPENROUTER_API_KEY` + `OPENROUTER_MODEL`. [CONFIRMAR] limite diário.

Esses três podem treinar com o que recebem, então a ponte **nunca** manda para eles conteúdo privado (conversa com números do projeto, código, clientes). Servem para tarefas públicas: tradução, conteúdo genérico, classificação.

## Regra de ouro
Nenhuma IA grátis recebe segredo, chave, senha ou dado de cliente.

## Reservas para tarefas públicas (11/11/2026)
- Gemini: chave salva; modelo `gemini-3.5-flash-lite` respondeu "Ok" em teste direto (gemini-2.5-flash foi aposentado para contas novas; gemini-flash-latest e gemini-3.8-flash não responderam em 40 s).
- OpenRouter: chave salva; modelo `nvidia/nemotron-3-ultra-550b-a55b:free` respondeu em teste direto (gemma-4 :free estava com limite esgotado). A chave tem limite de US$ 100 no OpenRouter; o app só usa modelos `:free`.
- Mistral: chave recusada pelo serviço ("Invalid API Key") — planejado: dono cria uma nova chave.
- Os três podem treinar com o que recebem: só tarefas públicas (tradução, textos gerais), nunca conversas, números, código ou clientes.
