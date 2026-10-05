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

## Fechamento técnico observado
- 🟢 Runtime de locale, país, moeda e timezone implementado e persistente.
- 🟢 Navegação principal, abas e estados centrais passam a reagir ao locale selecionado sem recarregar a página.
- 🟢 Formatadores identificados de moeda/data/hora foram migrados para o runtime central, incluindo segurança, alertas, inteligência, integrações, automação, comércio, campanhas, calendário e painéis de radar.
- 🟢 CI final observado no commit `4abb9d82ce9ad5afd69f252166e2feb75b486458`: TypeScript, lint e build passaram.

## Gaps que permanecem explicitamente conhecidos
- 🟡 A auditoria literal de **todos** os textos de todos os componentes ainda não pode ser chamada de 100%; existem telas profundas com strings históricas fora do dicionário central. Não inventamos cobertura total.
- 🟡 E2E visual/físico de troca de idioma/fuso fica reservado para o gate final, conforme regra do projeto.

**Status C14: 🟢 infraestrutura/runtime e formatação fechados; 🟡 cobertura literal integral de textos de UI e E2E físico.**
