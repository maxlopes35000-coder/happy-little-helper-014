# NINJA PRODUCT FACTORY — auditoria e estado (04–05/11/2026)

## Adendo 01/12/2026 — expansão 290 (histórico preservado)

NINJA TURBO agora abre Fábrica e Ninja Produtora pelas estações existentes, sem criar produto, alterar direitos ou disparar IA. Navegação autenticada estação→`/fabrica` validada em Chromium. Isso não revalida exportação PDF, aprovação de venda ou dados comerciais históricos descritos abaixo.

Próximas etapas: separar pesquisa sazonal/evergreen usando candidatos/ideias existentes, adicionar preview e evidências transparentes; ampliar formatos modularmente, só com APIs autorizadas. Canva não executa produção nesta etapa; não exibir design gerado sem resposta oficial. Reutilizar creator_projects/assets, product_builds/versions e offer_plans conforme `docs/SUPABASE_EXPANSION.md`.

Referências antigas à IA/gateway e renderização no servidor abaixo são históricas: regras atuais usam provedores privados gratuitos, PDF no navegador e direitos conferidos; não restaurar arquitetura antiga. EPUB/DOCX/cursos/planilhas/Canva permanecem planejados nesta expansão, sem prometer formatos disponíveis.

## 1. Auditoria: o que já existia e foi reaproveitado
| Necessidade | Reaproveitado de | Como |
|---|---|---|
| Ofertas de mercado | `market_radar_offers` (Radar de Ofertas) | Caçador lê as ofertas do projeto (sem preço — a tabela não tem) |
| Sinais de demanda | `radar_signals` (coletores oficiais) | Caçador e Análise contam sinais dos últimos 30 dias por termo/país |
| Volume de busca | Planejador do Google Ads (conector, só leitura) | `src/lib/google-ads-research.server.ts` |
| Oportunidades de renda | `income_opportunities` | Caçador lê; risco antifraude aparece no detalhe |
| Margem | `calculateMargin` (`src/services/ninja-viability.ts`) | Análise e portão de lançamento usam a mesma conta |
| Teto de risco | `radar_risk_ceilings` | Orçamento de teste nunca passa do teto (mesma moeda) |
| Tráfego próprio | `site_search_snapshots` (Search Console) | Cliques/impressões das consultas com o termo |
| IA | `src/lib/ai-gateway.server.ts` | Só no servidor; nunca recebe material de terceiros |
| Produto em Vendas | `products` / `offers` | "Cadastrar em Vendas" cria rascunho; checkout ativo é exigido para aprovar |
| Campanha | `campaign_drafts` | "Rascunho google/meta/tiktok" cria rascunho; nada é enviado |
| Arquivos | bucket privado `creator-media/<projeto>/factory/<produto>/` | Versões exportadas |
| Auditoria | `audit_log_change` | Mudanças de status/preço/direitos ficam registradas |

Não existia: ciclo candidato → direitos → análise → produto → PDF → oferta → aprovação, nem gerador de PDF (adicionado `pdf-lib`).

## 2. Drive de Pobre (investigado em 04/11/2026, sem login)
- Página inicial e `/termos`: HTTP 403 com verificação anti-robô.
- `robots.txt` proíbe `/api/`, `/download/`, `/stream/`, `/entrar`, `/registrar`, `/conta`, `/admin`, `/desafio`.
- `sitemap.xml` público só tem categoria + código opaco (sem título, autor, preço ou licença).
- **Decisão:** coleta automática bloqueada (seria contornar proteção). Só importação manual de endereço, sempre "Direitos desconhecidos" — referência e análise, nunca venda. O formulário de direitos trava as classes que liberariam venda para essa fonte.

## 3. O que foi construído (tela `/fabrica`, menu "Fábrica de Produtos")
- **Caçador:** busca nas fontes acima, histórico com contagens (encontrados, importados, duplicados, bloqueados por direitos, erros), importação idempotente (título+endereço normalizados; mesma regra no app e no banco), cadastro manual.
- **Direitos:** 8 classes; licença de terceiros exige documento https + confirmação de leitura; vencimento bloqueia; o banco zera "pode revender" para classes sem direito.
- **Análise:** 5 veredictos com evidências marcadas (OBSERVADO / ESTIMATIVA / HIPÓTESE / SEM DADO), margem, cenários só de preço, conversão para empatar, orçamento de teste limitado ao teto. Limiares são regras internas do NINJA, não benchmarks de mercado.
- **Criar:** ideias (hipóteses), sumário e capítulos pela IA a partir do planejamento; citações só para referências cadastradas (as inventadas são removidas); edição manual; temas de PDF; prévia = arquivo exportado (mesmos bytes); versões imutáveis.
- **Revisão:** 16+ checagens automáticas (inclui PDF renderizado no servidor) + 5 confirmações manuais (sem corretor ortográfico nem verificador de plágio conectados — dito na tela).
- **Lançamento:** oferta pela IA com cada benefício apontando o capítulo; bloqueio de escassez falsa, depoimentos, promessas e números fora do produto; portão de 9 itens recalculado no servidor; aprovação só pelo servidor (o banco recusa vinda do navegador).

## 4. Evidências
- Testes: `product-rights.test.ts`, `product-intelligence.test.ts`, `product-doc.test.ts` (29 testes) + `navigation-registry.test.ts`.
- Navegador (conta de teste temporária, apagada depois): busca → cadastro (inclui endereço do Drive de Pobre, travado) → análise com hipóteses da IA → produto criado → sumário + 7 partes escritas pela IA (173 s, 2.176 palavras) → revisão aprovada → PDF de 15 páginas → versão salva → oferta → cadastro em Vendas → aprovação recusada sem checkout ativo → com checkout ativo, aprovado (9/9) → rascunho de campanha Google. Tentativa de aprovar direto pelo banco: recusada (`server_check_required`).

## 5. Pendências honestas
- Ler o conteúdo de PDFs enviados pela pessoa (para análise de referência) ainda não existe.
- Exportação para EPUB/DOCX não existe; só PDF.
- Publicar/vender de verdade depende do checkout (Stripe fica para o fim, como combinado).
- Preço de concorrentes só vem do que a pessoa cadastra; nenhuma fonte oficial de preços está conectada.
