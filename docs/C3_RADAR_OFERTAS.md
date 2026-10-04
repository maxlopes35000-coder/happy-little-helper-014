# C3 — Radar de Ofertas

## Objetivo
Registrar ofertas públicas observadas e comparar sinais ao longo do tempo para classificar tendência como EM ALTA, ESTÁVEL ou EM BAIXA.

## Evidência
- Fontes aceitas: sinais públicos autorizados, como Meta Ad Library e fontes públicas de demanda.
- Nenhum faturamento, venda, CTR privado ou dado privado de terceiro entra no cálculo.
- Cada oferta registra fonte, URL quando disponível, primeira observação, última observação e observações temporais.
- Uma única observação não é tratada como crescimento/queda: o motor retorna ESTÁVEL com SEM_BASE_TEMPORAL.

## Recomendações
A recomendação de criativo/público/campanha só é criada quando existe evidência OBSERVADO. O texto é uma hipótese operacional e não uma garantia de resultado.

## C4
market_radar_offers.saturation_status inicia como AGUARDANDO_C4. O índice de saturação não é inventado no C3. O C4 deverá alimentar observações da Ad Library/Offer Harvester e cruzá-las com as ofertas do radar.

## Estado atual
O banco real foi criado e verificado, porém está sem ofertas/observações. Isso é um estado honesto de ausência de fonte conectada, não falha de renderização.
