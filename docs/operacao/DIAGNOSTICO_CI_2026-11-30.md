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

## 2. Remediação de lint — rodada 1 (branch isolada)

Foram aplicadas correções localizadas, sem desativar regras ESLint e sem autofix global:
- Removidas expressões ternárias usadas como instruções isoladas no motor 3D e no globo.
- Substituídos caracteres NUL via string operation, removidos escapes desnecessários e corrigidos `prefer-const`.
- Removidos casts explícitos `any` dos testes de calculadora/voz, do Radar Capture Desk, do PROMAX, de componentes de rota e de funções server-side; adicionados contratos tipados para JSON/Supabase.
- Corrigido o componente público de página de vendas para chamar o hook de rota dentro de componente React nomeado.
- Mantida a lógica funcional e os limites de segurança; nenhuma alteração em banco, Auth, Storage, secrets, cron, domínio ou deploy.

**Estado:** alterações de código commitadas na branch `ops/continuidade-operacional-2026-11-29`. A CI completa da nova cabeça ainda precisa ser executada para confirmar lint, typecheck, testes e build. Os três runs antigos continuam registrando 79 erros/70 avisos e não devem ser tratados como validação das correções posteriores.
