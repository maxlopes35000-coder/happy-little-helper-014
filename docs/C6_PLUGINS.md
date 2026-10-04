# C6 — Central de Plugins / Integrações

A Central de Plugins é a camada de cubinhos independentes da NINJA PROMAX. Cada plugin tem identidade, estado, conexão, permissões e auditoria separados.

## MVP
GitHub / Code; provedor de nuvem; OpenAI / ChatGPT API; Anthropic / Claude API; Meta Ads; Google Ads; Google Analytics; Search Console; Stripe; Mercado Pago.

## Segurança
- Padrão mínimo necessário: leitura/sincronização quando apropriado; escrita não é habilitada por padrão.
- Permissões internas são persistidas por projeto e plugin e podem ser alteradas somente por Owner/Admin/Manager.
- Escopos OAuth exibidos são somente os efetivamente concedidos pelo provider.
- Tokens da central continuam cifrados no servidor e não são enviados ao navegador.
- Providers sem fluxo configurado permanecem NÃO CONECTADO; não há credencial fictícia.

## Sandbox e SDK
Contrato interno: manifest, connect, health, read, write, sync, disconnect e audit. Cada execução recebe projectId, pluginId, permissões resolvidas e contexto de auditoria. Um plugin não recebe credenciais ou permissões de outro.

## Estado real do bloco
- Implementado: catálogo, cubinhos, central visual, estados honestos, permissões persistidas, RLS, contrato SDK e reaproveitamento do OAuth existente.
- Parcial: GitHub / Code depende de credenciais de GitHub App/OAuth no servidor.
- Parcial: OpenAI/ChatGPT API, Anthropic/Claude API e provedor de nuvem estão catalogados, mas seus fluxos próprios de credencial ainda não foram implementados.
- Meta/Google/Analytics/Search Console reaproveitam a central de conexões existente.
- Stripe/Mercado Pago permanecem com configuração server-side; a central não inventa conexão.
