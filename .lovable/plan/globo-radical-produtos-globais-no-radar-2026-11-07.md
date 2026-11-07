# Globo Radical — produtos globais no Radar

O globo antigo continua no app (reserva). Nada é removido.

## O que muda para você
1. **Todos os países:** o globo cobre todos os países do mundo. Não existe um país-base: os arcos ligam o país onde o produto vende ao país onde há procura.
2. **Camada "Produtos vendendo bem":** ao clicar num país, você vê uma lista de produtos digitais e físicos com nota de calor, preço, comissão e um botão **Abrir para vender** (link oficial de afiliado).
3. **Favorito: infoproduto low ticket.** Filtro já ligado de saída (ex.: até US$ 30). Você pode trocar a faixa de preço.
4. **Procura no Google:** em cada país, buscas em alta (Google Trends e Planejador de Palavras-chave, que já estão ligados) ao lado dos produtos.
5. **Anúncios do Instagram:** link para a Biblioteca de Anúncios oficial da Meta já filtrada pelo tema e país, além da análise que já existe.
6. **Botão Traduzir:** em qualquer título ou descrição estrangeira, a tradução para português aparece logo abaixo. Usa créditos de IA e fica guardada para não pagar duas vezes.
7. **Mercado menos disputado:** uma marca "pouca concorrência" aparece quando há procura alta e poucos produtos ou anúncios naquele país, sempre com a fonte mostrada.

## O que depende de você (conexões)
Nenhum produto ou número será inventado. Cada plataforma mostra dados só depois que sua conta estiver ligada:
- **Hotmart, Kiwify:** chave de afiliado/produtor.
- **Amazon Afiliados:** chaves da API de produtos (exige conta aprovada com vendas).
- **Shopee / AliExpress:** chave do programa de afiliados.
Enquanto uma plataforma não estiver ligada, o globo mostra "aguardando conexão", nunca uma lista falsa. Você também pode **importar produtos à mão** (planilha), marcados como MANUAL.

## Ordem de execução
1. Camada de produtos no globo + importação manual + filtro low ticket + marca de concorrência (funciona hoje).
2. Botão Traduzir.
3. Google Trends/Planejador por país no painel + link da Biblioteca de Anúncios.
4. Conectores de cada plataforma, um por vez, quando você mandar as chaves.

## Detalhes técnicos
- Nova tabela global `radar_products` (plataforma, país, título original, preço, moeda, comissão, link de afiliado, sinal de venda, origem OBSERVED/MANUAL, natural_key) + `radar_translations` (cache por hash do texto). RLS: leitura autenticada; escrita só pelo servidor.
- Coletores puros em `src/services/radar/collectors.ts` por plataforma, rodando no cron existente; regras de calor/concorrência puras e testadas em `src/services/radar/product-heat.ts`.
- Tradução via função de servidor autenticada usando a IA da plataforma; nunca roda automaticamente.
- Pontos do globo continuam vindo só de `buildGlobePoints`/`globe-terra.ts`.
