# NINJA PROMAX — ETAPA 3 — COMMERCE + CHECKOUT

## Gate de conclusão

A etapa só pode ser marcada como 100% quando o fluxo integrado estiver comprovado:

1. Produto persistido por projeto.
2. Oferta/preço/moeda persistidos sem ambiguidade.
3. Checkout recebe uma oferta válida e mantém o contexto do projeto.
4. Pedido é criado de forma idempotente.
5. Pedido preserva produto, cliente, valor, moeda, taxas e UTM.
6. Pagamento é criado pelo adapter autorizado.
7. Webhook verificado atualiza o pedido uma única vez.
8. Compra observada gera evento `purchase` canônico.
9. Tracking preserva visitor/session/click/conversion/UTM.
10. Attribution consegue consumir a compra e reconciliar receita.
11. Refund/cancelamento não duplica receita.
12. Isolamento por projeto/tenant é validado.
13. Erros, auditoria e estados de pagamento são observáveis.
14. Testes automatizados cobrem happy path, replay, falha e fronteiras.
15. CI verde.
16. E2E real/sandbox quando a integração externa exigir credenciais.

## Regra

UI isolada, mock, contrato sem persistência ou integração sem evidência operacional não contam como 100%.

## Ordem de execução

Commerce → Offer → Checkout → Order → Payment → Webhook → Purchase → Tracking → Attribution → Refund → E2E → Release gate.
