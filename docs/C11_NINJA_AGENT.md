# C11 — NINJA AGENT (Extensão de navegador)

## Módulos
- 047 — Ninja Agent
- 113 — extensão/integração de apoio operacional

## Implementado
- Chrome/Edge Manifest V3 em `extension/ninja-agent`.
- OAuth/PKCE com o mesmo projeto Supabase da NINJA PROMAX; sem senha separada.
- Painel flutuante em Meta Ad Library, Google e domínio atual da plataforma.
- Terceiros usam `activeTab` + `scripting` somente após ação explícita do usuário; não existe `<all_urls>`.
- “Analisar estrutura” envia somente a URL para `/api/extension/analyze`; a extensão não baixa conteúdo de terceiro.
- Relatório abre em `/extension-report`.
- Atalho Demand Finder/Market Radar leva a URL observada.
- Debugger consulta `tracking_events` pela API autenticada e diferencia ausência de evidência de erro.
- Endpoint valida sessão Supabase antes de consultar dados.

## Segurança
- Publishable key pode existir no cliente; nenhum service role/secret é distribuído na extensão.
- Token de sessão fica em `chrome.storage.local`.
- OAuth usa PKCE + state.
- Host permissions restritas a Meta, Google e domínio atual Vercel.
- Terceiros não recebem host permission permanente: ativação usa `activeTab`.

## Gates restantes
- 🟡 E2E Chrome/Edge precisa ser executado em navegador com a extensão carregada.
- 🟡 Redirect OAuth `chrome.identity.getRedirectURL("supabase")` precisa ser cadastrado no Supabase Auth antes do primeiro login real.
- 🟡 Domínio final customizado deve substituir o host Vercel no manifesto antes da distribuição.
- 🟡 O backend ainda não baixa/analisará automaticamente o conteúdo de terceiros; o relatório marca honestamente quando só a URL foi recebida.

## Regra
Não declarar conexão, evento, pixel, UTM ou análise como real sem evidência persistida/observável.
