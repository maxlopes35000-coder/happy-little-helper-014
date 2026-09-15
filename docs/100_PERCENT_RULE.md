# Regra de 100%

NINJA PROMAX só recebe 🟢 100% quando existe evidência de execução real do fluxo correspondente.

**Não conta como 100%:** tela pronta, botão pronto, mock, função isolada, contrato sem handler, integração sem credencial/teste, dado demo apresentado como real ou CI antigo.

**Conta como 100%:** implementação integrada + persistência correta + autorização/isolamento + tratamento de erro + observabilidade + testes automatizados + validação E2E quando houver dependência externa.

Dependências externas que não podem ser validadas no ambiente atual ficam como **bloqueadas**, nunca como aprovadas por suposição.
