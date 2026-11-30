# Central de Autorizações — 30/11/2026

## Implementado
- Central em `/radar?aba=fontes`, com atalho em `/conexoes`, sem duplicar contas conectadas ou coletores.
- Seis estados, busca, filtros alternáveis, indicadores luminosos e detalhes com finalidade, autorização, próxima ação, sincronização UTC, registros observados, fonte e limitações.
- Removido o fallback que inventava `1` linha no resumo antigo: zero real permanece zero; contagem ausente permanece INDISPONÍVEL. Configuração sozinha não valida acesso.
- Search Console considera a configuração atual do servidor antes do catálogo antigo. GA4 Measurement ID não concede leitura. Relatórios consultados na sessão atualizam a central sem persistência nova.
- Reddit: formulário oficial e checklist com cinco etapas pendentes, aprovação explícita antes de OAuth e coleta. Não foi enviado formulário ou implementado coletor comercial.
- Erros da central categorizados sem corpos brutos. Fluxos de consulta, coleta, guias e histórico existentes preservados.

## Auditoria observada
Leitura autenticada na conta existente, Chromium local, 30/11/2026 13:04 UTC:

| Estado | Fontes exibidas |
|---|---:|
| Conectada e validada | 5 |
| Configurada, mas sem dados verificados nesta leitura | 2 |
| Aguardando autorização externa | 9 |
| Precisa de credenciais | 6 |
| Coletor pendente como bloqueio principal | 0 |
| Indisponível para coleta automática | 10 |
| Total | 32 |

Fonte: leituras existentes de `radar_sources`, `radar_collections` (até 60 execuções globais) e `getFirstPartyStatus`. Classificação desta tela, não inventário completo de integrações ou dados acumulados.

- Histórico fresco validou: Google Ads Keyword Planner, Google Trends feed, YouTube Data API, Wikimedia Pageviews e Nager.Date.
- Search Console: OAuth configurado, relatório não consultado nesta auditoria. Banco Mundial: evidência insuficiente nesta janela para verde; não significa ausência de dados antigos.
- Últimas execuções mostradas: Wikimedia 30 linhas, Trends 48, YouTube 98 e Nager 16. São `rows_written`, não buscas, vendas ou totais acumulados.
- Reddit: aprovação não verificada; registros e sincronização INDISPONÍVEIS.

## Testes e evidências
- 39/39 testes: `authorization-center.test.ts` (15), `first-party-collectors.test.ts` (10), `intelligence-engine.test.ts` (7), `intelligence-advanced.test.ts` (7).
- Fluxo autenticado: `/conexoes` → atalho → `/radar?aba=fontes`; busca Reddit; detalhes; cinco etapas e URL oficial confirmados; filtro retornou nove fontes aguardando aprovação.
- Chromium 1280×800 e 390×844, capturas revisadas; sem rolagem horizontal global no celular e sem erros JavaScript no fluxo final. Dispositivo físico e desempenho não testados.
- Compilação automática: último sinal após alterações `build OK` às 13:03:52 UTC; nenhuma compilação manual.
- `src/main.tsx` não existe no projeto; a propriedade TS2339 alegada não foi encontrada. Nenhuma declaração fictícia de Window criada.
- Capturas temporárias em `/tmp/browser/authorization-center/{desktop,mobile,reddit}.png`; não são entregáveis persistentes.

## Pendências e autorizações do proprietário
- Reddit: solicitar e receber aprovação comercial; depois autorizar configuração segura OAuth e desenvolvimento/teste do coletor. Enviar pedido não libera acesso.
- GA4: autorização oficial **Read analytics insights / OAuth**; Measurement ID existente preservado.
- Search Console: consulta real disponível no botão existente, não acionada nesta auditoria.
- Fontes de afiliados/contratos/planos dependem dos provedores; nada foi comprado ou autorizado automaticamente.
- Histórico limitado a 60 coletas: sem total acumulado confiável por fonte. Zero fontes no estado principal “coletor pendente” não prova todos os coletores prontos; outros bloqueios podem preceder o desenvolvimento.
- Documentação herdada dos demais provedores não foi integralmente revalidada. Reddit conferido por busca em documentação oficial; HTTP direto retornou 403, portanto envio efetivo do formulário não testado.
- Nenhuma integração nova conectada; nenhum banco, RLS, Auth, Storage, OAuth, variável, segredo, cron, cobrança, domínio, produção, migração ou deploy alterado.

## Documentação oficial Reddit
- [Responsible Builder Policy](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy)
- [Developer Platform & Accessing Reddit Data](https://support.reddithelp.com/hc/en-us/articles/14945211791892-Developer-Platform-Accessing-Reddit-Data)
- [Data API Wiki / OAuth](https://support.reddithelp.com/hc/en-us/articles/16160319875092-Reddit-Data-API-Wiki)
- [Formulário oficial](https://support.reddithelp.com/hc/en-us/requests/new?ticket_form_id=14868593862164)

## Arquivos alterados
- Novos: `src/components/radar/AuthorizationCenter.tsx`, `src/services/intelligence/authorization-center.ts`, `authorization-center.test.ts` e `AGENTS.md` nesse diretório (guia raiz já acima do orçamento).
- Evoluídos: `src/components/radar/FirstPartyPanel.tsx`, `RadarSourcesHealth.tsx`, `src/routes/conexoes.tsx`.
- Documentação: `roadmap.md`, `PROGRESS.md`, `docs/cerebro/DECISOES.md` e este relatório.