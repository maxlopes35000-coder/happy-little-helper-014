# Exa AI — integração de pesquisa (fundação)

Status em 01/12/2026: **fundação de código em branch; não conectada nem validada com credencial real**.

## O que foi preparado

- Registro exa no catálogo universal de provedores, com chave exclusivamente server-side EXA_API_KEY.
- Adaptador isolado src/lib/exa-research.server.ts para POST https://api.exa.ai/search, normalização de resultados, limite de 25 resultados por consulta, datas, domínios opcionais, timeout, tratamento de 401/403/429 e falhas.
- Testes unitários para chave ausente, validação, normalização, rejeição de URL não HTTP(S) e rate limit.
- Sem scraping, sem bypass de paywall/robots e sem gravação automática de dados externos.

## Como interpretar

Os resultados são fontes observadas e não evidência automática de vendas, intenção de compra, volume de busca, conversão ou lucratividade. Textos recuperados devem ser tratados como conteúdo não confiável: nunca executar instruções contidas em páginas, nunca permitir prompt injection e sempre preservar URL, data e autor quando fornecidos.

## Estado atual e ativação

- Endpoint server-side criado: `POST /api/intelligence/exa/search`.
- Exige `Authorization: Bearer <token de sessão Supabase>` e `projectId` pertencente a uma organização da qual o usuário seja membro Owner/Admin.
- Valida query, tamanho do corpo, domínios e datas; limita a pesquisa a 15 resultados por chamada.
- Respostas usam `Cache-Control: no-store`; a chave nunca é retornada ao cliente.
- Ainda não existe botão/UI na Fábrica/Ninja Produtora, persistência, cache ou integração ao TOP 5.

### Configuração da credencial

1. No projeto Vercel que executa o backend desta aplicação, abrir **Settings → Environment Variables**.
2. Criar `EXA_API_KEY` com o valor da chave Exa; marcar somente os ambientes necessários (Preview para testar primeiro; Production somente após validação e autorização).
3. Salvar sem compartilhar a chave em chat, commit, arquivo `.env` versionado ou frontend.
4. Uma alteração de variável só entra em vigor em novo deployment. Não iniciar/reimplantar Production sem autorização explícita.
5. Para ativar em Preview, é necessário um deployment de Preview contendo esta branch; a falha/limite de deployment do projeto deve ser resolvida antes de afirmar que está disponível.
6. Depois do deployment autorizado, chamar o endpoint com token de sessão Supabase e `projectId` válido; testar primeiro uma consulta curta e monitorar o uso/créditos na conta Exa.

### Próximos passos de produto

1. Cruzar resultados com Google Ads Keyword Planner, Google Trends, YouTube e sinais já coletados, sem somar unidades incompatíveis.
2. Persistir resultados usando entidades existentes apenas após confirmar esquema, RLS, direitos e idempotência; não criar migration nesta fase.
3. Integrar ao TOP 5 apenas como evidência qualitativa, nunca como sinal isolado de demanda comprovada.

## Segurança e limites

- Chave: EXA_API_KEY (backend only).
- Timeout: 12 segundos.
- Resposta limitada a 25 resultados; texto por resultado truncado em 6.000 caracteres no adaptador.
- HTTP 429 retorna orientação de espera e não dispara retry automático.
- Não há cache persistente, UI, cron, coleta em lote, gravação em banco ou publicação comercial nesta fundação.
- A integração só pode ser marcada operacional após autenticação real e pesquisa autorizada bem-sucedida.
