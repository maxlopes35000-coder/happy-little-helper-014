# NINJA PROMAX — Mapa de dependências

**27/11/2026 UTC · OBSERVADO no código/configuração; conexão não implica teste funcional.** Inventário de 138 arquivos em `auditoria-elite/dependencias-repositorio.json`, somente hosts e NOMES de variáveis. Sem valores secretos.

## Infraestrutura

| Dependência | Função atual | Portabilidade / risco | Estado auditado |
|---|---|---|---|
| Lovable Cloud | PostgreSQL/Auth/Storage origem; recursos server e administração | Export oficial + binários separados + configurações; não mudar binding para inspecionar destino | Origem ativa, catálogo real |
| Backend independente | Destino desejado | Não equivalente; requer comparação/restore e permissão | Histórico apenas, fallback no código |
| GitHub Git sync | Versionamento e pipelines | Código no repo não contém banco/Auth/Storage/segredos | Branch e registros deployment confirmados |
| GitHub API/Cérebro | Leitura privada, índice, issues aprovadas | Token cifrado server; chave de cifra deve ser portada por canal seguro | Conexões API disponíveis; indexação não executada |
| Vercel | Hospedagem alternativa, dois crons declarados | Preset já existe; plano/env server/cookies/redirects e trust proxy precisam revisão | Auth HTTP 200; integração bot GitHub |
| Cloudflare runtime | Hospedagem server no ambiente Lovable | Compatibilidade Vercel deve ser testada, não substituir por outro framework | Wrapper/preset no repo |
| @lovable.dev/vite-tanstack-config | Plugins Start/React/Tailwind/Nitro/env/aliases | Remover sem substituição comprovada quebra build | Preservado |
| @lovable.dev/cloud-auth-js | Social OAuth gerado | Migração exige reconfigurar provedores e callback; senha usa cliente backend | Preservado |
| @lovable.dev/mcp-js | MCP/OAuth/routes/plugin | Verificar issuer, audiência e trust forwarded headers | Preservado |
| Managed cron auth | Seis rotas public/cron com segredo de schedule | Credencial e scheduler precisam reconfiguração por ambiente; não duplicar | Jobs listados; não disparados |
| Payment webhook legado | Fonte em supabase/functions | Deployment real não listado nesta sessão; não remover rollback | Não verificado ao vivo |
| Workflow backup C16 | Tentativa de cópia por pipeline | Não prova backup Cloud, credenciais/runs não verificados | Código revisado, não executado |

Stack real do `package.json` nesta auditoria: React 19.2, TanStack Start 1.168.60, Router 1.170.41, Vite 8.1.5, Tailwind 4.2.1, Nitro beta, wrapper 2.28.0. Documentos antigos com Vite 7 são históricos; nenhuma atualização de pacote aplicada.

## Conexões acessíveis

Google Ads (OAuth/gateway), Google Search Console (OAuth/gateway) e Google Analytics (Measurement ID/API key sem gateway) estão vinculados segundo a ferramenta. Três conexões GitHub API disponíveis não vinculadas ao runtime; uma usada para consultas read-only nesta auditoria. Sem conexão Firebase listada; sem acesso administrativo Vercel ou ao destino independente demonstrado. Presença de variável/host não prova saldo, escopo, API ativa ou funcionamento.

## IA e custos externos

Groq e Cloudflare têm variáveis server presentes; GitHub Models também tem nome de variável presente, mas não se conclui uso pelo chat. Bridge privada usa Groq/Cloudflare; imagem Cloudflare, transcrição Groq. Gemini/OpenRouter e código opcional Mistral existem na bridge: verificar configuração/roteamento conforme regras do dono antes de habilitar. Não ativados nesta fase.

Nenhuma chamada de geração/transcrição/pesquisa paga foi feita. “Free” no nome do serviço não comprova plano grátis nem orçamento do provedor. Lovable créditos de edição/chat são distintos de consumo Cloud, IA externa e Vercel; comprar plano de edição não garante saldo Cloud.

## Seis jobs observados (UTC)

| Job | Expressão | Execuções teóricas/dia | Rota |
|---|---|---:|---|
| Inteligência global | 0 * * * * | 24 | /api/public/cron/global-intelligence |
| Coleta Radar | 20 * * * * | 24 | /api/public/cron/radar-collect |
| Publicação orgânica | */10 * * * * | 144 | /api/public/cron/organic-publication |
| Search Console | 40 * * * * | 24 | /api/public/cron/search-console |
| Cérebro reindexação | */30 * * * * | 48 | /api/public/cron/project-brain |
| Vigia | 50 * * * * | 24 | /api/public/cron/ninja-vigia |

**288 execuções teóricas/dia**, não contagem de execuções reais ou de chamadas externas. Compute cobra enquanto backend roda; jobs frequentes podem impedir pausa por inatividade. Não alterei agenda. O dono pode revisar em Mais → Banco de dados → Gerenciar → Jobs. Redução exige decisão sobre frescor e funcionamento, não corte automático.

## Integrações avaliadas (custo publicado ≠ custo da conta)

| Serviço | Função/benefício | Custo e cota | Key/OAuth | Restrições/dependências | Viabilidade |
|---|---|---|---|---|---|
| GA4 | Visitas, eventos e funis | Analytics padrão sem cobrança; API com cotas; export/360 podem cobrar | ID público para tracking; OAuth para relatórios | Consentimento, propriedade e minimização; não duplicar Firebase | Tracking existente, relatórios precisam acesso |
| Search Console | Demanda orgânica/site | API com cotas, sem compra de anúncios | OAuth | Propriedade verificada; dados de busca não todo mercado | Conector já vinculado, teste real pendente |
| Trends | Tendência relativa | RSS público existente; API alpha sem acesso aberto/cota garantida | Alpha por aprovação | Não usar endpoints privados ou scraping | Feed existente; API futura condicionada |
| Google Ads | Planejamento/palavras-chave | API por níveis/cotas; anúncios cobram investimento separado | OAuth + developer access via conector | Conta/escopos/quotas; nenhuma campanha sem aprovação | Leitura existente, envio não autorizado |
| Merchant Center | Catálogo afiliado elegível | API com cotas; mídia paga separada | OAuth | Merchant account, políticas/site/feeds; afiliado não ganha elegibilidade automática | Condicional, não implementado nesta fase |
| YouTube Data | Vídeos/sinais públicos | Docs atuais: 100 search.list/dia, 100 videos.insert/dia, 10.000 unidades/dia demais endpoints | API key leitura pública; OAuth escrita | Quotas por método, direitos, consentimento | Collector videos existente; uploads não testados |
| Meta Ads | Planejamento/gestão anúncios | Investimento cobrado; cotas API dependem conta/app | OAuth/token server | Business/app/escopos; autorização para gastar | Parcial, sem conexão comprovada |
| Meta CAPI | Conversões server | Infra/egress podem cobrar; cotas | Token server | Consentimento, dedupe, dados mínimos, evento real | Planejado, não envio nesta fase |
| Meta Ad Library | Referências autorizadas | API limitada por acesso/categoria/país; não prometer universal | Token e elegibilidade | snapshot pode conter token; nunca expor; direitos de criativos | Referências existentes; API ampla condicional |
| Instagram | Conteúdo autorizado de conta | Cotas/escopos por produto | OAuth | Tipo de conta/permissão/revisão; não scraping | Condicional |
| TikTok Ads | Campanhas autorizadas | Investimento + cotas API | OAuth/client credentials conforme API | Conta/app/escopos; nenhum envio agora | Condicional |
| TikTok Creative Center | Inspiração visual manual | Não foi confirmado endpoint oficial público automatizável | Não presumir | Não consumir endpoints internos/scraping | Link manual; automação bloqueada |
| TikTok Commercial Content API | Referências oficiais | Cotas/elegibilidade por aplicação | Client key/acesso aprovado | Docs oficiais: conjunto inicial de dados da UE, não mercado global | Condicional |
| Banco Mundial/Wikimedia/Nager | Contexto e calendário | APIs públicas; limites/políticas próprios, sem SLA garantido | Geralmente sem key | Cache e proveniência; dado não equivale a receita/online instantâneo | Collectors existentes |
| Mercado Livre | Tendências oficiais | Cotas/limites de app | Credenciais/token server | Endpoint/acesso regional, não volume de vendas inventado | Collector existente, teste não refeito |
| Groq | Texto/visão/transcrição | Free por modelo/organização; RPM/RPD/TPM/audio; Developer cobra por uso | Key privada | Saldo/plano real não lido; limite falha fechado | Bridge existente |
| Cloudflare Workers AI | Texto/imagem/áudio suportado | 10.000 neurons/dia grátis; paid excedente US$0,011/1.000 neurons | Token/account server | Modelo pode exigir billing; conta/plano não confirmado | Bridge existente |
| Open-source/browser | PDF, HTML, edição/cálculos | Sem chamada paga, mas CPU/GPU/energia e licenças | Nenhuma key para local | Memória/mobile; modelo local não é API ilimitada | Browser engines existentes; LLM local futuro |
| Firebase | Push/observabilidade complementar | Ver documento específico | Config pública + credencial server segura | Não substituir banco/Auth/Storage | Próxima fase, não conectado |
| Monitoramento/backup | Incidentes/recuperação | Cotas, retenção e ingestão por fornecedor | Credencial privada/OAuth conforme serviço | Redigir PII/segredos; teste real de incidente/restore | Providers no catálogo, sem leitura real comprovada |

Fontes oficiais: [Google Trends alpha](https://developers.google.com/search/apis/trends), [Ads quotas](https://developers.google.com/google-ads/api/docs/best-practices/quotas), [YouTube quotas](https://developers.google.com/youtube/data/determine_quota_cost), [Meta Archived Ad](https://developers.facebook.com/docs/marketing-api/reference/archived-ad/), [TikTok Commercial Content](https://developers.tiktok.com/products/commercial-content-api/), [Groq limits](https://console.groq.com/docs/rate-limits), [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [Vercel cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), [backend independente pricing](https://supabase.com/pricing). Para serviços sem tarifa numérica/cota verificada, custo permanece NÃO VERIFICADO; não estimar faturamento mensal como fato.

Não interpretar “unlimited API requests” de um plano como compute, egress, storage, disponibilidade e processamento ilimitados. Destino grátis pode pausar por inatividade; independência não garante uptime grátis. Vercel Hobby permite crons diários, não horários/10min, conforme docs atuais; plano contratado e elegibilidade comercial precisam confirmação.
