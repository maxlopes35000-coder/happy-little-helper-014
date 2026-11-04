# VOLUME 07 — CATÁLOGO DE CONEXÕES (Parte 1/1)
Itens: NP-INT-001 a NP-INT-104
> INSTRUÇÃO PARA A LOVABLE: salve este arquivo em /docs/livro-mestre/07a_CATALOGO_DE_CONEXOES.md sem alterar o texto. Só implemente quando o Mm pedir um bloco (veja 00_PROMPT_MESTRE.md).

Como ler: cada item é um cartão da Central de Integrações. Campos: Libera (o que a conexão entrega), Acesso (OAuth, Chave, Webhook, Sem credencial, Assistido ou Aprovação), Credencial (o que o Mm precisa criar ou colar), Onde (site). Botões por tipo de acesso: ver 00_FOCO_FAZER_FUNCIONAR.md, seção 5. Prioridade: P0 primeiro. [CONFIRMAR NA DOC OFICIAL] = confirme o link, o acesso e os limites na documentação oficial antes de construir; se não confirmar, deixe "Aguardando credenciais" e avise. Importe tudo para a tabela conexoes_catalogo. Todo cartão nasce "Não configurada" e só vira "Conectado e verificado" depois de uma chamada real com sucesso.

## Publicidade (anúncios pagos)
- NP-INT-001 [P0][AGORA] Google Ads (JÁ CONECTADO pelo dono; preservar): libera contas, campanhas, métricas e o Planejador de Palavras-chave. Acesso OAuth + developer token. Onde: https://developers.google.com/google-ads/api . Só verificar, listar contas e mostrar a última sincronização.
- NP-INT-002 [P0][AGORA] Meta Ads (Marketing API): libera contas de anúncio, campanhas e métricas das contas em que o Mm tem papel. Acesso OAuth. Credencial: app de desenvolvedor (ID e segredo) com permissões ads_read e ads_management. Onde: https://developers.facebook.com . Token de longa duração expira: mostrar a validade e o botão Reconectar. [CONFIRMAR NA DOC OFICIAL] se o app em modo de desenvolvimento basta para contas próprias.
- NP-INT-003 [P1][EXTERNO] TikTok Ads (Marketing API): libera campanhas e métricas do TikTok. Acesso Aprovação + OAuth (autorização do anunciante). Credencial: app aprovado, token. Onde: https://business-api.tiktok.com/portal . [CONFIRMAR NA DOC OFICIAL] prazo e requisitos de aprovação.
- NP-INT-004 [P3][EM BREVE] Microsoft Advertising: cartão já existe como "Em breve"; manter a página explicando o que fará e sem botão de conexão.
- NP-INT-005 [P2][EXTERNO] Pinterest Ads: libera campanhas e métricas. Acesso OAuth com app aprovado. Onde: https://developers.pinterest.com . [CONFIRMAR NA DOC OFICIAL] acesso a anúncios.
- NP-INT-006 [P3][EXTERNO] Snapchat Ads: libera campanhas e métricas. Acesso OAuth. Credencial: app (ID e segredo). Onde: https://developers.snap.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-007 [P3][EXTERNO] LinkedIn Ads: libera campanhas B2B. Acesso Aprovação + OAuth. Onde: https://developer.linkedin.com . [CONFIRMAR NA DOC OFICIAL] programa de parceiros de marketing.
- NP-INT-008 [P3][EXTERNO] Anúncios nativos (Taboola e Outbrain): libera campanhas e custo por clique em redes de conteúdo. Acesso Chave ou OAuth por conta aprovada. [CONFIRMAR NA DOC OFICIAL] as APIs de cada uma.
- NP-INT-009 [P1][AGORA] Meta Conversions API (eventos do servidor): envia compra, lead e checkout do servidor para a Meta, com deduplicação por event_id. Acesso Chave (token do pixel). Onde: Gerenciador de Eventos em https://business.facebook.com/events_manager . Evita perder venda por bloqueio de navegador.
- NP-INT-010 [P2][EXTERNO] TikTok Events API: envia eventos de conversão do servidor. Acesso Chave (token do pixel). Onde: TikTok Ads Manager > Eventos. [CONFIRMAR NA DOC OFICIAL].
- NP-INT-011 [P1][DEPOIS] Google Ads conversões offline e conversões otimizadas: envia vendas reais (de Hotmart, Kiwify, Stripe) de volta ao Google Ads pela conexão do item NP-INT-001. Acesso OAuth já existente. Só com consentimento e dado mínimo.

## Analytics, SEO e rastreamento
- NP-INT-012 [P0][AGORA] Google Analytics 4 (Data API): libera visitas, origens e conversões dos sites. Acesso OAuth (mesmo fluxo do Google Ads). Onde: https://developers.google.com/analytics/devguides/reporting/data/v1 . Precisa ativar a API no projeto do Google Cloud (https://console.cloud.google.com).
- NP-INT-013 [P0][AGORA] Google Search Console: libera consultas, páginas, cliques, impressões e países dos sites do Mm (dado OBSERVADO só dos sites dele) e envio de sitemap. Acesso OAuth. Onde: https://developers.google.com/webmaster-tools .
- NP-INT-014 [P1][AGORA] Google Tag Manager: libera ler e organizar tags e gatilhos. Acesso OAuth. Onde: https://developers.google.com/tag-platform/tag-manager/api/v2 .
- NP-INT-015 [P0][AGORA] Google Merchant Center (Merchant API): libera listagens gratuitas de produto e o relatório Mais vendidos por país e categoria (BestSellersProductClusterView). Acesso OAuth. Onde: https://merchants.google.com e https://developers.google.com/merchant/api . A Content API for Shopping foi desativada em 18/08/2026: usar só a Merchant API.
- NP-INT-016 [P0][AGORA] YouTube Data API (leitura pública): libera vídeos mais populares por país (videos.list com chart mostPopular) e busca por tema. Acesso Chave (Google Cloud). Cota padrão de 10.000 unidades por dia: controlar o gasto por coleta. Onde: https://developers.google.com/youtube/v3 .
- NP-INT-017 [P1][AGORA] YouTube do Mm (canal): libera métricas do canal e envio de vídeos. Acesso OAuth. Limite conhecido: projetos de API não auditados podem ficar limitados a vídeo privado; mostrar o aviso na tela. Onde: https://developers.google.com/youtube/v3 .
- NP-INT-018 [P2][EXTERNO] Google Business Profile (Perfil da Empresa): libera publicar e responder avaliações de negócio local. Acesso Aprovação + OAuth. Onde: https://developers.google.com/my-business . [CONFIRMAR NA DOC OFICIAL] acesso às APIs.
- NP-INT-019 [P1][AGORA] PageSpeed Insights API: libera nota de velocidade e problemas de cada página para a Auditoria de SEO. Acesso Chave grátis (Google Cloud). Onde: https://developers.google.com/speed/docs/insights/v5/get-started .
- NP-INT-020 [P2][DEPOIS] Chrome UX Report (CrUX): libera velocidade medida por usuários reais. Acesso Chave (Google Cloud). Onde: https://developer.chrome.com/docs/crux/api . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-021 [P2][AGORA] Bing Webmaster Tools e IndexNow: libera envio de sitemap e aviso de URL nova ao Bing e outros buscadores (não ao Google). Acesso Chave. Onde: https://www.bing.com/webmasters e https://www.indexnow.org .
- NP-INT-022 [P2][EXTERNO] Microsoft Clarity: libera mapas de calor e gravações de sessão do site. Acesso Chave de exportação. Onde: https://clarity.microsoft.com . [CONFIRMAR NA DOC OFICIAL] a API de exportação.
- NP-INT-023 [P1][AGORA] Pixel da Meta e tag do Google no site do Mm: instala o rastreamento com eventos padrão (PageView, ViewContent, InitiateCheckout, Purchase) e UTM. Acesso Sem credencial (IDs do pixel e da tag). Ver módulo Rastreamento.
- NP-INT-024 [P2][EXTERNO] Google Trends API: libera interesse de busca relativo por região (não é volume). Acesso Aprovação (alpha por inscrição). Onde: https://developers.google.com/search/blog/2025/07/trends-api . Enquanto não houver acesso: link assistido para https://trends.google.com/trends/ e registro manual.
- NP-INT-025 [P1][DEPOIS] Google Cloud BigQuery (dados públicos): libera a tabela bigquery-public-data.google_ads_transparency_center (creative_stats), que cobre só Europa (EEE) e Turquia. Acesso Conta de serviço. Onde: https://console.cloud.google.com . Mostrar o limite de cobertura na tela.
- NP-INT-026 [P1][AGORA] Google Sheets e Drive: libera importar e exportar planilhas e CSV. Acesso OAuth. Onde: https://developers.google.com/sheets/api .

## Mercado e Radar (fontes de dado)
- NP-INT-027 [P0][AGORA] Mercado Livre (mais vendidos): libera os 20 mais vendidos por categoria no Brasil (GET /highlights/MLB/category/{id}). Acesso OAuth (token do app). Onde: https://developers.mercadolivre.com.br/mais-vendidos-no-mercado-livre . Atualizar a cada 6 horas.
- NP-INT-028 [P1][AGORA] Mercado Livre (tendências de busca): libera o que mais se pesquisa (recurso trends). Acesso OAuth. Onde: https://developers.mercadolivre.com.br/consulte-as-tendencias-de-busca-com-o-recurso-trends . [CONFIRMAR NA DOC OFICIAL] o endereço exato e o token.
- NP-INT-029 [P0][AGORA] Nager.Date: libera feriados por país e ano para as Datas por País. Acesso Sem credencial. Onde: https://date.nager.at/Api . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-030 [P0][AGORA] Banco Mundial: libera usuários de internet, renda por habitante e população por país para o peso do país no Opportunity Score. Acesso Sem credencial. Onde: https://datahelpdesk.worldbank.org (API v2). [CONFIRMAR NA DOC OFICIAL].
- NP-INT-031 [P1][AGORA] Wikimedia (visitas de páginas): libera interesse por assunto e idioma. Acesso Sem credencial. Onde: https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/ . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-032 [P1][AGORA] Câmbio: libera cotação do dólar e do euro para converter receita e gasto. Acesso Sem credencial. Onde: https://dadosabertos.bcb.gov.br (PTAX do Banco Central) e https://www.ecb.europa.eu/stats/eurofxref/ . Sempre mostrar a data da cotação.
- NP-INT-033 [P1][EXTERNO] Biblioteca de Anúncios da Meta (API): libera anúncios de política e temas sociais de qualquer país e todos os anúncios entregues na UE e no Reino Unido. NÃO traz anúncios comerciais do Brasil. Acesso Chave/OAuth com identidade confirmada. Onde: https://www.facebook.com/ads/library/api .
- NP-INT-034 [P1][AGORA] Biblioteca de Anúncios da Meta (site, modo assistido): para anúncios comerciais do Brasil. Acesso Assistido: link de busca por país e palavra-chave, cadastro manual com selo MANUAL, contagem de anúncios ativos. Onde: https://www.facebook.com/ads/library .
- NP-INT-035 [P1][AGORA] Centro de Transparência de Anúncios do Google (site): anúncios no mundo todo. Acesso Assistido (link de busca, registro manual). Onde: https://adstransparency.google.com .
- NP-INT-036 [P1][AGORA] TikTok Creative Center (site): hashtags, vídeos e anúncios em alta. Acesso Assistido. Onde: https://ads.tiktok.com/business/creativecenter . A API de pesquisa do TikTok é só para pesquisadores sem fins lucrativos: não serve ao Mm.
- NP-INT-037 [P1][AGORA] Vitrines sem API pública (Amazon Mais Vendidos, Hotmart Mercado, ClickBank Marketplace, Shopee, Mercado Livre Tendências): ofertas e infoprodutos em alta. Acesso Assistido: link, cadastro manual (nome, link, plataforma, comissão, data de entrada, anúncios ativos vistos) e importação CSV. Nunca raspar.
- NP-INT-038 [P1][AGORA] Importação CSV e JSON universal: libera trazer qualquer dado exportado de outra ferramenta, com mapeamento de colunas, prévia e selo MANUAL. Acesso Sem credencial.
- NP-INT-039 [P2][EXTERNO] AliExpress Afiliados: libera produtos em alta e links de afiliado. Acesso Aprovação. Onde: https://portals.aliexpress.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-040 [P2][EXTERNO] Amazon Associados e SP-API: libera dados de produto e afiliado; a SP-API é para vendedor. Acesso Aprovação. Onde: https://affiliate-program.amazon.com.br e https://developer-docs.amazon.com/sp-api . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-041 [P3][EXTERNO] Shopee Open Platform: libera pedidos e produtos de vendedor. Acesso Aprovação. Onde: https://open.shopee.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-042 [P3][EXTERNO] TikTok Shop (API de parceiros): libera pedidos e produtos da loja. Acesso Aprovação. Onde: https://partner.tiktokshop.com . [CONFIRMAR NA DOC OFICIAL].

## Comércio e lojas
- NP-INT-043 [P1][AGORA] Mercado Livre (vendedor): libera pedidos e anúncios próprios. Acesso OAuth com escopo de vendedor (mesmo app do item NP-INT-027). Onde: https://developers.mercadolivre.com.br .
- NP-INT-044 [P2][AGORA] Shopify: libera pedidos, produtos e clientes. Acesso Chave (token de app personalizado) e webhooks. Onde: https://shopify.dev .
- NP-INT-045 [P2][AGORA] WooCommerce: libera pedidos e produtos de loja em WordPress. Acesso Chave (consumer key e secret) e webhooks. Onde: https://woocommerce.github.io/woocommerce-rest-api-docs/ .
- NP-INT-046 [P2][DEPOIS] Nuvemshop: libera pedidos e produtos. Acesso OAuth. Onde: https://tiendanube.github.io/api-documentation/ . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-047 [P3][DEPOIS] Loja Integrada, Tray, Yampi e VTEX: libera pedidos e produtos. Acesso Chave ou OAuth. [CONFIRMAR NA DOC OFICIAL] a API de cada uma.

## Infoprodutos e afiliados (vendas por webhook)
- NP-INT-048 [P0][AGORA] Webhook genérico: URL própria com token e assinatura HMAC; recebe POST de qualquer plataforma, guarda o corpo bruto, valida, deduplica e mostra no Registro de sincronização. Acesso Webhook. É a porta para tudo que não tiver conector pronto.
- NP-INT-049 [P0][AGORA] Hotmart: libera vendas, reembolsos, assinaturas e produtos. Acesso Chave (client_id e client_secret) e Webhook (valida pelo hottok). Onde: https://developers.hotmart.com e Hotmart > Ferramentas > Webhook. [CONFIRMAR NA DOC OFICIAL] os passos atuais.
- NP-INT-050 [P0][AGORA] Kiwify: libera compra aprovada, recusada, reembolso, chargeback, boleto e Pix gerados e assinaturas. Acesso Chave (client_id e client_secret trocados por token Bearer em POST /oauth/token, validade de 24 horas) e Webhook assinado com HMAC-SHA1 sobre o corpo bruto (parâmetro signature). Deduplicar por order_id mais tipo de evento. Onde: https://docs.kiwify.com.br .
- NP-INT-051 [P1][AGORA] Eduzz: libera vendas e assinaturas. Acesso Chave e Webhook. Onde: https://developers.eduzz.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-052 [P1][AGORA] Monetizze: libera vendas por postback. Acesso Webhook (postback) e Chave. [CONFIRMAR NA DOC OFICIAL] onde configurar.
- NP-INT-053 [P1][AGORA] Braip: libera vendas por webhook. Acesso Webhook. [CONFIRMAR NA DOC OFICIAL].
- NP-INT-054 [P1][AGORA] Digistore24: libera vendas internacionais por IPN. Acesso Webhook (IPN) com chave de verificação. Onde: https://help.digistore24.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-055 [P1][AGORA] ClickBank: libera vendas e comissões de afiliado por IPN. Acesso Webhook (IPN) e Chave. Onde: https://support.clickbank.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-056 [P2][DEPOIS] Perfect Pay, Ticto e Greenn: libera vendas por webhook. Acesso Webhook. [CONFIRMAR NA DOC OFICIAL] cada uma.
- NP-INT-057 [P3][EXTERNO] WarriorPlus e JVZoo (mercado gringo): libera vendas por IPN. Acesso Webhook. [CONFIRMAR NA DOC OFICIAL].

## Pagamentos
- NP-INT-058 [P0][AGORA] Stripe (modo TESTE, já iniciado; preservar): libera cobrança, assinatura e reembolso. Acesso Chave (sk_test) e Webhook (whsec do destino de teste, assinatura Stripe-Signature sobre o corpo bruto). Onde: https://dashboard.stripe.com/test/apikeys . Produção só depois de um pagamento de teste completo, com chaves e webhook novos.
- NP-INT-059 [P1][AGORA] Mercado Pago: libera Pix, cartão e boleto no Brasil. Acesso OAuth ou Chave (access token). Onde: https://www.mercadopago.com.br/developers . Identidade fica no Mercado Pago, nunca na Ninja Promax.
- NP-INT-060 [P2][DEPOIS] PayPal: libera cobrança internacional. Acesso Chave (client id e secret) e Webhook. Onde: https://developer.paypal.com .
- NP-INT-061 [P2][DEPOIS] Asaas: libera Pix, boleto e cartão no Brasil. Acesso Chave. Onde: https://docs.asaas.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-062 [P3][DEPOIS] PagBank, Pagar.me e Iugu: libera cobrança no Brasil. Acesso Chave. [CONFIRMAR NA DOC OFICIAL] cada uma.
- NP-INT-063 [P3][EM BREVE] Ninja Pay (checkout próprio): Stripe e Mercado Pago por OAuth, preço por país. Fica POR ÚLTIMO; cartão visível como "Em breve".

## Mensageria, e-mail, CRM e automação
- NP-INT-064 [P0][AGORA] Telegram (alertas para o Mm): libera alertas de venda, erro, teto de gasto e conexão vencida no celular. Acesso Chave (token do bot, criado no @BotFather) mais o ID do chat. Grátis. Onde: https://core.telegram.org/bots/api .
- NP-INT-065 [P0][AGORA] E-mail transacional (Resend): libera e-mails de alerta e relatório. Acesso Chave. Onde: https://resend.com . Alternativas: SendGrid, Amazon SES, Mailgun.
- NP-INT-066 [P2][DEPOIS] SendGrid, Amazon SES e Mailgun: alternativas de e-mail transacional. Acesso Chave. Onde: https://sendgrid.com , https://aws.amazon.com/ses , https://www.mailgun.com .
- NP-INT-067 [P1][DEPOIS] E-mail marketing: Brevo, Mailchimp, ActiveCampaign, RD Station Marketing e MailerLite. Libera listas, envio e métricas. Acesso Chave ou OAuth. Só com opt-in e opção de sair. Onde: https://developers.brevo.com , https://mailchimp.com/developer , https://developers.activecampaign.com , https://developers.rdstation.com , https://developers.mailerlite.com .
- NP-INT-068 [P1][EXTERNO] WhatsApp Business Platform (Cloud API da Meta): libera mensagens com modelos aprovados, só para quem deu opt-in. Acesso Chave (token) + app. Onde: https://developers.facebook.com/docs/whatsapp . Sem envio em massa sem confirmação e sem lista comprada.
- NP-INT-069 [P2][DEPOIS] SMS: Twilio e Zenvia. Libera SMS e avisos. Acesso Chave. Só com opt-in. Onde: https://www.twilio.com/docs . [CONFIRMAR NA DOC OFICIAL] a Zenvia.
- NP-INT-070 [P2][DEPOIS] CRM externo: HubSpot, Pipedrive, RD Station CRM e Kommo. Libera contatos e negócios. Acesso OAuth ou Chave. Onde: https://developers.hubspot.com , https://developers.pipedrive.com , https://developers.kommo.com .
- NP-INT-071 [P1][AGORA] Zapier, Make e n8n: liga a plataforma a milhares de apps por webhook de entrada e de saída. Acesso Webhook. Onde: https://zapier.com , https://www.make.com , https://n8n.io .
- NP-INT-072 [P2][AGORA] Slack e Discord (webhook de alerta): libera alertas num canal. Acesso Webhook. Onde: https://api.slack.com e https://discord.com/developers/docs/resources/webhook .
- NP-INT-073 [P2][DEPOIS] Notion e Airtable: libera exportar relatórios e diário de testes. Acesso OAuth ou Chave. Onde: https://developers.notion.com e https://airtable.com/developers .
- NP-INT-074 [P2][DEPOIS] Google Calendar: libera lembrar a rotina diária de 20 minutos e datas comerciais. Acesso OAuth. Onde: https://developers.google.com/calendar .

## Social e publicação orgânica
- NP-INT-075 [P1][EXTERNO] Instagram (API Graph): libera publicar e ver métricas de conta Profissional ligada a uma Página do Facebook. Acesso OAuth. Onde: https://developers.facebook.com/docs/instagram-platform . [CONFIRMAR NA DOC OFICIAL] permissões e revisão do app.
- NP-INT-076 [P1][EXTERNO] Facebook Páginas: libera publicar e ver métricas da Página. Acesso OAuth. Onde: https://developers.facebook.com . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-077 [P1][EXTERNO] TikTok (publicação de conteúdo): libera enviar vídeos. Acesso Aprovação + OAuth. Limite conhecido: apps não auditados podem ficar limitados a vídeo privado. Onde: https://developers.tiktok.com .
- NP-INT-078 [P2][EXTERNO] Pinterest (orgânico): libera criar pins. Acesso OAuth. Onde: https://developers.pinterest.com .
- NP-INT-079 [P3][EXTERNO] LinkedIn (páginas): libera publicar em páginas. Acesso Aprovação + OAuth. Onde: https://developer.linkedin.com .
- NP-INT-080 [P3][EXTERNO] Threads: libera publicar e ver métricas. Acesso OAuth. Onde: https://developers.facebook.com/docs/threads . [CONFIRMAR NA DOC OFICIAL].
- NP-INT-081 [P3][EM BREVE] X (Twitter): libera publicar. Acesso Chave paga. Onde: https://developer.x.com . [CONFIRMAR NA DOC OFICIAL] o custo atual; cartão visível como "Em breve".

## IA e mídia
- NP-INT-082 [P0][AGORA] IA integrada da Lovable: alimenta a Ninja AI sem chave extra, se estiver disponível. Acesso Sem credencial. Dizer ao Mm o nome exato da integração e onde ativar.
- NP-INT-083 [P2][AGORA] OpenAI: alternativa para a Ninja AI, transcrição e legendas. Acesso Chave. Onde: https://platform.openai.com .
- NP-INT-084 [P2][AGORA] Anthropic (Claude): alternativa para a Ninja AI. Acesso Chave. Onde: https://console.anthropic.com .
- NP-INT-085 [P2][AGORA] Google Gemini: alternativa para a Ninja AI. Acesso Chave. Onde: https://aistudio.google.com .
- NP-INT-086 [P2][AGORA] ElevenLabs: libera narração de voz para vídeos e anúncios. Acesso Chave. Onde: https://elevenlabs.io .
- NP-INT-087 [P1][AGORA] Tradução: DeepL ou Google Cloud Translation. Libera traduzir oferta, anúncio e página para o idioma de cada país. Acesso Chave. Onde: https://www.deepl.com/pro-api e https://cloud.google.com/translate .
- NP-INT-088 [P1][AGORA] Banco de mídia livre: Pexels, Pixabay e Unsplash. Libera fotos e vídeos de licença livre no Editor, com o crédito do autor quando exigido. Acesso Chave grátis. Onde: https://www.pexels.com/api , https://pixabay.com/api/docs , https://unsplash.com/developers .
- NP-INT-089 [P3][EM BREVE] Geração de imagem por IA: NÃO construir agora (decisão do Mm pendente). Cartão "Em breve".

## Infraestrutura, segurança e domínio
- NP-INT-090 [P0][AGORA] Supabase (banco, login, funções): já é a base; mostrar o estado, as funções publicadas e os segredos existentes (só nomes). Acesso Sem credencial extra.
- NP-INT-091 [P1][AGORA] GitHub: libera versionar o código e restaurar versões. Acesso OAuth. Preferir o conector nativo da Lovable, se existir.
- NP-INT-092 [P1][AGORA] Cloudflare: libera DNS, domínio e proteção. Acesso Chave (token de API com escopo mínimo). Onde: https://dash.cloudflare.com . Domínio e hospedagem nunca são descritos como gratuitos.
- NP-INT-093 [P1][AGORA] Cloudflare Turnstile ou reCAPTCHA: protege formulários de lead contra robô. Acesso Chave. Onde: https://developers.cloudflare.com/turnstile e https://www.google.com/recaptcha/admin .
- NP-INT-094 [P2][DEPOIS] Monitoramento: UptimeRobot e Sentry. Libera aviso quando o site cai e erros no código. Acesso Chave. Onde: https://uptimerobot.com e https://sentry.io .
- NP-INT-095 [P1][AGORA] API pública da Ninja Promax: chaves npk_<live|test>_<prefixo>_<segredo> (hash e prefixo guardados; valor completo aparece uma vez), com escopos e limite por chave. Acesso Chave própria.
- NP-INT-096 [P1][AGORA] Webhooks de saída: a plataforma avisa outros sistemas (venda, alerta, conexão vencida) com assinatura HMAC e nova tentativa com espera crescente. Acesso Webhook.

## Regras de construção deste catálogo
- NP-INT-097 [P0][AGORA] Todo cartão tem o botão certo para o tipo de acesso (Conectar com OAuth, Colar chave, Gerar URL do webhook, Ativar fonte, Abrir busca e Registrar, Ver pedido de acesso) mais Testar agora, Desconectar com confirmação, Ver detalhes e Como conectar.
- NP-INT-098 [P0][AGORA] Todo cartão OAuth mostra os endereços de retorno exatos (publicado e visualização) com botão Copiar, e diz qual app de desenvolvedor o Mm precisa criar.
- NP-INT-099 [P0][AGORA] Toda falha mostra causa, próximo passo, código técnico e Copiar detalhes do erro, sem segredo; nunca só "tente novamente".
- NP-INT-100 [P0][AGORA] O painel "O que falta eu fazer" lê este catálogo e mostra, por conexão, o site, o que clicar, o que copiar, onde colar e a caixa "feito".
- NP-INT-101 [P1][AGORA] A tela Segredos do projeto lista, por integração, os NOMES de segredo exigidos e se existem (sim ou não), sem nunca mostrar valor.
- NP-INT-102 [P1][AGORA] Cada conexão tem cadência e cota visíveis (por exemplo YouTube 10.000 unidades por dia) e para sozinha ao esgotar a cota, marcando "Cota esgotada" até o dia seguinte.
- NP-INT-103 [P1][AGORA] Cada dado que entra por uma conexão grava source, source_type, collected_at, updated_at, confidence e methodology e leva o selo OBSERVADO; dado de webhook leva também o identificador do evento para deduplicar.
- NP-INT-104 [P2][DEPOIS] Se um serviço aparecer neste catálogo sem API pública confirmada, o cartão fica como Assistido ou Aprovação, nunca como "Conectado"; deixa isso agora tudo conclua tudo testa a plataforma se deu algum bug ou erro corrige tudo pra nada sair da nossa linha elite.