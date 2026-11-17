# D7 · Radar e Biblioteca — primeira aplicação

17/11/2026 · Somente Lote A · PARCIAL, não 100%.

## O que mudou
- Cabeçalho do Radar mais curto, abas acessíveis e cantos de mira externos.
- Globo e seus arquivos internos preservados.
- Biblioteca com resumo rastreável e saturação marcada como estimativa.
- Meta identificada por monograma M, sem inventar logotipo ou miniatura.
- Autorização em LED, orientação em gaveta e detalhes recolhidos.
- Botões da Biblioteca usando o componente D3 existente, sem mudar os comandos.
- Ofertas com estados D3, nota com selo e campos protegidos do mascote.
- Nenhuma IA, migração, alteração de segredo, conta, pagamento ou publicação.

## Arquivos alterados
src/routes/radar.tsx; src/routes/ad-library.tsx; src/components/radar/RadarOffersTab.tsx; src/styles.css; roadmap.md; PROGRESS.md; docs/cerebro/DECISOES.md. Novo: este relatório. Nenhum novo componente nem mudança de arquitetura.

## Contagem autenticada antes → depois
Contagem do conteúdo da tela; menu global excluído. Mesmos filtros e conta. As vistas estavam sem ofertas/anúncios no projeto, não se aplica a todos os possíveis cartões.

| Vista | Botões | Links | Campos | Metrica |
|---|---:|---:|---:|---:|
| Radar / Globo | 83 → 83 | 1 → 1 | 1 → 1 | 0 → 0 |
| Radar / Ofertas | 15 → 15 | 0 → 1 | 3 → 3 | 0 → 0 |
| Biblioteca / Em alta | 5 → 8 | 2 → 2 | 7 → 7 | 0 → 2 |
| Coleções | 2 → 2 | 0 → 0 | 1 → 1 | 0 → 0 |
| Modelar | 1 → 1 | 0 → 0 | 3 → 3 | 0 → 0 |

Os contadores existentes do globo não são Metrica; foram preservados. Biblioteca ganhou dois botões de origem e um LED clicável; Ofertas ganhou link para Integrações. Nenhuma ação observada desapareceu. Textos longos de orientação passaram para Detalhes.

## Evidências
- 25 testes existentes em cinco arquivos passaram, incluindo proteção transversal contra comandos Attached inexistentes.
- Última compilação automática: OK. O símbolo applyAttachedRequirements não está no __root.tsx real; não foi inventada uma propriedade Window.
- Chromium com conta Max: cinco vistas em 1280×1800 e 390×800, sem rolagem horizontal, zero erros JavaScript; axe-core 4.10.3 sem violações de contraste em main no tema aprovado.
- Importação com link inválido exibiu aviso, sem salvar dados.
- Adicionar ou importar no Radar abriu o formulário manual, sem salvar.
- LED de autorização e Corrigir agora levaram para /integrations. A captura imediata da gaveta não comprovou visualmente sua animação concluída; destino foi confirmado pelo navegador.
- HTTP 503 simulado exclusivamente no navegador exibiu Consulta não concluída. Não foi uma expiração real de autorização.
- SHA-256 verificou arquivos RadarGlobe2D, RadarGlobe3D, RadarGlobeSection, RadarGlobeTerra e GlobeTerraReal intactos. git diff --stat não produziu saída útil no ambiente gerenciado; hashes são a evidência utilizada.
- Capturas antes/depois e celular: /tmp/browser/d7. Prints entregues separadamente, sem credenciais.

## Marcas em monograma
Meta M. Fontes nas ofertas usam o LogoMarca existente, com sigla quando não cadastradas; cartões com ofertas não foram observados nesta rodada. Não foi adicionado catálogo paralelo de marcas.

## Planejado / limites
Não publicar ainda. Lotes B/C não executados. Faltam todos os seis estados por painel, demais abas do Radar, cartões preenchidos com dados oficiais, dossiê completo em gaveta e novos filtros externos sincronizados com o globo. Não foram inventadas ações Testar ou dados de vendas/gastos ausentes. FPS antes/depois não medido; dispositivo físico e alvos internos do globo não validados. Somente o tema original foi testado; nenhum segundo tema foi criado. O clique com animação ativa não estabilizou no primeiro teste e foi repetido com movimento reduzido: interação sem redução continua não comprovada. Token vencido real exige ambiente de teste apropriado, sem invalidar as conexões do dono.

## O que Max precisa avaliar
### Continuação após escolha D7 antes de D8
Atualização: gaveta visual corrigida e capturada dentro da tela do celular (posição fixed, z-index 50). Regra global agora exclui portais .fixed, preservando a camada declarada pelo componente. A pendência visual descrita no parágrafo seguinte foi resolvida; demais limites permanecem.
Fontes e saúde recebeu componentes D3 e indicadores condicionados a data válida de coleta. Corrigida animação de escala do LED clicável, mantendo animação decorativa no anel. 16 testes passaram; seis vistas autenticadas com animações ativas em desktop/celular, zero erros JS, overflow ou falhas de contraste no tema original. Navegação Corrigir agora confirmada. Captura da gaveta ainda não exibe o painel apesar de acessível, portanto apresentação da camada continua pendente. Nenhuma coleta executada. Globo intacto. Não publicado, D8 adiado, D7 ainda parcial; não há 100% comprovado.

Olhar Radar e Biblioteca no notebook e celular, uma tela por vez; dizer qual apresentação ficou fraca ou qual marca está faltando. Autorizações externas reais continuam pendentes. O Lote A não deve ser marcado 100% com esta evidência parcial.