# Segurança — Escudo em níveis (pedido A11 Modo Concha) · E0 auditoria (somente leitura)
Data: 2026-11-10 (UTC). Nada foi alterado no sistema nesta etapa.

## Portas públicas (endereços que qualquer um pode chamar)
| Porta | Proteção existente | Selo |
|---|---|---|
| /api/public/cron/* (6 tarefas: global-intelligence, ninja-vigia, organic-publication, project-brain, radar-collect, search-console) | authenticateCronRequest (só o agendador da plataforma) | OBSERVADO no código |
| /api/public/webhooks/stripe | assinatura Stripe conferida no corpo bruto antes de ler | OBSERVADO no código |
| /api/public/webhooks/inbound/$endpointId (Kiwify/Hotmart/Zypher/genérico) | assinatura/token por endpoint, segredo só no servidor | OBSERVADO no código |
| /api/v1 (API Ninja por chave) | chave com hash SHA-256 + limite de pedidos (ninja-api-rate-limit.ts) | OBSERVADO no código |
| Login (/auth) | só o limite padrão do serviço de login; sem anti-robô (Turnstile) | OBSERVADO |

## O que falta (planejado)
- Porteiro único com limite de pedidos para todas as portas públicas e rotas isca (honeypot).
- Turnstile no login: depende de o Max criar a conta grátis na Cloudflare e as chaves.
- Níveis 0–3 (Normal, Vigilância, Escudo, Concha), fila de webhooks na Concha, antitrava com segundo fator e códigos de recuperação.
- Auditor de Rastros dos sites publicados; Modo País (só aviso ESTIMADO, sem VPN no servidor).
- Camada 2 (Cloudflare na frente): AGUARDANDO CONEXÃO — exige domínio próprio.

## O que isto NÃO faz
Não impede ataque de rede pesado contra o endereço lovable.app; não torna nada invisível; tudo que o navegador recebe pode ser lido. Sem cloaking, sem revidar, sem descobrir identidade de quem tentou.
