# Plano de restauração — prioridades e bloqueios

Data: 07/12/2026

## P0 — Crítico

| Item | Estado | Bloqueio |
| --- | --- | --- |
| Autenticação e sessão | funciona (Supabase auth) | — |
| Projeto e contexto | funciona; **estado vazio do Ninja AI corrigido nesta rodada** | — |
| Ninja AI — conversa | implementado | depende de provedor com cota (ver `AUDITORIA_NINJA_AI.md`) |
| Persistência de conversa | implementada (`ninja-ai-chat` por projeto) | — |
| Banco e migrations | aplicadas no Supabase de destino | comparação com o banco original: **NÃO VERIFICÁVEL** |
| Rotas essenciais | todas presentes (84 destinos) | — |

## P1 — Alta

| Item | Estado | Bloqueio |
| --- | --- | --- |
| Radar — globo e painéis | implementado | fontes pagas desligadas |
| Radar — fontes (Exa) | ligada e verificada por probe real | custo por consulta |
| Radar — Google Trends / World Bank / Nager.Date | existem no código onde implementados | requerem chave conforme a fonte |
| Integrações OAuth (Meta/Google/TikTok) | fluxo pronto | falta registrar o app do provedor (uma vez) |
| Biblioteca de anúncios | implementada, com modo assistido | Meta Ad Library exige token |
| Fábrica de produtos | implementada | depende de IA com cota |
| Criativos e editor | implementado | depende de IA com cota |
| Páginas de vendas | implementada + conector de checkout externo | — |

## P2 — Importante

| Item | Estado | Bloqueio |
| --- | --- | --- |
| Campanhas | implementado, publicação exige autorização | credenciais de anúncio |
| Vendas / CRM / checkout | implementado | Stripe/Mercado Pago em modo live a confirmar |
| Assinaturas | implementado nesta rodada | — |
| Conectores externos | implementado nesta rodada | — |
| Automações e fila de publicação | implementado | Telegram é o único canal com publicação automática permitida |

## P3 — Experiência

| Item | Estado |
| --- | --- |
| Mascote e cenas | substituído por versão leve (fase 1) |
| Modo leve / completo | implementado |
| Mobile | ajustado na fase 1 (sem GSAP em pointer grosso, canvas limitado) |

## O que exige decisão do dono

1. **Acesso ao projeto Lovable** para comparação real de código: export ZIP, repo original ou dump do banco. Sem isso, "o que foi perdido no backend" fica sem resposta — não por falta de esforço, por falta de dado.
2. **Registro dos apps OAuth** (Meta, Google, TikTok): uma vez cada, no painel do provedor.
3. **Confirmação do modo live** de Stripe e Mercado Pago.

## Regra aplicada nesta rodada

Trabalho em branch dedicada, PR aberto, sem merge na `main`, sem deploy de produção.
