# Diagnóstico de CI — bloqueios reais para build independente

**30/11/2026 · leitura dos logs GitHub Actions · sem alterações no código**

## Resultado observado

Foram consultadas execuções recentes dos workflows `ninja-promax-ci`, `C16 Production Gate` e `C8 Commerce Gate`, associadas ao commit da branch de continuidade.

Os três jobs terminaram com falha. Nos logs consultados, a etapa de lint encerrou com:
- 149 problemas totais;
- 79 erros;
- 70 avisos.

Exemplos de erros concretos:
- `src/services/chat-documents.ts`: regra `no-control-regex` e `no-useless-escape`;
- `src/services/ninja-ai-chat.ts`: regra `no-control-regex`;
- `src/services/offer-calculator.test.ts`: três ocorrências de `no-explicit-any`;
- `src/services/promax-voice-android.test.ts`: duas ocorrências de `no-explicit-any`;
- `src/services/radar/collectors.ts`: `no-useless-escape`.

Também há diversos avisos React Hooks e outras regras. O log indica que lint falhou e encerrou o job. Não se deve concluir, a partir desse trecho, que build, typecheck ou testes de integração passaram ou falharam; cada etapa precisa ser examinada separadamente.

## Implicação

Antes de preparar deploy independente, é necessário separar falhas preexistentes de regressões e deixar os gates de qualidade previsíveis. Corrigir os 79 erros em lote por autofix seria arriscado: pode alterar regex, tipos e lógica sem revisão.

## Próxima ação recomendada

1. Identificar a ordem das etapas de cada workflow e capturar resultados individuais de build, typecheck, testes e lint.
2. Agrupar os erros por regra e arquivo, começando por correções mecânicas pequenas e testes correspondentes.
3. Não desativar regras, não usar `--fix` global e não esconder falhas do gate.
4. Fazer cada correção em commits pequenos na branch isolada e reexecutar CI.
5. Não mesclar PR nem publicar enquanto os gates exigidos falharem.

## Segurança

Somente inspeção de logs. Nenhum código de aplicação, banco, Auth, Storage, secrets, cron, deployment ou tráfego foi alterado.