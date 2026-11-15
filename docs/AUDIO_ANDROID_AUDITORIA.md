# Áudio Android/PWA — auditoria 15/11/2026

## Antes das correções
- `src/App.tsx` e `executeAttachedConfig` não existem; TS2339 informado não é reproduzível neste código. Nenhuma global artificial será criada.
- Manifesto standalone não é um pacote Android nativo. A ausência de Microfone na ficha Android do atalho/WebAPK não prova bloqueio: a captura é concedida pelo navegador ao endereço HTTPS. Não há projeto WebView/TWA nativo identificado.
- ChatTools reutiliza stream, mas o timer de 180 segundos não é cancelado durante conversa: pode encerrar a captura de uma conversa ativa. Pedidos concorrentes não são deduplicados.
- AudioContext do microfone curto não é retomado: pode ficar suspenso no Android, impedindo detecção de silêncio. Não há limpeza da gravação curta no desmontar/segundo plano.
- `speak()` termina sua Promise depois de enfileirar frases, não depois da reprodução. Mascote limpa a animação imediatamente e novas respostas podem concorrer após carregamento assíncrono das vozes.
- Primeiro retorno de conversa sem histórico é descartado por useSpeakReplies. Chat usa SpeechRecognition quando disponível, em vez de passar áudio pela transcrição existente; essa disponibilidade não comprova funcionamento no Android.
- Falhas de transcrição durante hands-free continuam em loop; erros de captura não são relatados por categoria. Permissão de fala não é permissão de microfone.
- Diagnóstico só grava quatro segundos; sem seleção/teste de voz, identificação standalone e relatório de conexão. Sem cleanup geral em exceção/desmontagem.
- SW existente não guarda JS/HTML, portanto não há evidência de chunks antigos servidos por ele. Porém responde com manifesto quando qualquer GET falha e elimina caches alheios; comportamento inseguro. Manter manifesto/ícones e substituir SW no mesmo caminho por limpeza limitada ao cache antigo; sem introduzir offline.
- Mascote é montado no AppShell: transições que desmontem o shell encerram a captura. Não prometer áudio em segundo plano nem continuidade fora do ciclo de vida da página.

## Limites de verificação
Motorola/Chrome Android, WebAPK instalado, saída audível e persistência após reinício não estão disponíveis neste ambiente. Emulação móvel/Chromium não substitui esses testes. Nenhum provedor, segredo, memória, banco ou autorização financeira será alterado.

## Causa confirmada na verificação
`src/server.ts` enviava `Permissions-Policy: camera=(), microphone=(), geolocation=()` em todas as respostas. Chromium autenticado, com autorização de captura e dispositivo sintético, recebeu NotAllowedError; leitura HTTP confirmou proibição explícita do microfone. Corrigir para `microphone=(self)` mantém câmera/localização e origens externas bloqueadas. Esta é evidência de uma causa do bloqueio no site, não prova do resultado físico no Motorola.

## Conferência transversal — regra e inventário
Regra: permissão real deve liberar a captura em todos os caminhos; encerrar/silenciar uma conversa não pode interferir em outra, e reprodução não pede microfone.

| Caminho lido nesta conferência | Resultado |
| --- | --- |
| src/server.ts + browser-permissions-policy.ts | Cabeçalho global corrigido, alcança todas as páginas e respostas SSR; câmera/localização inalteradas. |
| /conversa-ia + PromaxChat.tsx (painel PromaxMascot) | Ambos usam MicButton/useHoldMic, mesma transcrição autenticada. Corrigido botão de voz após mensagem falada e silenciamento em hands-free. |
| MascoteNinja.tsx + MascoteNinjaMount.tsx + AppShell | Captura compartilhada e chat existente. Corrigido retorno falado enquanto chamada está silenciada. Continuidade entre shells depende de montagem; não comprovada navegando em aparelho. |
| ChatTools.tsx: useHoldMic/useHandsFree/SpeechSynthesis | Corrigidos conflitos entre owners, cleanup inativo que cancelava voz alheia, pedido pendente e aborto de transcrição no encerramento; gravação curta pausa em segundo plano. DictateButton exportado não tem consumidores atuais; não é o caminho dos chats. |
| audio-permissions.ts + audio-transcription.ts | Uma captura ativa por vez; pedido deduplicado, pin contra timer, formato real, erro e sessão reais. Permissões não armazenadas como falsas autorizações. |
| /teste-microfone + mic-test.ts | Usa os mesmos serviços; corrigida pausa da gravação ao sair do foco. Reprodução só comprovada após confirmação humana. |
| /api/ninja-ai/transcribe | Auth e tamanho validados; Groq Whisper/Cloudflare existentes preservados. Fluxo sintético HTTP 200 já comprovado; não são funções do banco. |
| VideoEditor.tsx + video-audio.ts + video-engine.ts | Importam/decodificam mídia e gravam canvas + áudio da timeline, sem getUserMedia. Não compartilham a regra de captura do microfone; sem alteração dos arquivos existentes. |
| /api/creator/transcribe + creator-ai.server.ts | Legendas de arquivos e narração são caminhos separados, com permissão de escrita do projeto; usam IA Lovable existente, não Groq/Cloudflare do chat. Lidos, não executados nem alterados; custos/modelos preservados, nenhuma chamada realizada. |
| manifest.webmanifest + PwaRuntime + sw.js | Instalação é web; limpeza limitada do worker antigo. App Android nativo não identificado. Publicação/instalação física ainda não verificadas. |
| Tarefas agendadas e migrações (busca em cron + SQL) | Nenhum caminho de captura/transcrição do microfone encontrado; funções de negócio e registros encerrados não alterados. Histórico do chat preservado. |

20 testes passaram; controle hands-free iniciar/silenciar/retomar/encerrar foi novamente executado com sessão Max em Chromium. Essa conferência de código não comprova áudio físico/Android nem serviços de editor executados.