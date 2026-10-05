# NINJA PROMAX — C14 GLOBALIZAÇÃO

## Escopo oficial
Fase 14 do Master Blueprint: languages, currencies, countries, payment methods. Módulos 081 (I18N), 147 (Globalization) e 148 (Timezone).

## Implementado
- runtime de locale persistente com pt-BR, en-US e es-ES;
- país e moeda de exibição persistentes;
- timezone persistente e usado em formatação de data/hora;
- Intl.NumberFormat / Intl.DateTimeFormat centralizados no runtime;
- painel operacional de idioma, país, moeda e fuso em Core;
- roteamento de pagamento reutilizado da arquitetura existente para exibir métodos por país/moeda;
- nenhum dado externo, câmbio, imposto ou conexão inventado.

## Critério de honestidade
A rota de pagamento exibida é a decisão determinística do adapter. Ela não significa que Stripe/Mercado Pago estejam conectados. Disponibilidade operacional exige conexão verificada e permanece separada.

## Pendências reais
- migrar todos os componentes restantes que ainda possuem formatação fixa pt-BR ou textos não ligados ao runtime;
- validar CI e, no fechamento final, E2E visual em dispositivos reais.
