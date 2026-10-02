# NINJA PROMAX — Estrutura Interna

## Regra desta etapa

Esta arquitetura é uma **estrutura de profundidade**, não uma lista de novas funcionalidades. Nenhum espaço novo deve ser aberto durante esta fase.

Fonte de verdade da navegação:
- `src/config/navigation-registry.ts`
- `src/config/modules.ts`

Fonte de verdade dos painéis:
- `src/config/structure-registry.ts`

## Camadas

| Camada | Objetivo |
|---|---|
| command | operação, KPIs, fluxos e decisões |
| visual | globo, mapa, ondas, gauges e composição |
| data | ingestão, métricas, funil e atribuição |
| governance | integrações, segurança, auditoria e status técnico |

## Espaços

### 01 — Visão Geral
Rota: `/dashboard`

Painéis:
- Central de Comando
- Plano do Dia
- Funil / Atribuição
- tendência operacional
- conversões
- saúde operacional
- integrações
- nós globais

Regra: resumo; não substituir as salas operacionais especializadas.

### 02 — Ninja AI
Rota: `/intelligence`

Painéis:
- KPIs da sala
- módulos Ninja
- grafo Rastreamento → Dados → Atribuição → Inteligência → IA → Ação
- atividade em linha dupla
- gauges
- log
- fila
- saúde do sistema

Regra: não declarar provedor LLM ou execução externa sem evidência.

### 03 — Radar de Mercado
Rota: `/radar`

Painéis:
- rede global
- globo WebGL
- mercados ativos
- composição
- atividade
- estados de fonte

Regra: oportunidade/atividade só pode ser apresentada quando observada.

### 04 — Biblioteca de Anúncios
Rota: `/ad-library`

Função estrutural: pesquisa, referências e organização de criativos.

### 05 — Campanhas
Rota: `/campaigns`

Painéis:
- operação de campanhas
- KPIs
- guardrails
- mapa de operação
- mídia unificada quando sincronizada
- criação/controle sujeito a autenticação e confirmação

### 06 — Criativos e Editor
Rota: `/creator`

Função estrutural: criação e organização de peças.

### 07 — Sites e SEO
Rota: `/seo-auto`

Função estrutural: SEO técnico, sites e indexação conforme implementação real.

### 08 — Vendas
Rota: `/sales`

Função estrutural: produtos, checkout, clientes, pedidos, assinaturas, afiliados e membros.

### 09 — Dados e Métricas
Rota: `/data`

Painéis:
- ingestão
- validação
- normalização
- atribuição
- decisão

### 10 — Distribuição e Automação
Rota: `/automation`

Painéis:
- hub de automação
- construtor
- execução
- histórico
- distribuição existente

### 11 — Integrações
Rota: `/integrations`

Camadas:
- catálogo
- OAuth
- contas
- scopes
- refresh
- sincronização
- auditoria

B3 permanece separada da camada visual.

### 12 — Segurança e Auditoria
Rota: `/core`

Camadas:
- organização
- projeto
- permissões
- RLS
- segredos
- confirmação
- auditoria

### 13 — Configurações
Rota: `/core`

Zona avançada:
- Status da Plataforma
- somente Owner/Admin
- telemetria nativa somente quando instrumentada

### 14 — Ajuda
Estado: **EM BREVE**

Não liberar até existir implementação real.

## Estados

- 🟢 LIVE: rota real + componente real + fonte/estado honesto.
- 🟡 PARTIAL: estrutura presente, mas depende de fonte/instrumentação/integração ainda ausente.
- 🔴 BLOCKED: não liberar como funcionalidade operacional.
- EM BREVE: permanece bloqueado quando não existe implementação real.

## Regras globais

1. Nenhum número decorativo deve representar dado operacional.
2. Sem fonte: mostrar `—`, aguardando fonte, sem registros ou equivalente.
3. Nenhuma conexão deve aparecer como conectada sem autenticação/observação real.
4. Ações externas/consequenciais exigem autenticação, permissão e confirmação conforme o fluxo.
5. Componentes devem empilhar no mobile e não criar scroll horizontal.
6. Identidade: vermelho sanguíneo `#FF0033` + preto carbono `#050508`.
7. Referências visuais externas servem apenas para composição/densidade.
8. Não copiar marca, texto, logo ou identidade de terceiros.
9. B3 não deve duplicar camadas já fechadas; continuar do checkpoint documentado.
