# PROMAX cria e publica páginas pelo chat

## Auditoria concluída
O chat, mascote, histórico e ponte de IA já existem. O motor de páginas é uma base usada apenas pelos testes; Sites e SEO salva arquivos para exportação, mas não publica páginas hospedadas. As tabelas e permissões foram conferidas sem alterações; 25 testes existentes passaram. Relatório: `docs/PROMAX_PAGINAS_E0.md`.

O erro informado não aparece neste projeto: não existem `src/main.tsx` nem `implementAttachedRequirements`. Não adicionar propriedades fictícias ao navegador.

## Resultado
Max pede uma página no chat atual, recebe uma prévia, solicita alterações e autoriza sua publicação. O PROMAX usa os dados do produto escolhido, salva versões e entrega um endereço público verificado. Voz, imagens, memória e mascote permanecem no mesmo chat.

## Etapas
1. **Motor seguro:** evoluir o motor existente para documento de seções reutilizáveis e identidade original. Seções comerciais só com dados fornecidos/comprovados; sem depoimentos, garantias, escassez ou resultados inventados. Perguntar apenas o que falta para identificar o produto ou concluir a oferta.
2. **Persistência e prévia:** aproveitar `seo_pages` sem quebrar exportação/SEO atuais; acrescentar documento/estado e guardar versões/operações. Prévia privada e visual da página no chat, com acesso também em Sites e SEO.
3. **Executor no chat:** reconhecer criar, editar, duplicar, mostrar prévia/link e publicar. Usar referência persistida da página para editar a correta; em ambiguidade, pedir escolha em vez de criar outra. Operações repetidas não duplicam páginas e edições concorrentes não se sobrescrevem silenciosamente.
4. **IA e contingência:** reutilizar a ponte atual; Groq/Cloudflare para dados privados, outros só conforme regras existentes. Limitar operação e registrar uso sem inventar custo. Sem provedor elegível, gerar rascunho determinístico com dados reais, sem depender de chave. Não usar GitHub como IA ou gateway Lovable para páginas/imagens.
5. **Publicação real:** publicar só após comando autorizado ou consentimento permanente explícito e revogável do dono. Preservar a versão pública durante edições. Servir só conteúdo aprovado em endereço anônimo do site atual; confirmar a versão exata acessível antes de comunicar “publicada”. Bloquear oferta quando faltarem dados comerciais, direitos ou checkout válido.
6. **Integrações compatíveis:** ligar produto/Fábrica, mídia com direitos adequados e checkout existente. Reutilizar links e mecanismos reais de SEO, campanhas e analytics sem inventar métricas ou executar anúncios. Radar/CRM entram somente como contexto autorizado, não dados privados na página pública.
7. **Validação e registros:** executar o fluxo real no chat, criação, releitura, edição, publicação e abertura sem login; conferir celular/desktop, contingência, isolamento, XSS, URLs, consentimento, repetição e ausência de chamadas Lovable. Atualizar progresso, arquitetura, decisões e classificação honesta por funcionalidade.

## Segurança e escopo
- Executor atua somente em páginas; não muda código, banco automaticamente, anúncios, dinheiro ou permissões do GitHub.
- Nenhum dado de clientes, segredo, prompt, rascunho ou identificador interno vai para o público.
- Publicar uma página não autoriza cobrança, gasto com anúncio ou ativação de checkout bloqueado.
- Não reutilizar geração de imagens do Creator que usa créditos Lovable. Usar mídia existente autorizada; geração automática gratuita fica condicionada a um serviço elegível comprovado, sem retratar um produto fictício como real.
- Uma publicação do aplicativo será necessária para disponibilizar a nova rota; depois páginas mudam por conteúdo salvo, sem reconstrução por página. Não prometer infraestrutura/IA ilimitada ou custo zero.

## Detalhes técnicos
- Documentos JSON validados com Zod em regras puras junto de `ninja-page-engine.ts`; renderer React por tipos permitidos, sem execução de código arbitrário.
- `ninja-ai-chat.server.ts` delega intenções a módulo server-only de páginas e devolve resultado real no protocolo atual. Verificação de sessão e `can_write_project` em cada operação; produto/página derivados e relidos no servidor.
- Migração incremental em `drizzle/migrations`: extensão de `seo_pages`, versões/operações privadas e projeção pública mínima necessária. RLS, GRANTs e derivação de tenant; nunca abrir SELECT anônimo no catálogo ou nos rascunhos. Publicação controlada no servidor/banco, não por campos escolhidos pelo navegador.
- Prévia autenticada e rota pública SSR de página no TanStack, sem AppShell autenticado na página de vendas. Leitura pública via cliente publishable e política restrita somente à projeção pública. Metadados únicos derivados da versão servida.
- Publicação em estado intermediário até confirmação pública, com versão exata e verificações que não dependem de cookies. Prévia/local não contam como evidência do endereço publicado.
- Registrar a substituição das regras “chat nunca age” por executor limitado a páginas em AGENTS.md/CLAUDE.md juntos ao implementar, preservando demais restrições.

## Critério de conclusão
Uma página real criada pelo chat, salva, editada, publicada com consentimento e aberta sem autenticação no endereço publicado; evidência de testes e limitações registradas. Telas demonstrativas não concluem a missão.