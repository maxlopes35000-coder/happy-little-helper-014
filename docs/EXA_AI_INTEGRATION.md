# Integração Elite Exa AI — NINJA PROMAX

## Visão geral
A **Exa AI** foi integrada como provedor oficial complementar (`exa_ai`) dentro da arquitetura multifonte de inteligência do NINJA PROMAX, seguindo a documentação oficial da Exa API v2 (`https://api.exa.ai/search` e `https://api.exa.ai/contents`, autenticação via header `x-api-key`).

## Segurança e credenciais
- Variável de ambiente exclusiva no servidor: `EXA_API_KEY`.
- Nunca exposta no frontend, GitHub, logs ou respostas públicas.
- Sem `EXA_API_KEY`, o sistema exibe explicitamente `AGUARDANDO CONFIGURAÇÃO DA FONTE` (indicador **VERMELHO**), sem simular conexão nem inventar saldo/créditos.
- O indicador só fica **VERDE** quando a chave existe, a autenticação funciona e ao menos uma pesquisa real validada é concluída.
- URLs privadas/locais são bloqueadas (proteção SSRF); textos externos passam por sanitização HTML e detecção de prompt injection.

## Arquitetura e módulos conectados
- **Regras puras e ranking TOP 5**: `src/services/intelligence/exa-provider.ts`
- **Registro universal de provedores**: `src/services/intelligence/provider-architecture.ts` (`exa_ai`)
- **Adaptador de servidor (cache 15 min + deduplicação + teto 30/hora + timeout 15s)**: `src/lib/exa.server.ts`
- **Funções autenticadas**: `src/lib/exa.functions.ts`
- **Painel de controle da Exa**: `src/components/integrations/ExaControlPanel.tsx` em `/integrations`
- **Pesquisa multifonte + TOP 5 + Criativos**: `src/components/intelligence/ExaResearchPanel.tsx` em `/ninja-produtora` e `/radar?aba=oportunidades`
- **Ninja AI**: enriquecimento sob demanda em `src/lib/ninja-ai-chat.server.ts` quando `EXA_API_KEY` está ativa, mantendo 100% de fallback para o bridge gratuito existente (sem consumir créditos de IA da Lovable).

## O que depende da chave `EXA_API_KEY`
- Autenticação real contra `api.exa.ai`.
- Pesquisas web ao vivo na Produtora, Radar, Criativos e Ninja AI.
- Extração de conteúdo de páginas públicas via `/contents`.
- Promoção do indicador visual de `VERMELHO` para `VERDE`.