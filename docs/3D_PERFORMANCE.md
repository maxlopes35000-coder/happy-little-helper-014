# 3D — diagnóstico inicial e orçamento de evolução

01/12/2026 UTC. Reforma completa ainda **planejada**; esta etapa não promete FPS nem valida GPU/telefone físicos.

## Estruturas reaproveitáveis

`src/cenas/` contém 18 entradas no inventário local, incluindo `MotorCena.ts`, `Palco3D.tsx`, `shadow-core-scene.ts`, `shadow-core-motion.ts`, `section-environments.ts`, regras de progresso/poses e testes. AppShell monta ImmersiveEnvironment; emblemas de cabeçalho são CSS. A história do Overview é opt-in, com painel denso inicial.

Já existem importação dinâmica de Three.js, ResizeObserver, IntersectionObserver, pausa quando a aba some, perda de contexto/fallback e descarte de recursos. Esses mecanismos não comprovam ausência de lag.

## Achados e correção desta etapa

- Ambiente mecânico repetido aparecia no NINJA TURBO e atravessava visualmente a lista de atividade; mascote cobria setores em desktop/celular. AppShell agora não monta esses dois elementos **somente no escritório compacto**. Preferências e cenas de todas as outras telas preservadas.
- `MotorCena.ts` limita dt antes de estimar FPS, redefine `ult` ao agendar o frame e aloca Vector3 no laço de matrizes. Essa combinação precisa de revisão para medir tempo real separadamente de passo da simulação, evitar alocação por frame e não mascarar degradação. Não foi alterada nesta etapa, nem atribuída melhoria medida.
- Catálogo atual não equivale a nove ambientes totalmente exclusivos. Inspeção local é parcial, não perfil completo de todas as cenas/memória.

## Gates da próxima etapa

1. Medir frame interval real, draw calls, triângulos, pixel ratio e recursos após mount/unmount; registrar baseline e mudança por cena.
2. Reutilizar renderer lazy existente; não instalar segundo stack 3D concorrente. Regras/simulação independentes do desenho.
3. Escritório 3D opt-in, com versão compacta pronta antes dos modelos; reduced-motion ou baixa capacidade mantém a operação disponível.
4. Modelo original/licenciado para escritório/personagem próximo da câmera; não usar caixas como substituto final nem copiar anúncio. Referência citada ausente nesta rodada.
5. Partículas decorativas não representam oportunidades; dados reais precisam de vínculo/proveniência. Nada de contador fictício de agentes.
6. Pausar fora da viewport/aba, descartar geometria/material/textura/listeners, limitar animações concorrentes, adaptar qualidade e conservar scroll/toque nativo.
7. Validar cena não vazia, interação, contexto perdido, resize e retorno em computador/celular no navegador; medir FPS/memória no dispositivo real separadamente.

## Evidência disponível

Escritório compacto verificado em Chromium 1280×800/390×844 e reduced-motion, sem erros JS/overflow. Ausência do ambiente e mascote conferida após a correção. Não medimos ganho de FPS, consumo de bateria, áudio ou naturalidade corporal. Para validação física, abrir NINJA TURBO e alternar abas/busca/estações no aparelho do dono; próximas cenas exigirão captura de desempenho nesse aparelho.