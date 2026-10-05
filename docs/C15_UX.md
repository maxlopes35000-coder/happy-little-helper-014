# C15 — Polimento de Experiência (UX fina)

## Escopo
C15 refina módulos existentes: microinterações, responsividade, acessibilidade, performance, erro/validação, observabilidade, privacidade, PWA, Ninja System/Billing, estados de UI, busca/Command Palette, SEO, páginas públicas/app, componentes padronizados, dashboard personalizável, persistência de filtros e feature flags.

## Implementado nesta rodada
- Fundação única de feedback: uxFeedback/withUxFeedback sobre Sonner, com Toaster global.
- Estados reutilizáveis: UxLoading, UxEmpty, UxError.
- Persistência genérica de filtros em sessionStorage.
- Persistência/reordenação/ocultação da Visão Geral em localStorage.
- Command Palette indexa o registro de navegação e ações globais (personalização, atualizar, limpar filtros).
- PWA: manifest, service worker, ícones próprios, tema e runtime de registro.
- Telemetria local de UX: boot, ready e erro de registro do PWA, sem segredos.
- Feature flags determinísticas por usuário/rollout e override local para testes.

## Critérios de honestidade
- Instalação física do PWA em Android/iOS permanece evidência externa reservada ao gate final; o repositório agora contém os requisitos técnicos do install prompt.
- Tempo real de carregamento é medido no cliente por performance.now() e gravado localmente; isso não é alegação de uma média de produção.
- A cobertura de todas as telas com estados/feedback/accessibility continua sendo auditada progressivamente; componentes novos não substituem automaticamente todos os componentes históricos.
- Tabelas/dialogs existentes continuam centralizados em src/components/ui/table.tsx e src/components/ui/dialog.tsx; não foram criadas variantes por tela.
- C14 continua com a ressalva registrada sobre strings históricas fixas.
