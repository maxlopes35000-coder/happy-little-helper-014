# A15 — E0: auditoria da Fábrica de PDF

Data: 2026-11-12 UTC. Escopo: somente leitura do aplicativo; geração local de demonstração, sem IA, rede autenticada ou alterações no banco. Skill aplicada: PDF.

## Erro informado
`src/main.tsx` não existe; busca em `src` não encontrou `implementAttachedRequirements`. Não adicionar métodos fictícios ao Window. Último registro consultado: build OK (00:27:09 UTC).

## O que existe (OBSERVADO no código)
- `/fabrica`, `FactoryBuilds.tsx`: planejamento, edição de capítulos, quatro temas, revisão, prévia real, download e versões.
- `product-doc.ts`: JSON de capítulos/seções/exercícios/referências; parser de parágrafos, listas, atenção e tabelas. Não é ainda o contrato completo de blocos A15.
- `product-pdf.ts`: via C, pdf-lib 1.17.1, A4, capa, sumário numérico, rodapés, tabelas, caixas. Sem chamada de IA para montar PDF.
- `product-factory-data.ts`: `product_builds` e `product_build_versions`; exportação em `creator-media`, URL assinada de 300 segundos. Não presumir baldes `uploads`/`gerados` ou função `pdf_gerar`: não encontrados na busca auditada. Configuração real do armazenamento não foi consultada.
- `product-factory.functions.ts`: escrita e revisão com sessão/permissão; planejamento e escrita usam `product-factory-ai.server.ts`. Ponte gratuita de texto existe; não comprovar fila persistente apenas pela presença da ponte.
- `system-diagnostics.ts`: capacidade atual `factory/criar`. Novas capacidades A15 não devem ser registradas como prontas nesta auditoria.

## Lacuna importante de custo
A busca encontrou geração/edição de imagens em `creator-ai.server.ts` dirigida ao gateway de IA, e não uma implementação gratuita Cloudflare comprovada. Não reutilizar essas chamadas na A15: contrariariam o pedido. Nenhuma foi executada nesta rodada. Imagens gratuitas, teto diário e reserva do chat permanecem planejados.

## Teste local da via C (OBSERVADO)
PDF manual marcado DEMONSTRAÇÃO; não aprovado nem salvo no aplicativo: 5 páginas, 4.209 bytes, 109 ms nesta execução local. Não representa tempo publicado. 0 páginas vazias e 0 palavras quebradas segundo o motor; 948 caracteres extraídos, acentos preservados. Metadados de título/autor presentes.

`pdffonts`: Helvetica, Helvetica-Bold e Helvetica-Oblique; **não embutidas**. 0 anotações e ausência de Outlines: sumário não clicável e sem marcadores. Esses recursos continuam planejados, não satisfeitos pela prévia existente.

QA visual: cinco páginas renderizadas e inspecionadas. Achados: introdução/conclusão quase vazias com o texto curto da amostra e baixo contraste do vermelho pequeno na capa. Sem cortes visíveis nesta amostra. Não corrigidos porque E0 é auditoria. A checagem atual de “palavras quebradas” não prova ausência de corte, título órfão ou imagem quebrada; não há revisão visual automática comprovada.

Arquivos de evidência entregues: `A15-demonstracao-motor-atual.pdf` e `A15-miniaturas-motor-atual.jpg`. Não são o guia de 20 páginas solicitado para E8.

## Vias A/B/C
- **C:** disponível no código e testada localmente; publicação e fluxo autenticado não verificados nesta rodada.
- **B:** planejada; não encontrada rota de impressão HTML com envio posterior à Central. Imprimir um PDF existente não equivale à via B pedida.
- **A:** planejada; documentação oficial consultada, mas token, plano, cota real e permissão da conta não verificados. Nenhuma chamada autenticada que consumisse cota foi feita.

Fontes oficiais consultadas em 2026-11-12:
- https://developers.cloudflare.com/browser-rendering/platform/limits/ — plano Free: 10 minutos/dia, 3 sessões simultâneas, Quick Actions uma solicitação a cada 10 segundos.
- https://developers.cloudflare.com/browser-rendering/rest-api/pdf-endpoint/ — documentação atual chama o serviço de Browser Run; aceita HTML/URL e pede token com **Browser Run - Edit**, ou binding. Endpoint atual documentado: `/browser-run/pdf`. Limites publicados não comprovam disponibilidade gratuita na conta do Max.

Não usar Puppeteer/processos locais no servidor publicado; runtime é Worker. Não seguir a indicação legada de Edge Functions do anexo: manter funções TanStack do projeto.

## Próximas etapas — PLANEJADO
E1 reaproveitar produtos/versões e validar blocos; E2 design com cores/fontes originais (as paletas alternativas do anexo não substituem a preferência permanente); E3 ilustrações sem gateway pago; E4 fontes embutidas, links/marcadores e teste das vias; E5 miniaturas, qualidade e aprovação explícita; E6 versão interativa privada com expiração; E7 kit e revisão de riscos; E8 testes integrais.

Também planejado: limite final de 20 MB validado no servidor, DOCX/TXT da Central, edição parcial com versionamento automático, oito prévias de temas, celular, fallback por cota, kit, GIF/vídeo e campos preenchíveis. Não criar tabelas duplicadas antes de analisar compatibilidade dos registros existentes.

## Testes e limites da evidência
21 testes passaram: product-doc (13) e product-rights (8). Falha do utilitário temporário ao importar fitz (não instalado); inspeção concluída com Poppler, extração por pdftotext e inspeção das estruturas com pdf-lib. Não alterado código do app por essa falha.

Só Max pode confirmar leitura no aparelho físico e aprovar o conteúdo. A permissão Browser Run deve ser confirmada/testada pelo campo seguro se necessário, nunca com chave no chat. Pexels/licenças, imagem Cloudflare, testes autenticados e todas as regras E8 não executadas continuam não verificados. Parar após E0.