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