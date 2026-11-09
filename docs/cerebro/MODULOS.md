# Módulos e status

Fonte única de status com evidência: `PROGRESS.md`. Este arquivo só aponta onde fica cada módulo. A Ninja monta o "Mapa vivo" lendo os selos 🟢 🟡 🔴 ⏸ do PROGRESS.md; item 🟢 sem evidência escrita aparece como "existe código; sem teste registrado".

| Módulo | Telas | Regras | Status (ver PROGRESS.md) |
|---|---|---|---|
| Visão Geral | `index`, `hoje`, `alerts`, `atividade`, `notificacoes` | `executive-data.ts`, `notifications.ts`, `activity-feed.ts` | a confirmar por item |
| Ninja AI | `conversa-ia`, `diagnostico-ia`, `recomendacoes-ia`, `intelligence`, `cerebro-projeto` | `ninja-ai-*.ts`, `project-brain.ts` | Cérebro: parcial (falta chave do GitHub e chaves Groq/Cloudflare para teste real) |
| Radar | `radar`, `offer-mining`, `demand-finder`, `viabilidade`, `oportunidades-renda`, `laboratorio` | `services/radar/`, `global-intelligence/` | ver PROGRESS.md |
| Biblioteca de anúncios | `ad-library` | `ad-library-reference.ts` | ver PROGRESS.md |
| Campanhas | `campaigns`, `criar-campanha`, `media-amplifier`, `ninja-organica`, `postador-automatico` | `campaign-wizard.ts` | ver PROGRESS.md |
| Criativos | `creator` | `video-timeline.ts`, `image-doc.ts`, `creator-library.ts` | ver PROGRESS.md |
| Fábrica de Produtos | `fabrica` | `product-*.ts` | 🟢 com evidência; venda depende do checkout |
| Sites e SEO | `meus-sites`, `seo-auto` | `site-health.ts`, `ninja-seo-auto.ts` | ver PROGRESS.md |
| Vendas | `sales`, `commerce`, `finance`, `afiliados`, `members`, `ofertas`, `plataformas-gateway` | `ninja-profit.ts`, `affiliate-ledger.ts` | Stripe/compra real: pendente (fica para o fim) |
| Dados | `data`, `track`, `funnels`, `meus-funis`, `experiments`, `reports`, `origem-vendas` | `funnel-lab.ts`, `experiments.ts` | ver PROGRESS.md |
| Distribuição | `fila-publicacao`, `crm`, `crm-mensagens`, `automation` | `distribution-queue.ts`, `crm-*.ts` | ver PROGRESS.md |
| Integrações | `integrations`, `conexoes`, `sincronizacoes`, `api-keys`, `plugins` | `connection-catalog.ts` | ver PROGRESS.md |
| Segurança | `auditoria`, `permissoes`, `diagnostico`, `settings.security` | `platform-health.ts` | ver PROGRESS.md |
