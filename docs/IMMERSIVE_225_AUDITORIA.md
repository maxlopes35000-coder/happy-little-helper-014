# Prompt-225 — Immersive Command Experience

## Estado: reforma transversal PARCIAL, não conclusão das 16 fases

Erro informado: src/App.tsx não existe; applyAttachedFileSpec aparece apenas na lista proibida do teste preventivo. Nenhum global Window criado.

## Auditoria
- Inventário de arquivos de rotas de conteúdo e abas do registro de navegação; 83 endereços inicialmente percorridos. Um caminho interno pathless (/diagnostico_/conexoes) não era URL pública e foi excluído da segunda passada.
- Segunda passada: 82 endereços × 2 tamanhos (1280×1800 e 390×844) = 164 vistas, sem erro JS ou overflow horizontal. / e /auth redirecionaram para onboarding com sessão; entrada pública aprovada não foi alterada.
- Primeira visita a dashboard/checkout ocorreu antes da hidratação da sessão: não contada como evidência; repetidas autenticadas e carregadas na segunda verificação.
- Problemas observados: botões ghost discretos, campos/painéis pouco diferenciados; cores de acento D3 divergiam da cor real do módulo; animações amplas atingiam áreas de precisão; marcas de integrações ausentes (texto/monogramas, não logos oficiais).

## Implementado
- Sistema visual compartilhado scoped: bordas legíveis, superfícies metálicas neutras, hierarquia e números tabulares; cores originais de seção e Space Grotesk, sem importar a paleta alternativa.
- Navegação usa Button existente; ações/favoritos/expansão visíveis; abas com foco/seleção e alvos mobile; títulos/metadados faltantes completados.
- Ambiente Three.js único, lazy, cinco objetos aramados e grade em profundidade, reage ao cursor e move lentamente; limita frames e pausa com aba oculta. Não carrega em mobile, movimento reduzido, modo otimizado/desligado ou junto a Overview/Radar/Creator. Dispose ao trocar tela.
- Logo N preservada com movimento de profundidade CSS; não é um novo modelo 3D.
- Editor isolado de animações/press transforms; timeline com rótulos, playhead na cor da seção e alças de corte sempre visíveis, sem alterar matemática de posição/corte.

## Testes/evidências
- Suíte completa: 1.095 testes em 197 arquivos passaram; 32 testes focados reexecutados depois.
- ESLint dos dois novos módulos: passou. Lint global não executado. Typecheck/build automáticos: build OK 03:54:21 UTC.
- Menu móvel abriu/fechou; 30 vistas principais autenticadas incluindo editor imagem/vídeo, vendas, checkout, Radar, IA e conexões.
- Movimento: duas capturas diferentes com cena renderizada, sem erro JS; revisão visual confirmou cubos atrás do conteúdo. Canvas decorativo ausente sob movimento reduzido e em todas as 82 vistas mobile finais.
- Não criada oferta/campanha/compra/credencial, não acionado botão financeiro/conexão externa. Leituras de prontidão existentes continuam funcionando; nenhum envio de IA/gasto/publicação.

## Planejado e não comprovado
- Não completadas cenas exclusivas por módulo, máquina de estados nova do mascote, logo Three.js real, logos oficiais de todas as integrações, quatro níveis/controles individuais de efeitos e reforma personalizada de cada subetapa.
- Inventário de rotas dinâmicas abaixo: sem ID válido, não foram exercitadas; inventário de código não equivale a inspeção funcional.
- Testes visuais não acionam todos os botões nem criam dados: fluxo de arrastar/exportar do editor, falhas de integração, seis estados por painel e etapas comerciais continuam sem nova comprovação.
- FPS/bateria/aparelho real, orçamento de bundle, contraste automatizado completo e Android físico não medidos; não declarar performance global aceita.
- As 16 fases não estão concluídas. Nenhuma publicação.

## Inventário por arquivo
| Arquivo | Caminho interno | Dinâmico |
|---|---|---|
| `src/routes/[.]lovable.oauth.consent.tsx` | `/.lovable/oauth/consent` | não |
| `src/routes/_authenticated/checkout.tsx` | `/checkout` | não |
| `src/routes/_authenticated/dashboard.tsx` | `/dashboard` | não |
| `src/routes/_authenticated/onboarding.tsx` | `/onboarding` | não |
| `src/routes/_authenticated/route.tsx` | `/` | não |
| `src/routes/ad-library.tsx` | `/ad-library` | não |
| `src/routes/afiliados.tsx` | `/afiliados` | não |
| `src/routes/alerts.tsx` | `/alerts` | não |
| `src/routes/analytics.tsx` | `/analytics` | não |
| `src/routes/api-keys.tsx` | `/api-keys` | não |
| `src/routes/atividade.tsx` | `/atividade` | não |
| `src/routes/auditoria.tsx` | `/auditoria` | não |
| `src/routes/auth.tsx` | `/auth` | não |
| `src/routes/automation.tsx` | `/automation` | não |
| `src/routes/caixa-ninja.tsx` | `/caixa-ninja` | não |
| `src/routes/campaigns.tsx` | `/campaigns` | não |
| `src/routes/capacidades.tsx` | `/capacidades` | não |
| `src/routes/cerebro-projeto.tsx` | `/cerebro-projeto` | não |
| `src/routes/commerce.tsx` | `/commerce` | não |
| `src/routes/conexoes.tsx` | `/conexoes` | não |
| `src/routes/conversa-ia.tsx` | `/conversa-ia` | não |
| `src/routes/convite.tsx` | `/convite` | não |
| `src/routes/core.tsx` | `/core` | não |
| `src/routes/creator.tsx` | `/creator` | não |
| `src/routes/criar-campanha.tsx` | `/criar-campanha` | não |
| `src/routes/criativos-teste.$id.tsx` | `/criativos-teste/$id` | sim — ID não exercitado |
| `src/routes/crm-mensagens.tsx` | `/crm-mensagens` | não |
| `src/routes/crm.tsx` | `/crm` | não |
| `src/routes/data.tsx` | `/data` | não |
| `src/routes/demand-finder.tsx` | `/demand-finder` | não |
| `src/routes/diagnostico-ia.tsx` | `/diagnostico-ia` | não |
| `src/routes/diagnostico.tsx` | `/diagnostico` | não |
| `src/routes/diagnostico_.conexoes.tsx` | `/diagnostico_/conexoes` | não |
| `src/routes/em-breve.$moduleId.tsx` | `/em-breve/$moduleId` | sim — ID não exercitado |
| `src/routes/entregavel.$id.tsx` | `/entregavel/$id` | sim — ID não exercitado |
| `src/routes/experiments.tsx` | `/experiments` | não |
| `src/routes/extension-report.tsx` | `/extension-report` | não |
| `src/routes/fabrica.tsx` | `/fabrica` | não |
| `src/routes/fila-publicacao.tsx` | `/fila-publicacao` | não |
| `src/routes/finance.tsx` | `/finance` | não |
| `src/routes/funnels.tsx` | `/funnels` | não |
| `src/routes/help.tsx` | `/help` | não |
| `src/routes/hoje.tsx` | `/hoje` | não |
| `src/routes/index.tsx` | `/` | não |
| `src/routes/infraestrutura.tsx` | `/infraestrutura` | não |
| `src/routes/integrations.tsx` | `/integrations` | não |
| `src/routes/intelligence.tsx` | `/intelligence` | não |
| `src/routes/laboratorio.tsx` | `/laboratorio` | não |
| `src/routes/media-amplifier.tsx` | `/media-amplifier` | não |
| `src/routes/members.tsx` | `/members` | não |
| `src/routes/meus-funis.tsx` | `/meus-funis` | não |
| `src/routes/meus-sites.tsx` | `/meus-sites` | não |
| `src/routes/minhas-ofertas.tsx` | `/minhas-ofertas` | não |
| `src/routes/ninja-organica.tsx` | `/ninja-organica` | não |
| `src/routes/ninja-produtora.tsx` | `/ninja-produtora` | não |
| `src/routes/notificacoes.tsx` | `/notificacoes` | não |
| `src/routes/oferta.$id.tsx` | `/oferta/$id` | sim — ID não exercitado |
| `src/routes/ofertas.tsx` | `/ofertas` | não |
| `src/routes/offer-mining.tsx` | `/offer-mining` | não |
| `src/routes/oportunidades-renda.tsx` | `/oportunidades-renda` | não |
| `src/routes/origem-vendas.tsx` | `/origem-vendas` | não |
| `src/routes/p.$slug.tsx` | `/p/$slug` | sim — ID não exercitado |
| `src/routes/permissoes.tsx` | `/permissoes` | não |
| `src/routes/plataformas-gateway.tsx` | `/plataformas-gateway` | não |
| `src/routes/plugins.tsx` | `/plugins` | não |
| `src/routes/postador-automatico.tsx` | `/postador-automatico` | não |
| `src/routes/previa-pagina.$id.tsx` | `/previa-pagina/$id` | sim — ID não exercitado |
| `src/routes/privacy.tsx` | `/privacy` | não |
| `src/routes/radar.tsx` | `/radar` | não |
| `src/routes/recomendacoes-ia.tsx` | `/recomendacoes-ia` | não |
| `src/routes/reports.tsx` | `/reports` | não |
| `src/routes/reset-password.tsx` | `/reset-password` | não |
| `src/routes/sales.tsx` | `/sales` | não |
| `src/routes/sazonalidade.tsx` | `/sazonalidade` | não |
| `src/routes/seo-auto.tsx` | `/seo-auto` | não |
| `src/routes/settings.appearance.tsx` | `/settings/appearance` | não |
| `src/routes/settings.security.tsx` | `/settings/security` | não |
| `src/routes/sincronizacoes.tsx` | `/sincronizacoes` | não |
| `src/routes/sobre.tsx` | `/sobre` | não |
| `src/routes/terms.tsx` | `/terms` | não |
| `src/routes/teste-microfone.tsx` | `/teste-microfone` | não |
| `src/routes/track.tsx` | `/track` | não |
| `src/routes/viabilidade.tsx` | `/viabilidade` | não |
| `src/routes/vpn-ninja.tsx` | `/vpn-ninja` | não |

## Cobertura final observada
| Pedido | Endereço observado | Tamanho | Rolagem horizontal | Erro JS |
|---|---|---|---|---|
| `/checkout` | `/checkout` | 1280 | não | não |
| `/dashboard` | `/dashboard` | 1280 | não | não |
| `/` | `/` | 1280 | não | não |
| `/ad-library` | `/ad-library` | 1280 | não | não |
| `/afiliados` | `/afiliados` | 1280 | não | não |
| `/alerts` | `/alerts` | 1280 | não | não |
| `/analytics` | `/analytics` | 1280 | não | não |
| `/api-keys` | `/api-keys` | 1280 | não | não |
| `/atividade` | `/atividade` | 1280 | não | não |
| `/auditoria` | `/auditoria` | 1280 | não | não |
| `/auth` | `/onboarding` | 1280 | não | não |
| `/automation` | `/automation` | 1280 | não | não |
| `/caixa-ninja` | `/caixa-ninja` | 1280 | não | não |
| `/campaigns` | `/campaigns` | 1280 | não | não |
| `/capacidades` | `/capacidades` | 1280 | não | não |
| `/cerebro-projeto` | `/cerebro-projeto` | 1280 | não | não |
| `/commerce` | `/commerce` | 1280 | não | não |
| `/conexoes` | `/conexoes` | 1280 | não | não |
| `/conversa-ia` | `/conversa-ia` | 1280 | não | não |
| `/core` | `/core` | 1280 | não | não |
| `/creator` | `/creator` | 1280 | não | não |
| `/criar-campanha` | `/criar-campanha` | 1280 | não | não |
| `/crm-mensagens` | `/crm-mensagens` | 1280 | não | não |
| `/crm` | `/crm` | 1280 | não | não |
| `/data` | `/data` | 1280 | não | não |
| `/demand-finder` | `/demand-finder` | 1280 | não | não |
| `/diagnostico-ia` | `/diagnostico-ia` | 1280 | não | não |
| `/diagnostico` | `/diagnostico` | 1280 | não | não |
| `/experiments` | `/experiments` | 1280 | não | não |
| `/extension-report` | `/extension-report` | 1280 | não | não |
| `/fabrica` | `/fabrica` | 1280 | não | não |
| `/fila-publicacao` | `/fila-publicacao` | 1280 | não | não |
| `/finance` | `/finance` | 1280 | não | não |
| `/funnels` | `/funnels` | 1280 | não | não |
| `/help` | `/help` | 1280 | não | não |
| `/hoje` | `/hoje` | 1280 | não | não |
| `/infraestrutura` | `/infraestrutura` | 1280 | não | não |
| `/integrations` | `/integrations` | 1280 | não | não |
| `/intelligence` | `/intelligence` | 1280 | não | não |
| `/laboratorio` | `/laboratorio` | 1280 | não | não |
| `/media-amplifier` | `/media-amplifier` | 1280 | não | não |
| `/members` | `/members` | 1280 | não | não |
| `/meus-funis` | `/meus-funis` | 1280 | não | não |
| `/meus-sites` | `/meus-sites` | 1280 | não | não |
| `/minhas-ofertas` | `/minhas-ofertas` | 1280 | não | não |
| `/ninja-organica` | `/ninja-organica` | 1280 | não | não |
| `/ninja-produtora` | `/ninja-produtora` | 1280 | não | não |
| `/notificacoes` | `/notificacoes` | 1280 | não | não |
| `/ofertas` | `/ofertas` | 1280 | não | não |
| `/offer-mining` | `/offer-mining` | 1280 | não | não |
| `/oportunidades-renda` | `/oportunidades-renda` | 1280 | não | não |
| `/origem-vendas` | `/origem-vendas` | 1280 | não | não |
| `/permissoes` | `/permissoes` | 1280 | não | não |
| `/plataformas-gateway` | `/plataformas-gateway` | 1280 | não | não |
| `/plugins` | `/plugins` | 1280 | não | não |
| `/postador-automatico` | `/postador-automatico` | 1280 | não | não |
| `/privacy` | `/privacy` | 1280 | não | não |
| `/radar` | `/radar` | 1280 | não | não |
| `/recomendacoes-ia` | `/recomendacoes-ia` | 1280 | não | não |
| `/reports` | `/reports` | 1280 | não | não |
| `/reset-password` | `/reset-password` | 1280 | não | não |
| `/sales` | `/sales` | 1280 | não | não |
| `/sazonalidade` | `/sazonalidade` | 1280 | não | não |
| `/seo-auto` | `/seo-auto` | 1280 | não | não |
| `/settings/appearance` | `/settings/appearance` | 1280 | não | não |
| `/settings/security` | `/settings/security` | 1280 | não | não |
| `/sincronizacoes` | `/sincronizacoes` | 1280 | não | não |
| `/sobre` | `/sobre` | 1280 | não | não |
| `/terms` | `/terms` | 1280 | não | não |
| `/teste-microfone` | `/teste-microfone` | 1280 | não | não |
| `/track` | `/track` | 1280 | não | não |
| `/viabilidade` | `/viabilidade` | 1280 | não | não |
| `/vpn-ninja` | `/vpn-ninja` | 1280 | não | não |
| `/radar?aba=fontes` | `/radar?aba=fontes` | 1280 | não | não |
| `/ad-library?aba=colecoes` | `/ad-library?aba=colecoes` | 1280 | não | não |
| `/ad-library?aba=modelar` | `/ad-library?aba=modelar` | 1280 | não | não |
| `/campaigns?aba=publicacao-gratuita` | `/campaigns?aba=publicacao-gratuita` | 1280 | não | não |
| `/creator?aba=biblioteca` | `/creator?aba=biblioteca` | 1280 | não | não |
| `/creator?aba=projetos` | `/creator?aba=projetos` | 1280 | não | não |
| `/fabrica?aba=candidatos` | `/fabrica?aba=candidatos` | 1280 | não | não |
| `/fabrica?aba=criar` | `/fabrica?aba=criar` | 1280 | não | não |
| `/diagnostico/conexoes` | `/diagnostico/conexoes` | 1280 | não | não |
| `/checkout` | `/checkout` | 390 | não | não |
| `/dashboard` | `/dashboard` | 390 | não | não |
| `/` | `/onboarding` | 390 | não | não |
| `/ad-library` | `/ad-library` | 390 | não | não |
| `/afiliados` | `/afiliados` | 390 | não | não |
| `/alerts` | `/alerts` | 390 | não | não |
| `/analytics` | `/analytics` | 390 | não | não |
| `/api-keys` | `/api-keys` | 390 | não | não |
| `/atividade` | `/atividade` | 390 | não | não |
| `/auditoria` | `/auditoria` | 390 | não | não |
| `/auth` | `/onboarding` | 390 | não | não |
| `/automation` | `/automation` | 390 | não | não |
| `/caixa-ninja` | `/caixa-ninja` | 390 | não | não |
| `/campaigns` | `/campaigns` | 390 | não | não |
| `/capacidades` | `/capacidades` | 390 | não | não |
| `/cerebro-projeto` | `/cerebro-projeto` | 390 | não | não |
| `/commerce` | `/commerce` | 390 | não | não |
| `/conexoes` | `/conexoes` | 390 | não | não |
| `/conversa-ia` | `/conversa-ia` | 390 | não | não |
| `/core` | `/core` | 390 | não | não |
| `/creator` | `/creator` | 390 | não | não |
| `/criar-campanha` | `/criar-campanha` | 390 | não | não |
| `/crm-mensagens` | `/crm-mensagens` | 390 | não | não |
| `/crm` | `/crm` | 390 | não | não |
| `/data` | `/data` | 390 | não | não |
| `/demand-finder` | `/demand-finder` | 390 | não | não |
| `/diagnostico-ia` | `/diagnostico-ia` | 390 | não | não |
| `/diagnostico` | `/diagnostico` | 390 | não | não |
| `/experiments` | `/experiments` | 390 | não | não |
| `/extension-report` | `/extension-report` | 390 | não | não |
| `/fabrica` | `/fabrica` | 390 | não | não |
| `/fila-publicacao` | `/fila-publicacao` | 390 | não | não |
| `/finance` | `/finance` | 390 | não | não |
| `/funnels` | `/funnels` | 390 | não | não |
| `/help` | `/help` | 390 | não | não |
| `/hoje` | `/hoje` | 390 | não | não |
| `/infraestrutura` | `/infraestrutura` | 390 | não | não |
| `/integrations` | `/integrations` | 390 | não | não |
| `/intelligence` | `/intelligence` | 390 | não | não |
| `/laboratorio` | `/laboratorio` | 390 | não | não |
| `/media-amplifier` | `/media-amplifier` | 390 | não | não |
| `/members` | `/members` | 390 | não | não |
| `/meus-funis` | `/meus-funis` | 390 | não | não |
| `/meus-sites` | `/meus-sites` | 390 | não | não |
| `/minhas-ofertas` | `/minhas-ofertas` | 390 | não | não |
| `/ninja-organica` | `/ninja-organica` | 390 | não | não |
| `/ninja-produtora` | `/ninja-produtora` | 390 | não | não |
| `/notificacoes` | `/notificacoes` | 390 | não | não |
| `/ofertas` | `/ofertas` | 390 | não | não |
| `/offer-mining` | `/offer-mining` | 390 | não | não |
| `/oportunidades-renda` | `/oportunidades-renda` | 390 | não | não |
| `/origem-vendas` | `/origem-vendas` | 390 | não | não |
| `/permissoes` | `/permissoes` | 390 | não | não |
| `/plataformas-gateway` | `/plataformas-gateway` | 390 | não | não |
| `/plugins` | `/plugins` | 390 | não | não |
| `/postador-automatico` | `/postador-automatico` | 390 | não | não |
| `/privacy` | `/privacy` | 390 | não | não |
| `/radar` | `/radar` | 390 | não | não |
| `/recomendacoes-ia` | `/recomendacoes-ia` | 390 | não | não |
| `/reports` | `/reports` | 390 | não | não |
| `/reset-password` | `/reset-password` | 390 | não | não |
| `/sales` | `/sales` | 390 | não | não |
| `/sazonalidade` | `/sazonalidade` | 390 | não | não |
| `/seo-auto` | `/seo-auto` | 390 | não | não |
| `/settings/appearance` | `/settings/appearance` | 390 | não | não |
| `/settings/security` | `/settings/security` | 390 | não | não |
| `/sincronizacoes` | `/sincronizacoes` | 390 | não | não |
| `/sobre` | `/sobre` | 390 | não | não |
| `/terms` | `/terms` | 390 | não | não |
| `/teste-microfone` | `/teste-microfone` | 390 | não | não |
| `/track` | `/track` | 390 | não | não |
| `/viabilidade` | `/viabilidade` | 390 | não | não |
| `/vpn-ninja` | `/vpn-ninja` | 390 | não | não |
| `/radar?aba=fontes` | `/radar?aba=fontes` | 390 | não | não |
| `/ad-library?aba=colecoes` | `/ad-library?aba=colecoes` | 390 | não | não |
| `/ad-library?aba=modelar` | `/ad-library?aba=modelar` | 390 | não | não |
| `/campaigns?aba=publicacao-gratuita` | `/campaigns?aba=publicacao-gratuita` | 390 | não | não |
| `/creator?aba=biblioteca` | `/creator?aba=biblioteca` | 390 | não | não |
| `/creator?aba=projetos` | `/creator?aba=projetos` | 390 | não | não |
| `/fabrica?aba=candidatos` | `/fabrica?aba=candidatos` | 390 | não | não |
| `/fabrica?aba=criar` | `/fabrica?aba=criar` | 390 | não | não |
| `/diagnostico/conexoes` | `/diagnostico/conexoes` | 390 | não | não |
