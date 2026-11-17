# Global Intelligence & Business Expansion — Fase 0 (auditoria) e Fase 1 (etapa 1)
Data: 17/11/2026 (UTC). Pedido: prompt-238 + prompt-239 ("pode começar da melhor forma").

## Fase 0 — situação do Globo (lida nos arquivos reais)
| Item | Estado |
|---|---|
| Globo Terra real (texturas NASA, dia/noite pelo sol UTC, relevo, atmosfera, brilho do mar) | IMPLEMENTADO E TESTADO (A3/A13) |
| Arrastar com inércia, zoom por roda/pinça, pausa com aba oculta ou fora da tela | IMPLEMENTADO E TESTADO |
| Barras por item real, filtros, calor de procura | IMPLEMENTADO E TESTADO (A14) |
| Estados do Brasil/EUA/México/Portugal, cidades | IMPLEMENTADO (dependem do Google Ads) |
| Comparar países (aba Comparar) | IMPLEMENTADO PARCIALMENTE (sem moeda/poder de compra/barreiras) |
| Oportunidades (nota com critérios faltantes) | IMPLEMENTADO (Opportunity Score horário) |
| Foco automático no país, volta ao mundo, velocidade, nuvens, "Ver no globo" | AUSENTE → feito nesta etapa |
| Camadas: poder de compra, concorrência, mercados em queda, baixa cobertura | AUSENTE — exigem fonte oficial ligada (Banco Mundial já coleta parte) |
| Painel de marcador com evidências completas | PARCIAL (RegionSourcesCard + RadarCountryPanel) |

## Fase 1 — etapa 1 (feita)
- Giro natural com velocidade Parado/Lenta/Normal/Rápida (lembrada no navegador), retomada suave 2,5 s após soltar; nunca ligado à rolagem; desligado com "movimento reduzido".
- Botões + / − de zoom e "Mundo" (volta suave ao planeta inteiro).
- Foco automático: escolher um país gira e aproxima a câmera até ele.
- Nuvens procedurais decorativas (só modo Completo, botão para desligar; não são dados).
- "Ver no globo" nas abas Ofertas/Infoprodutos/Físicos e Oportunidades → `/radar?pais=XX` abre o globo no país.
- Regras puras em `src/services/radar/globe-motion.ts` (6 testes).

## Testado
Typecheck limpo; teste do módulo; Chromium autenticado em `/radar?pais=BR`: globo focou o Brasil, "Mundo" voltou ao planeta, zoom aproximou, velocidade salva, zero erros de página.

## Planejado (não feito)
Camadas novas com fonte/critério, painel de marcador completo, comparação com moeda/poder de compra/barreiras, Fases 2+ do pedido. Fluidez em aparelho físico não verificada.
