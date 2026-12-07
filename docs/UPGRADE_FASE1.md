# Fase 1 — performance, fontes reais e privacidade

## O que mudou

### Entrada e celular
- A entrada (`/`) já era CSS; agora o celular e `pointer: coarse` entram no modo reduzido e não disparam as animações de scroll do GSAP.
- O canvas de `/sobre` passou a limitar DPR, reduzir anéis/partículas/feixes no celular, rodar a ~30 fps e pausar quando a aba fica oculta.

### Visão Geral
- O bloco "Saúde dos provedores" deixou de usar uma lista estática e passou a ler `/api/integrations/readiness` com o token da sessão.
- Mostra cobertura real, contas conectadas/configuradas, motivo de pendência, última sincronização e atalho para conectar.
- Atualiza a cada 60 s e ao voltar o foco para a aba; nunca inventa conexão.

### História do Núcleo
- O palco 3D (`Palco3D`/`shadow-core-scene`) foi substituído por `CenaNucleo`: holograma em CSS/SVG, sem WebGL e sem loop de animação em JavaScript.
- No celular a história deixa de ter 400vh de rolagem e vira um bloco compacto, com a cena estática.
- O rótulo "História 3D" virou "História do Núcleo".

### VPN Ninja
- Leitura de IP por duas fontes (`ipwho.is` e `ipapi.co`), com fallback.
- Teste de vazamento WebRTC via STUN.
- Score de exposição com notas do que ainda pode identificar a operação.
- Checklist operacional e limites explícitos: a plataforma não é VPN e não promete anonimato.

## O que esta fase não faz
- Não remove marca d'água por bypass; o domínio de produção em uso (Vercel) não injeta o selo do Lovable.
- Não cria uma VPN própria nem promete que ninguém vai rastrear ou hackear.
- Não burla bloqueio, rate limit ou termos de terceiros.
- Não clona página de venda de terceiros; a evolução prevista é analisar estrutura e gerar página original.
- Não publica automaticamente em grupos de WhatsApp/Facebook; segue o fluxo assistido já existente.

## Próximas fases
1. Conexões OAuth: o fluxo já existe em `/api/integrations/oauth/*`; falta configurar os apps (Meta/Google/TikTok) e as variáveis no host.
2. Métricas de campanha e fila orgânica com mais fontes e comparativos.
3. Radar com fontes oficiais, cache e atribuição de origem.
4. Ofertas/sazonalidade/entregável/criativos/páginas com pipeline de geração e limites de custo.
5. Editor e Developer Ecosystem: ativar o que já existe e medir uso real.
