# Prompt-228 — bugs confirmados e limites

## Diagnóstico
O arquivo src/routes/__root.tsx foi lido integralmente. Não possui a propriedade informada. Busca em src e seis testes preventivos confirmaram ausência. Não adicionar declaração Window ou chamada fictícia.

## Regra e conferência transversal adicional
Regra em termos do usuário: nenhuma tela, fluxo ou tarefa pode depender de um comando de anexo que não existe.
Todos os 1.012 arquivos executáveis/SQL das árvores src, public, extension, scripts, supabase e drizzle foram lidos integralmente nesta reconferência. Cada lugar, inclusive implementações alternativas e funções de banco, consta individualmente com caminho, grupo, bytes lidos, hash e resultado em docs/ATTACHED_228_SWEEP.tsv.

| Lugares | Arquivos lidos | Resultado da regra |
| --- | ---: | --- |
| Telas/navegação | 98 | Conforme |
| Componentes, incluindo chat/mascote/entrada | 187 | Conforme |
| Servidor, APIs, tarefas e funções | 138 | Conforme |
| Definições SQL e funções de banco | 109 | Conforme |
| Regras, bibliotecas, cenas, hooks e idiomas | 459 | Conforme |
| Ativos executáveis, bootstrap e utilitários | 21 | Conforme |

Zero usos dos cinco comandos Attached fictícios; seis testes preventivos reexecutados e passando. Não há correção adicional desse erro a aplicar. SQL lido não significa banco ao vivo executado; tarefas publicadas não acionadas. Registros pagos/enviados/reembolsados/fechados, permissões, configurações e exemplos preservados.

## Correções
1. **Salto na rotação:** o estado alterava o multiplicador do tempo total. Agora o ângulo acumula incremento por delta, com teste de transição concreto.
2. **Concorrência WebGL:** fundo pausado ainda retinha contexto e recursos durante a História. O mount ambiental agora descarta o motor durante canvas operacional visível e o recria após sair do palco.
3. **Adaptação móvel:** o breakpoint só era consultado ao montar. Assinatura de media query agora reduz segmentos/partículas ao redimensionar sem reload.
4. **Desenho fora da tela:** motor compartilhado verifica viewport antes de renderizar. Movimento permanece suspenso enquanto fora de vista.

## Evidência
- Suíte antes: 1.104 testes em 199 arquivos, nenhum erro.
- Regressões após: 15 testes selecionados passando.
- Suíte completa após correções: 1.105 testes em 199 arquivos passando; build automático OK 05:21:32 UTC.
- Chromium autenticado, 1280×1800 e 390×844: estado listening→idle; resize 8.720→6.768 triângulos; contexto perdido simulado→fallback/zero canvas; História→denso restitui ambiente e não mantém canvas decorativo durante palco; reduced-motion remove WebGL. Nenhum pageerror ou overflow.
- Capturas inspecionadas em /tmp/browser/shadow228; não são arquivos permanentes.
- Build automático OK 05:19:40 UTC.

## Referências
As nove imagens mostram turbina radial, câmara mecânica, ninja armado, esfera luminosa, túnel energético, montagem arquitetural, íris mecânica, corpo dissolvendo e gerador interno. São referências complementares à missão anterior, não assets inseridos no app. O visor Phantom atual não equivale ao personagem articulado das imagens.

## Não verificado
Não foi executada auditoria exaustiva manual de cada fluxo, API externa, pagamento, tarefa publicada ou banco ao vivo. Passar testes não demonstra ausência de todos os bugs. Fluidez/bateria/GPU e áudio físicos exigem aparelho: abrir /conversa-ia, alternar História/Painel denso em /dashboard e conferir efeitos nas preferências. Nenhuma nova cena completa de personagem/combate foi entregue, nenhuma alteração comercial ou publicação.