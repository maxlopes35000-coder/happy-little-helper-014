# Diagnóstico de conexões — C0 (2026-11-03)

Conta usada: a do dono que pediu (projeto "NINJA PROMAX", papel Owner). Verificado na visualização (banco real) e no site publicado.

## Causa raiz (grupo 1 — tudo "sem energia" no site publicado)

| Tela | Botão / área | Chama | Resposta | Erro exato | Causa | Correção | Esforço |
|---|---|---|---|---|---|---|---|
| Radar → Globo | carregar globo | `rest/v1/radar_globe_points` no banco antigo | 404 | tabela não existe | site publicado apontava para banco antigo | endereço público injetado no build | feito |
| Radar → Globo | lista de países | `rest/v1/radar_countries` (antigo) | 404 | idem | idem | idem | feito |
| Radar → Fontes | saúde das fontes | `rest/v1/radar_sources`, `radar_collections` (antigo) | 404 | idem | idem | idem | feito |
| Cabeçalho | "Organização" | `rest/v1/projects` (antigo) | 200 vazio | "Nenhum projeto" | projeto existe só no banco real | idem | feito |
| Integrações | Conectar / Verificar agora | `/api/integrations/*` com login do banco antigo | recusado | sessão inválida para o servidor | login emitido pelo banco antigo não vale no servidor real | idem | feito |

Evidência: arquivo publicado `assets/client-EN_5cU_R.js` contém apenas `piyqajwbrhewxisgkzgg`; build de teste sem `.env` após a correção contém o endereço real (`c--87600a91…lovable.cloud`).
Origem: commit `b2d0b95` tirou `.env` (só valores públicos) do repositório; `src/integrations/supabase/client.ts` tem o endereço antigo como reserva.

## Grupo 2 — tabela faltando

| Tela | Área | Chama | Resposta | Causa | Correção |
|---|---|---|---|---|---|
| Vendas | Configuração de pagamento | `rest/v1/payment_provider_setups` | 404 | migration antiga nunca aplicada no banco real | tabela recriada com regras por projeto |

## Grupo 3 — dependem de credenciais (não são defeito de código)

| Integração | Situação | O que falta |
|---|---|---|
| Google Ads | Conectado e verificado (conexão da plataforma) | nada |
| Search Console | Conectado e verificado; site verificado e sitemap enviado | nada |
| Google Analytics | Login recusado pelo Google | cadastrar o endereço de retorno no Google Cloud |
| Meta Ads | Aguardando credenciais | META_APP_ID, META_APP_SECRET |
| TikTok Ads | Aguardando credenciais | TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET |
| Mercado Livre | Aguardando credenciais | MERCADOLIVRE_CLIENT_ID, MERCADOLIVRE_CLIENT_SECRET |
| Shopify | Não configurada | conexão por login ainda não construída |

## Globo (C4)
Na visualização, com a conta do dono: 97 pontos, 1.144 sinais em 24h, 5 de 13 fontes, WebGL ok, sem erro no console. A falha vista pelo dono vinha do grupo 1 (404 no banco antigo), não do WebGL nem de textura externa.

## 10 defeitos mais graves (ordem)
1. Site publicado ligado ao banco antigo — corrigido (precisa publicar).
2. Tabela de configuração de pagamento ausente — corrigido.
3. Google Analytics recusado por endereço de retorno — depende do dono.
4. Meta Ads sem chaves — depende do dono.
5. TikTok Ads sem chaves — depende do dono.
6. Mercado Livre sem chaves — depende do dono.
7. Shopify sem fluxo de login — planejado.
8. Textos em inglês nas Integrações — corrigido.
9. Mensagens de erro genéricas — corrigido em 2026-11-04 (caixa única com causa, próximo passo, código e copiar detalhes).
10. Endereço antigo ainda escrito como reserva no cliente do banco — neutralizado pelo build; remover quando o arquivo for regenerado.

## Atualização 2026-11-04 — webhooks de vendas e autoteste

| Tela | Botão | Chama | Resposta | Erro exato | Causa | Correção | Esforço |
|---|---|---|---|---|---|---|---|
| Integrações › Webhooks / Kiwify / Hotmart | (não existia) | — | — | Só "Ver detalhes" | Recebimento de vendas por webhook não construído | "Gerar URL do webhook", "Receber evento de teste", "Desativar"; URL pública `/api/public/webhooks/inbound/<id>` | Feito |
| Integrações › Google Analytics | Testar agora | `/api/integrations/readiness` | NÃO CONECTADO | `redirect_uri_mismatch` no login Google próprio | Conexão ligada é só a contagem de visitas (código de medição), sem leitura | Cartão mostra "Contagem de visitas (site publicado)" como CONFIGURADO; leitura de relatórios segue pendente | Feito (parcial) |
| Integrações › Testar conexões | Testar tudo | `runConnectionSelfTest` | linhas por integração | — | Página pedida na C0 não existia | `/diagnostico/conexoes` | Feito |

Evidência do webhook (servidor de desenvolvimento, endereço temporário já apagado): assinado 200; repetido 200 deduplicated; assinatura errada 401 `invalid_signature`; sem assinatura 401 `missing_signature`; corpo alterado 401; URL inexistente 404.

## Atualização 2026-11-04 (2) — Catálogo de conexões (Volume 07) e conexões que falhavam

| Tela | Área | Problema | Causa | Correção | Evidência |
|---|---|---|---|---|---|
| Site publicado | Contagem de visitas (Google Analytics) | Código de medição ausente no build | `.env` regenerado sem `VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY` (e git-ignored) | Navegador pede o código à conexão do servidor (`getAnalyticsMeasurementId`, só formato `G-…`) | Chamada real devolveu `G-R…`; cartão GA = CONFIGURADO |
| Integrações › Shopify | Conectar | "Conexão por login ainda não existe" | Catálogo NP-INT-044 pede chave, não login; Shopify parou de criar apps no painel em 01/01/2026 | Chave colada: `SHOPIFY_STORE_DOMAIN` + `SHOPIFY_CLIENT_ID`/`SHOPIFY_CLIENT_SECRET` (ou token antigo); Conectado só após `{ shop { name } }` responder | Testes `shopify-connection.test.ts`; sem chaves = NÃO CONECTADO |
| Integrações › cartões OAuth | Detalhes | Endereço de retorno só aparecia quando recusado | — | NP-INT-098: endereços publicado e visualização com Copiar | Captura do cartão GA |
| Integrações | Catálogo completo | 104 itens do Volume 07 não existiam no app | — | `src/config/connection-catalog.ts` + painel com filtros; estados decididos por `connection-catalog.ts` | 104 itens, 3 conectados e verificados (Google Ads, Search Console, Webhooks reais) |

Continuam dependendo do dono: Meta Ads (chaves do app ou conexão Meta da Lovable), TikTok Ads (aprovação), Mercado Livre (chaves), leitura de relatórios do Google Analytics (conexão "Read analytics insights").
Teste da plataforma (conta do dono, 38 telas): 0 erros de JavaScript, 0 respostas 5xx, 0 leituras do banco com erro.
