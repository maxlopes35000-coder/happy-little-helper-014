# Matriz de Conclusão — Operação Evolução Total (Blocos 1 a 8)

Data: 03/12/2026 (UTC)

| Bloco | Escopo entregue no código | Evidência técnica | Dependência externa do dono |
| --- | --- | --- | --- |
| Bloco 1 — Ninja Produtora | Catálogo híbrido 520+ oportunidades, filtros, presets, 16 ganchos, TOP 5 explicável, qualidade e 12 estruturas de 6 etapas | Testes `producer-catalog`, `producer-hooks` | Nenhuma para uso interno; EPUB/DOCX planejados |
| Bloco 2 — Multifonte + Exa AI | Adaptador oficial Exa v2 (`/search`, `/contents`), cache 15 min, teto 30/h, sanitização, painel em `/integrations`, Produtora, Radar e Ninja AI | Testes Exa + painel validado | Cadastrar `EXA_API_KEY` nos segredos do servidor |
| Bloco 3 — Globo e Radar | Comparação de até 3 países com Radar de Mercado pré-calculado, `?paises=`, "Lidera" sem empate, "Ver no globo" e oportunidades no painel do país | 131 testes do Radar + Chromium 1280/390 | Fontes externas adicionais quando conectadas |
| Bloco 4 — Distribuição gratuita | Modos assistido/manual por canal, limites de caracteres, rascunhos multicanal com UTM, calendário mensal e painel de rastreio OBSERVADO | 17 testes + Chromium 1280/390 | OAuth aprovado por rede para publicação automática |
| Bloco 5 — Google Ads e Meta Ads | OAuth oficial já estruturado + `ads-cross-intelligence.ts` + `CrossChannelAdsPanel` em `/campaigns` (prontidão real, comparação OBSERVADA, ROAS/CPC/CPA) | `ads-cross-intelligence.test.ts` + `ads-metrics-unification.test.ts` + Chromium | Autorizar contas oficiais Google Ads e Meta Ads em `/conexoes` |
| Bloco 6 — Visual e 3D sob demanda | `visual-performance-policy.ts`, `scene3dOnDemand` em `shell-preferences.ts`, `ImmersiveEnvironment` com pausa por aba oculta/canvas operacional/`prefers-reduced-motion` e botão Ativar/Pausar cena 3D em Aparência | `visual-performance-policy.test.ts` + Chromium 1280/390 | Teste de fluidez em aparelho físico Android/desktop |
| Bloco 7 — 6 Novas Capacidades | `advanced-capabilities.ts` + `AdvancedCapabilitiesLab` em `/capacidades`: Offer Lab, Creative Intelligence, Profit Simulator, Campaign Guard, Source Health e Learning Loop | `advanced-capabilities.test.ts` + Chromium 1280/390 | Dados reais de vendas/anúncios para enriquecer Source Health e Learning Loop |
| Bloco 8 — Auditoria e Matriz Final | Testes dirigidos (42/42) + validação visual autenticada desktop/mobile (0 erros JS, 0 px overflow) + matriz e atualização de `roadmap.md`, `PROGRESS.md` e `DECISOES.md` | Build OK + capturas conferidas | Migração/cutover continua bloqueada até backup validado e autorização final |