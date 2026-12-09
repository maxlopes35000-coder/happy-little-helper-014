# Extensão NINJA Disparadora (assistente)

Extensão de navegador que **assiste** a Sessão Disparadora Ninja: lê a fila que você
já criou no app, abre o compositor oficial do canal e copia a descrição. **Quem
escolhe a mídia e confirma o “publicar” é você.**

O que ela **não** faz, de propósito:

- não faz login por você;
- não clica em “publicar”, “entrar no grupo” ou “curtir”;
- não raspa páginas nem contorna bloqueio;
- não publica com o navegador fechado.

Automação de clique/login viola os termos de TikTok, Meta e Kwai e pode derrubar
suas contas. Publicação com o computador desligado só é possível pelas APIs
oficiais (Instagram e Página do Facebook; TikTok só depois de auditoria; Kwai e
grupos do Facebook não têm API aberta).

## Instalar (Chrome, Edge, Brave ou Opera)

1. Baixe/baixe o repositório e localize a pasta `app/public/extensao-disparadora`.
   Se estiver usando o site publicado, abra
   `https://happy-little-helper-014.vercel.app/extensao-disparadora/manifest.json`
   para confirmar o endereço, e baixe os arquivos da pasta
   `https://happy-little-helper-014.vercel.app/extensao-disparadora/`
   (`manifest.json`, `background.js`, `painel.html`, `painel.js`).
2. Abra `chrome://extensions` (ou `edge://extensions`).
3. Ligue o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e escolha a pasta que contém o
   `manifest.json`.
5. Fixe o ícone “NINJA Disparadora” na barra.

## Conectar

1. Entre no app NINJA PROMAX e abra **Campanhas → Central de disparo → aba
   Sessão Disparadora Ninja** (é essa aba que expõe o endereço público do backend
   para a extensão — nunca a service key).
2. Clique no ícone da extensão para abrir o painel lateral.
3. Clique em **Conectar ao app**.

A extensão usa o seu login já existente (token da sessão) e o RLS do dono: ela só
enxerga as suas sessões, itens e histórico.

Se o login expirar, recarregue o app, entre de novo e clique em **Conectar**.

## Usar

- **Copiar + abrir compositor**: copia a descrição do próximo item e abre a tela
  oficial do canal (TikTok, Instagram, Página/Grupo do Facebook, YouTube Studio).
- **Publicado / Pular / Falhou**: registra o resultado na fila e no histórico.
- **Intervalo**: depois de registrar, a próxima abertura fica bloqueada entre o
  mínimo e o máximo configurados na sessão. **Liberar agora** pede confirmação.
- **Pausar / Retomar / Parar**: muda o estado da sessão no app também.
- **Reabrir a volta**: quando a sessão repete a fila, devolve os itens concluídos
  para “na fila” sem apagar o histórico.
- **Kwai**: não tem envio web nem API aberta. Publique pelo app do Kwai e marque
  o resultado no painel.
- **Grupos do Facebook**: use o item com o link do grupo em que você **já
  participa**. A extensão não pede entrada em grupo nenhum.

## Limites honestos

- A extensão só funciona com o navegador aberto e o painel conectado.
- O TikTok em modo não auditado publica conteúdo em modo privado e tem limite de
  contas/postagens; publicação pública exige auditoria da API oficial.
- A API de publicação em grupos do Facebook foi removida em 22/04/2024.
- O Kwai não oferece API aberta de publicação orgânica.
- A extensão para de funcionar se as telas oficiais mudarem — é assistente, não
  robô.
