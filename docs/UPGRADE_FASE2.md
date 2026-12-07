# Fase 2 — os dois blocos que estavam "em breve"

Antes desta fase, o menu tinha exatamente duas abas marcadas como `soon` e que caíam em `/em-breve`:

- **Vendas → Assinaturas**
- **Vendas → Conectores externos**

As duas agora são rotas reais, com dado do projeto e nenhum mock.

## Assinaturas — `/assinaturas`

Fonte: tabela `customer_subscriptions` (a mesma que já alimentava a aba dentro de Pedidos).

- Cartões clicáveis de **ativas**, **em atraso** e **canceladas**, funcionando como filtro da lista.
- **Receita recorrente por mês** calculada de verdade: cada assinatura ativa é normalizada para o ciclo mensal (`dia`, `semana`, `mês`, `ano` × quantidade) e somada.
- Assinatura marcada como `cancel_at_period_end` aparece no total de ativas, mas **não** entra na receita recorrente.
- Nome do cliente vem de `customers`, nome da oferta de `offers`. Oferta removida não quebra a linha.
- Moedas diferentes não são somadas nem convertidas: o cartão mostra a principal e a lista mostra o valor original.
- Aviso explícito: a plataforma lê o que o provedor registrou, não cobra nem cancela assinatura.

## Conectores externos — `/conectores`

Fonte: `offers.metadata.externalCheckout` (sem migração — a coluna `metadata` já existia).

- Uma linha por oferta, com produto, preço e status.
- Campo de link + seletor de plataforma: Hotmart, Kiwify, Eduzz, Monetizze, Braip, Ticto, Pepper, Stripe, Mercado Pago, outra.
- Botão **Detectar** preenche a plataforma pelo domínio.
- Validação: só `https://` público, sem usuário/senha na URL, sem host interno (`localhost`, `10.`, `192.168.`), limite de 2048 caracteres.
- Salvar preserva as outras chaves do `metadata`; remover só apaga `externalCheckout`.
- Copiar e abrir o link direto da lista.

O conector **não** substitui o checkout próprio sozinho e **não** faz login na Hotmart/Kiwify. Ele guarda o destino; a venda continua sendo registrada pelo webhook/integração da plataforma.

## Arquivos

- `src/services/external-checkout.ts` — regra pura (parse, detecção de plataforma, normalização de ciclo, resumo de assinaturas).
- `src/services/external-checkout.test.ts` — 12 testes.
- `src/lib/external-connectors.ts` — hooks de leitura/gravação no `metadata`.
- `src/routes/assinaturas.tsx`
- `src/routes/conectores.tsx`
- `src/config/navigation-registry.ts` — as duas abas passaram de `soon` para rota real.

## Verificação

- `bun x vitest run src/services/external-checkout.test.ts` → 12 passaram.
- `bun run build` → exit 0.
- `tsc` dedicado não foi executado nesta rodada.
