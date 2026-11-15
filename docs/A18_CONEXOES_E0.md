# A18 — E0: diagnóstico das conexões

Conferência: 15/11/2026, UTC. Etapa somente leitura; nenhuma autorização, campanha, gasto, chave ou tabela alterada. E1–E8 permanecem **planejados**.

## Por que a tentativa anterior não resolveu

**OBSERVADO — Meta:** a tentativa mudou a apresentação, não fez o preparo da autorização. Na sessão de Max, a leitura `/api/integrations/readiness` respondeu HTTP 200 com Meta `not_connected` e `setup.kind = faltam_chaves`: faltam `META_APP_ID` e `META_APP_SECRET`. O cartão mostra “Falta configurar antes de conectar”. Não existe conexão Meta nativa ligada ao projeto; a inspeção Meta retornou `connected: false`.

Não ocorreu um erro de autorização Meta nesta rodada: nenhum botão Conectar ficou elegível e não houve consentimento. Portanto não atribuir a falha a endereço recusado, bloqueio do Facebook ou senha. O erro HTTP externo específico relatado pelo dono **não foi capturado**.

**OBSERVADO — TikTok Ads:** faltam os dados do aplicativo no servidor. O fluxo existente mistura o endereço de autorização do TikTok para usuário/conteúdo com a troca de código da Marketing API. Não declarar esse fluxo pronto para anúncios.

**OBSERVADO — interface:** o catálogo diz “Abra o cartão e entre na sua conta” para Meta, mas o cartão não oferece login enquanto falta preparo. A instrução não resolve a dependência e precisa ser substituída pelo assistente em E3. O preparo hoje não tem assistente nem continuidade “Conectar agora”.

**OBSERVADO — carregamento:** a leitura terminou nesta rodada, HTTP 200; a espera sem conclusão anotada na rodada anterior não foi reproduzida. Há leituras externas sequenciais e algumas chamadas sem timeout no código; não atribuir aquela espera a uma causa definitiva sem medir a chamada específica.

**OBSERVADO — erro de código:** `src/App.tsx` e `applyAttachedRequirements` não existem no projeto consultado; build registrado OK em 15/11/2026 03:15:53 UTC. Nenhuma propriedade Window fictícia foi criada.

## O que a Lovable já oferece

Fonte: catálogo e configurações retornados pelas ferramentas oficiais da Lovable nesta rodada, e documentação de App User Connectors, TanStack App User Connector e armazenamento cifrado.

Há duas coisas diferentes:
- Conexões do dono/espaço: alimentam o aplicativo usando uma conta já autorizada; autorização/configuração na Lovable não é automaticamente um botão no site NINJA.
- Conexões autorizadas por quem entrou no aplicativo: permitem o preparo único de um cliente e autorização individual; chamadas e credenciais ficam no servidor, com identificador estável do usuário e armazenamento cifrado.

O serviço de conexão gerencia a renovação dos provedores compatíveis e informa necessidade de reconectar quando a concessão falha. **Não foi executado teste de expiração/renovação real.** Documentação não é evidência de que a renovação da conta do dono funcionou. As ferramentas consultadas não expuseram modo Teste/Produção ou validade da concessão Google; essas informações seguem **não verificadas**. Não garantir que o Google vai cair em sete dias nem alterar seu modo sem comprovação.

O endereço de retorno cadastrado no provedor para App User Connectors é o da Lovable (`https://connector-gateway.lovable.dev/api/v1/app-users/oauth2/callback`), não o endereço do NINJA. Já o motor existente do NINJA usa seu próprio retorno. Misturar esses dois endereços quebra o preparo. A documentação consultada usa janela para evitar o bloqueio da autorização dentro do editor; o pedido de página inteira no site publicado/PWA requer validação específica antes de implementação.

### Decisão por serviço, sem refazer o existente

| Serviço | Resultado verificado / caminho proposto | Limitação |
|---|---|---|
| Google Ads | Preservar conexão nativa existente, ligada ao projeto; verificação de credencial respondeu. | Inspeção não trouxe conta selecionada nem dados de campanhas; leitura real de recurso, modo do app e renovação não comprovados nesta rodada. |
| Search Console | Preservar conexão nativa existente; verificação de credencial respondeu. Há também conector por usuário. | Nenhum cliente por usuário configurado. Leitura de propriedade e renovação não testadas aqui. |
| Google Analytics | Conexão atual é por código de medição, não login OAuth de relatórios. Tela mostra Configurado. | Não equivale a autorização para ler relatórios. |
| Google Drive | Conector por usuário disponível; preferir esse recurso a reescrever OAuth. | Cliente, escopos e renovação ainda não conferidos. |
| YouTube / Merchant Center | Não constam como produtos por usuário no catálogo retornado. | Conferência de conectores do dono e documentação específica planejada. Não inferir cobertura por existir “Google”. |
| Meta Ads / páginas / Instagram | Recurso nativo de Meta existe para conta do dono; inspeção confirmou ausência de conexão. Verificar primeiro se cobre leitura e experiência solicitada. | Meta não apareceu no catálogo por usuário; não prometer botão interno de consentimento com base apenas no conector do dono. Motor próprio só se a cobertura nativa não cumprir o contrato. |
| Mercado Livre | Não apareceu no catálogo por usuário retornado; não existe no motor atual auditado. | Conferir suporte nativo e documentação oficial antes de motor próprio. |
| TikTok Marketing | TikTok por usuário disponível é de perfil/conteúdo, não prova de Marketing API. | Revisão, autorização do anunciante, validade e escopos Marketing ainda planejados. |
| GitHub | Conector por usuário disponível, mas nenhum cliente configurado; preservar Cérebro atual. | Migração para aplicativo/repositório somente leitura não feita. OAuth de perfil não comprova leitura do repositório privado. |
| Notion | Conector por usuário disponível. | Preparo, leitura e renovação planejados. |
| Vercel / Sentry | Não aparecem no catálogo por usuário consultado. | Conferir catálogo do dono e autorização oficial antes de decidir OAuth/chave. |
| Cloudflare / Groq / Gemini / OpenRouter / Brave | Preservar configuração e limites existentes; nenhuma chave nova solicitada. | Classificação e validade por fonte a conferir oficialmente nas etapas seguintes. |
| Mistral / Cerebras | Não reintroduzidos. | Exclusões anteriores do dono preservadas; o inventário do anexo não autoriza ativação. |
| Stripe | Preservado em teste; tela atual marca conectado por verificação de pagamento. | Isso não comprova compra completa nem modo de produção. |
| Importações | Manter importação/manual onde não houver API autorizada. | Sem scraping ou acesso automatizado às contas. |

As afirmações do anexo sobre prazos Meta/TikTok/Mercado Livre e revisão de aplicativos não foram confirmadas nesta E0; não publicá-las como regras verificadas.

## Lacunas do motor existente para E2

Inspeção de `integration-accounts.server.ts` e rotas OAuth:
- Já há state aleatório, hash, validade de dez minutos, consumo condicionado a não usado, verificação de papel, cifra AES-256-GCM e renovação com registros de auditoria. Os testes atuais não cobrem o ciclo completo.
- Meta pede `ads_management` junto a `ads_read` por padrão, contrário à leitura como padrão da A18. Planejado corrigir antes de habilitar esse login; hoje faltam credenciais e não foi autorizado.
- Identidade Meta vem de campo da troca de código, sem leitura `/me` ou conta de anúncios; não é prova de leitura real.
- Todas as configurações auditadas têm PKCE desligado; conferir suporte oficial por provedor antes de alterar.
- Retorno é derivado da origem da requisição e a tela ainda oferece endereço da visualização. A18 requer retorno fixo publicado para motor próprio; ajuste e teste planejados.
- O callback retorna sempre a Conexões, sem destino interno permitido nem retorno ao globo. Cancelamento não consome o state no caminho atual.
- Renovação não tem trava por conexão; duas chamadas podem disputar token rotativo. O laço lê só status conectado, enquanto falha muda para erro: retentativa agendada precisa ser auditada.
- Rota de renovação é `/api/integrations/refresh`, não `/api/public/*`; agenda publicada e execução não verificadas.
- TikTok coloca segredo em query de chamada server-side na descoberta; não satisfaz a regra A18 de segredo fora de endereços. Planejado substituir pelo transporte oficial validado antes de ativação.
- Não verificados: alerta de state inválido, avisos no sino/Caixa Ninja, bloqueio do Escudo nível 3, revogação no serviço e interruptor Desconectar tudo.
- Não criar tabelas duplicadas antes de mapear as tabelas existentes e os conectores nativos. Código de servidor segue TanStack Start/Lovable Cloud, não Edge Functions.

## Testado e visto

**OBSERVADO:** Chromium autenticado como Max abriu `/integrations`; resposta de prontidão HTTP 200; detalhes Meta expandidos; nenhum Conectar elegível; desktop 1280×1800 e celular 390×800 sem rolagem horizontal; zero erros JavaScript capturados. Capturas inspecionadas em `/tmp/browser/a18-e0/desktop.png` e `mobile.png` (temporárias, não expõem credenciais).

**OBSERVADO:** 27 testes existentes passaram em quatro arquivos: `connect-setup`, `connection-catalog`, `integration-accounts.server` e `integration-readiness.server`. Não são os 13 testes de aceitação da A18; não afirmar que A18 passou.

**Não testado:** autorização externa, leitura de campanhas, renovação forçada/concorrente, serviço falso completo, adulteração/reuso com alerta, desconexão/cofre, retorno do globo, PWA/aparelho físico, varredura completa de segredos e quotas/preços oficiais de cada serviço. Nenhuma chamada à IA da Lovable realizada.

## O que só Max confirma / próximos passos

Max precisa autorizar a própria conta, confirmar os ativos disponíveis e testar o retorno no celular/aplicativo instalado. O modo de publicação do aplicativo Google não foi exposto pelas ferramentas usadas; precisa de confirmação no preparo, sem pedir segredos no chat.

E1–E8: central e seis estados; provas de leitura; motor seguro quando necessário; assistente; Google preservado; Meta; Mercado Livre; TikTok Marketing; testes completos. Nada disso fica verde pelo diagnóstico. E0 encerra com este relatório e **parada**, sem nova conexão ou mudança em conta externa.

Referências consultadas: documentação oficial Lovable de App User Connectors e ferramentas de catálogo/configuração; guias oficiais de setup Google Ads e Meta Ads fornecidos pela Lovable. Links específicos dos demais provedores serão verificados antes de implementar cada um. Os guias de **Google Ads e Meta ads** orientaram as inspeções somente leitura desta etapa.