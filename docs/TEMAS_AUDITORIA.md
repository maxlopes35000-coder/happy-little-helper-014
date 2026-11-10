# D2 · F0 — Auditoria de cores e componentes do interior (somente leitura)
Data: 10/11/2026 (UTC). Nenhum código foi alterado nesta fase.

## Como as cores funcionam hoje
- O interior (área logada) fica dentro de `.ninja-app-shell`. O arquivo `src/styles/ninja-internal-palette.css` já redefine as variáveis do Tailwind ali dentro (`--color-slate-100..700`, `--background`, `--card`, `--primary`, `--ring`, `--border`) e neutraliza bordas vermelhas fracas.
- Consequência: a maior parte das classes "soltas" (`text-slate-500`, `border-red-400/20`) já passa por variáveis. Um segundo tema pode ser feito redefinindo essas variáveis sob `[data-tema="..."]`, sem editar tela por tela — e o tema atual fica idêntico por construção.
- Outros arquivos de estilo do interior: ninja-cyber-protocol.css, ninja-global.css, ninja-immersive.css, ninja-power.css, promax.css, styles.css.

## Cor fixa dentro das telas (.tsx)
- 218 arquivos .tsx; 30 com hex fixo, 15 com rgba fixo, 114 com classes de cor soltas (slate/white/black/red-NNN).
- Arquivos com mais ocorrências (hex + rgba + classes):
- src/routes/integrations.tsx:88
- src/routes/cerebro-projeto.tsx:75
- src/routes/viabilidade.tsx:68
- src/routes/crm.tsx:67
- src/routes/campaigns.tsx:63
- src/components/creator/VideoEditor.tsx:60
- src/routes/funnels.tsx:57
- src/routes/criar-campanha.tsx:54
- src/components/dashboard/ExecutiveOverview.tsx:54
- src/components/creator/ImageEditor.tsx:54
- src/routes/oportunidades-renda.tsx:49
- src/routes/ninja-organica.tsx:47
- src/routes/commerce.tsx:47
- src/routes/automation.tsx:47
- src/components/creator/MediaVault.tsx:45
- src/routes/experiments.tsx:44
- src/routes/afiliados.tsx:44
- src/routes/_authenticated/dashboard.tsx:44
- src/routes/fila-publicacao.tsx:41
- src/routes/finance.tsx:40
- src/routes/meus-sites.tsx:38
- src/routes/meus-funis.tsx:38
- src/routes/infraestrutura.tsx:38
- src/routes/crm-mensagens.tsx:38
- src/components/promax/MascoteNinja.tsx:35
- Hex/rgba fixos (não passam por variável) são os que um tema não alcança: gradientes e sombras em `className` (ex.: `shadow-[0_0_14px_rgba(255,0,51,.3)]`), SVG com `fill`/`stroke` literais e `bg-[#050508]`. Esses precisam virar token.

## Tokens semânticos propostos (mapeados para os valores atuais do tema "prata")
| Token | Valor atual |
|---|---|
| --fundo | #050508 (`--nx-bg`) |
| --superficie | #0D0E12 (`--nx-surface`) |
| --superficie-2 | #13141A (`--nx-surface-2`) |
| --borda | rgba(255,255,255,.08) (`--nx-line`) |
| --texto | #F4F5F7 (`--nx-white`) |
| --texto-suave | #A3A6B1 (`--nx-muted`) |
| --led | #FF4D4D (`--nx-red`) |
| --positivo | a definir com o Max (hoje não há verde no interior) |
| --atencao | #FF6600 (`--nx-amber`) |
| --perigo | #FF4D4D |
| --perigo-texto | #FF9A5C / #FF4D4D (texto pequeno) |
| --info | prata #C9CED6 |
Implementação proposta: aliases `--fundo: var(--nx-bg)` etc. — zero mudança visual.

## Componentes
- Painel: classe `ninja-cyber-panel` (cantos cortados existentes) — base para `PainelComando`.
- Métricas: cartões repetidos em dashboard.tsx e ExecutiveOverview.tsx — base para `Metrica`.
- Estados vazios: `EmptyViz` local em dashboard.tsx; não há esqueleto com brilho padronizado.

## Conflito a decidir com o Max
O tema "Comando" do briefing usa turquesa/dourado/azul e fonte Orbitron. A regra salva do Max diz: nunca trocar as cores originais. Decisão do Max (10/11): sem tema turquesa; usar só a paleta da plataforma.
