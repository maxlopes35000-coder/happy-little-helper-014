# Central de disparo + Motor orgânico

Dois módulos novos, já integrados ao app (rotas, menu, banco e Edge Functions).

## Rotas

| Rota | Menu | O que faz |
|---|---|---|
| `/campanhas-disparo` | Campanhas → Central de disparo | Campanha em massa com fila, retry e status |
| `/organico` | Sites e SEO → Motor orgânico | Páginas de busca, conteúdo curto, calendário e indicação |

## Banco

```bash
supabase db push
```

Migrations:

- `supabase/migrations/20261207090000_campaign_dispatch.sql`
- `supabase/migrations/20261207120000_organic_engine.sql`

Ambas criam tabelas escopadas por `user_id = auth.uid()` e RLS de dono.

## Edge Functions

```bash
supabase functions deploy campaign-dispatch
supabase functions deploy organic-engine
```

`supabase/config.toml` já marca as duas com `verify_jwt = false`; a autenticação é validada
manualmente no código (o redirect de indicação precisa ser público).

## Canais do disparo

| Canal | Como | Requisito |
|---|---|---|
| WhatsApp | Cloud API, template aprovado | Número Business, template, opt-in |
| Telegram | Bot API | Bot admin do canal/grupo |
| E-mail | Resend | Domínio verificado |
| Meta Ads | Marketing API, campanha pausada | App Meta, conta de anúncios, Page |
| Google Ads | Google Ads API, campanha pausada | Developer token + OAuth |
| Grupos WhatsApp/Facebook | Link manual | Sem API oficial para grupos de terceiros |

As credenciais são salvas por canal em `dispatch_accounts.config` (RLS de dono). Nada fica no front.

## Motor orgânico

- Gera 10 páginas (`oferta`, `guia`, `comparacao`, `erros`, `faq`, `isca`) com título, meta, corpo em
  markdown, FAQ e JSON-LD (`Product` + `FAQPage`) em `organic_pages`.
- Gera até 40 peças em 7 plataformas, com gancho, roteiro, legenda, hashtags e CTA em `organic_content`.
- Agenda 21 dias (`organic_content.scheduled_for`).
- Baixa `sitemap.xml` e dispara IndexNow.
- Cria link de indicação `.../organic-engine?r=código`, grava clique e redireciona com UTM.

Para publicar as páginas no site, ligue uma rota dinâmica que lê `organic_pages` pelo `slug`
e renderiza `body_md` + `schema`. O conteúdo já sai pronto para isso.

## Verificação feita

- `bun run build` concluído; `src/routeTree.gen.ts` regenerado com `/campanhas-disparo` e `/organico`.
- `tsc --noEmit` nos módulos novos (`src/features/dispatch`, `src/features/organic`): 0 erros.
- Não foi feito deploy no Supabase nem teste de envio real (sem credenciais dos provedores).
