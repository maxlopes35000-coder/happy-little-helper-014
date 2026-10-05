# NINJA PROMAX Agent — C11

Extensão Chrome/Edge, Manifest V3, separada da plataforma web.

- Não baixa conteúdo de terceiros pela extensão.
- **Analisar estrutura** envia somente a URL para uma API autenticada da NINJA PROMAX.
- O relatório abre dentro da plataforma.
- OAuth usa a mesma conta Supabase/Google; a extensão não pede senha separada.
- Debugger de tracking consulta apenas sinais persistidos pela NINJA PROMAX.
- Permissões de host são restritas a Meta Ad Library, Google e o domínio atual Vercel da plataforma.
- Antes da distribuição final, substituir o host Vercel pelo domínio oficial da plataforma. Não usar <all_urls>.

## OAuth
Cadastrar no Supabase Auth o redirect retornado por `chrome.identity.getRedirectURL("supabase")`. Google OAuth deve estar habilitado.

## Instalação
Chrome/Edge → extensões → Developer mode → Load unpacked → selecione `extension/ninja-agent`.

## Estado
🟢 Manifest V3 e permissões restritas.
🟢 Painel flutuante e ações.
🟢 Mesmo login via OAuth/PKCE.
🟢 URL-only analysis request.
🟢 Tracking debugger sem métrica inventada.
🟡 E2E de instalação/OAuth depende da configuração do redirect e do navegador.
🟡 Domínio customizado final ainda deve substituir o host Vercel.
