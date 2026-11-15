# PROMAX — agente de páginas: auditoria E0

Data: 15/11/2026. Escopo: diagnóstico antes de código, conforme prompt-188.

## Erro informado
`src/main.tsx` não existe e a busca em src não encontrou `implementAttachedRequirements`. O último registro automático consultado foi `build OK` em 05:40:43 UTC. Não criar propriedade Window para esconder um erro não reproduzido.

## Inventário e classificação
| Capacidade | Estado | Evidência / lacuna |
|---|---|---|
| Chat/mascote compartilhado, histórico e autenticação | Parcial / não verificado nesta rodada | PromaxChat → /api/ninja-ai/chat → ninja-ai-chat.server.ts; histórico lido e salvo na conta. Voz e anexos preservados por ChatTools. Sem teste autenticado nesta auditoria. |
| Ponte independente da IA Lovable | Implementada e testada nas regras | free-ai.server.ts chama free-ai-router.ts; 6 testes do roteador passaram. Privado admite Groq/Cloudflare. Nenhuma chamada real nesta rodada. |
| Disponibilidade/fallback entre provedores | Parcial | Ponte tenta provedores elegíveis com timeout de 45 segundos por tentativa. Não há limite global de operação, fila de páginas nem teste de queda real. |
| Governança/cotas efetivas da criação de páginas | Ausente | Chat/ponte não consultam ninja_ai_usage/governance para limitar essas operações; não alegar gratuidade ilimitada. |
| Motor de páginas | Parcial | buildNinjaPageBlueprint existe, 3 testes passaram; nenhuma chamada fora dos testes. Há textos de preenchimento e CTA #checkout sem conexão; não é página pronta para publicar. |
| SEO/HTML seguro e sitemap | Implementado e testado nas regras | ninja-seo-auto.ts escapa HTML/JSON-LD; 5 testes passaram. /seo-auto grava seo_pages e exporta arquivo para hospedagem do usuário. |
| Criação, edição, duplicação por intenção no chat | Ausente | Chat só responde texto; instruções atuais proíbem declarar ações. |
| Documento visual persistente, versões e prévia de vendas | Ausente | seo_pages guarda título/descrição/preço/imagem, não documento de seções nem versão publicada. |
| Publicação hospedada e URL anônima | Ausente | Não há rota de página gerada; seo_pages não tem leitura anon. Sites só cadastra/verifica hospedagem externa. |
| Imagens gratuitas automáticas | Não verificado | creator-ai.server.ts usa ai.gateway.lovable.dev. Não reaproveitar esse caminho para a missão gratuita; usar mídia existente com direitos adequados. |
| Produto → página sem redigitar | Parcial | /seo-auto já seleciona produto e usa nome/descrição/preço/moeda; chat hoje lê só nome/preço/custo/status. |

“Implementado e testado nas regras” não comprova fluxo completo, rede ou publicação.

## Banco vivo (consultas somente leitura)
- Confirmadas colunas/políticas de seo_pages, sites, products, ninja_ai_chat_messages, ninja_ai_usage e ninja_ai_governance.
- seo_pages: id/projeto/workspace/produto/site/slug/textos/idioma/imagem/preço/moeda/criador/datas. Leitura authenticated por can_access_project, escrita por can_write_project. Nenhuma política anon.
- Migração 0025: workspace derivado do projeto, projeto imutável na edição, produto deve pertencer ao projeto. Não há estado, documento, versão, consentimento ou URL hospedada.
- Chat: SELECT/INSERT/DELETE próprios por pessoa e projeto. Governança escrita por Owner/Admin; uso com leitura autenticada. Products possui política ALL por can_access_project, portanto o futuro executor deverá exigir can_write_project independentemente dessa política.
- Não consultados conteúdo privado, credenciais ou números comerciais; não alterados registros, políticas ou contas.

## Reutilização proposta (ainda não implementada)
1. Estender seo_pages sem quebrar exportação atual, usando documento JSON validado por esquema e renderer React de seções permitidas; nunca código arbitrário/HTML fornecido pela IA.
2. Persistir versões e operações idempotentes vinculadas à página e mensagem; conservar versão publicada enquanto rascunho muda. Escolher página por referência persistida, sem adivinhar quando houver ambiguidade.
3. Projeção pública separada somente de conteúdo aprovado, sem rascunhos, prompts, identificadores de tenant ou dados de clientes. Rotas públicas anônimas e prévia privada no mesmo aplicativo.
4. Executor no servidor autentica, exige can_write_project, relê produto, evidências, direitos e consentimento. Criação/edição limitada a páginas; nenhuma ação em dinheiro, anúncios ou GitHub.
5. Bridge única e privacidade mantida, com fallback determinístico inclusive quando não houver chaves. Não expor placeholders como fatos; bloquear publicação comercial com condições obrigatórias ausentes.
6. Consentimento por publicação ou autorização permanente revogável do Owner; a versão elegível é validada novamente no servidor. Estado publicado somente após disponibilidade anônima da versão exata; falha mantém estado não verificado e não divulga sucesso fictício.

## Hospedagem e limites
O site existente pode servir rotas dinâmicas TanStack. A nova rota precisa entrar em uma publicação do aplicativo; depois cada página será conteúdo salvo, sem alterações de código por página. Isso não elimina custos/cotas de hospedagem, banco ou provedores e não promete publicação sem autorização. Não foi verificada a disponibilidade dessa futura rota no endereço publicado.

## Testes realizados
`bunx vitest run` em ninja-page-engine, ninja-seo-pages, free-ai-router, ninja-ai-chat e ninja-governance: **25 testes passaram em cinco arquivos**.

## Testes da missão: todos planejados
Pedido pelo chat; resposta de provedor real; página criada/salva; edição e releitura; consentimento e publicação; acesso anônimo no site publicado; desktop/celular; queda de provedor; ausência de chamadas Lovable; isolamento entre projetos; XSS/URLs; repetição e concorrência; autorização revogada; manutenção da versão publicada.

Resultado E0: auditoria concluída, missão não implementada nem concluída. Aplicativo preservado.