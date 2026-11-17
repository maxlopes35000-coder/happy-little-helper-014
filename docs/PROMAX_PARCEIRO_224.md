# PROMAX parceiro — prompt-224 — 2026-11-17

## Auditoria anterior às mudanças
- `src/main.tsx` não existe; `applyAttachedRequirements` não aparece em src. Nenhum global Window artificial criado; seis testes preventivos passaram.
- O prompt de `chatInstructions()` obrigava nome Max em toda resposta, tela/próximo passo e análise publicitária para qualquer imagem. Isso foi removido, sem remover proteção de fatos internos.
- Chat e mascote já chamavam `/api/ninja-ai/chat`, mas o mascote mostrava somente mensagens locais. Chat usava histórico infinito em cache e só enviava 16 mensagens ao modelo. Agora ambos relêem o mesmo histórico do usuário/projeto e usam 40 mensagens recentes, sem segunda IA.
- Qualquer erro de leitura de pedidos/campanhas/produtos bloqueava a conversa. Agora somente erro do próprio histórico impede a resposta; dados operacionais ilegíveis ficam não verificados, nunca zeros.
- A seleção vocal podia cair em voz feminina/desconhecida/primeira do dispositivo. Agora automática aceita somente masculino identificável pelo nome, preferindo pt-BR; voz manual ausente não recebe substituição silenciosa.
- Síntese neural existente no Creator usa Lovable AI paga e salva um arquivo. Não foi chamada nem incorporada ao PROMAX. Catálogo de conexões disponíveis não mostrou serviço TTS gratuito já conectado. Não foi contratado serviço, pedido segredo, trocado provedor ou publicada atualização.

## Implementada e testada
- Personalidade estratégica natural; conhecimento geral, conversa informal, contexto de projeto e ações separados. Sem obrigação de tela/próximo passo e sem pedir vendas/campanhas para conversar.
- Mesmo histórico usuário/projeto entre chat e mascote. Chromium autenticado: pergunta sobre céu azul/cumprimento HTTP 200; lida no mascote. Ideia `Horizonte Curioso` enviada pelo mascote HTTP 200; reapareceu no chat já aberto e foi lembrada após nova navegação pelo nome exato.
- Negócio externo (aulas de violão), texto TXT e imagem enviada pelo +: HTTP 200. Arquivo resumido corretamente; imagem de teste reconhecida como quadrado vermelho e círculo azul, sem impor análise publicitária. Groq e Cloudflare responderam pela ponte privada existente.
- Link fornecido não foi lido nem coletado; resposta admitiu indisponibilidade e pediu texto/arquivo/print. Isso testa transparência, não acesso ao conteúdo.
- Central reutilizável em Aparência e Central de áudio: voz, idioma, velocidade, tonalidade, volume, pausas, respostas faladas e habilitação de conversa contínua. Persistência após reload: 0,85 / 0,80 / 0,65. Chromium sem vozes apresentou indisponibilidade, não alegou playback. 390 px sem overflow/erros JS.
- 43 testes selecionados passaram: conversa/fatos, seleção vocal, limites/preferências, término real/cancelamento de fala e voz manual ausente, regras de captura/ruído/comandos, roteamento privado e comandos Attached. Build automático OK após mudanças.

## Parcial
- Memória é continuidade de 40 mensagens recentes, salvas por usuário/projeto. Não é recuperação semântica de todo o histórico. Correções enviadas ao chat são mensagens, não um cadastro estruturado de memória.
- Os atalhos especiais do GitHub preservam consultas existentes do Cérebro do Projeto; suas respostas especializadas não são gravadas como conversa pelo endpoint principal. Demais perguntas digitadas e transcritas usam o mesmo cérebro.
- Classificação masculina/feminina é identificação conservadora do nome, não metadado oficial do navegador. Voz desconhecida pode ser escolhida manualmente sem alegação de gênero. Naturalidade/grave dependem do aparelho; pitch não altera gênero.
- Algumas respostas ainda sugerem quantidades de atividades como proposta de planejamento (ex.: minutos/grupo); não são métricas observadas nem prova comercial. Revisão humana permanece necessária.
- As mensagens de teste ficaram na conversa de Max. Não apagado o histórico do dono nem criado produto/campanha/oferta. Ajustes de teste persistem apenas no navegador isolado de teste.

## Pendente e limites
- Leitura automática de páginas: não implementada, pois a regra permanente proíbe scraping; para análise, enviar conteúdo, arquivo ou print, ou integrar uma API oficial autorizada.
- PDF/DOCX no botão +: ainda não são formatos analisáveis; TXT/MD/CSV/JSON/HTML/XML e imagens existentes preservados. Não alegar suporte universal a documentos.
- Cadastro consultável/corrigível de memória durável e busca por decisões antigas: não implementados nesta entrega.
- TTS neural gratuito: falta provedor com acesso, custo e voz pt-BR masculina comprovados; não usar síntese paga do Creator nem adicionar cobrança obrigatória.
- Voz física masculina, qualidade audível, interrupção/eco em Android instalado e conversa real por áudio nesta rodada: não verificados. Ciclo de captura/transcrição anterior preservado e testes de regressão passaram; isso não substitui aparelho físico.
- Isolamento entre projetos e ação de publicação preservados pelo servidor/RLS existentes, não testados em segunda conta nesta rodada. Nenhum lançamento declarado pronto.

## Decisões técnicas
- Regras vocais puras em `src/services/promax-voice.ts`, preferência local em `src/lib/promax-voice-preferences.ts` com snapshot SSR estável; `speak()` continua dono da reprodução/cancelamento.
- `buildChatContext` retorna contexto não verificado quando uma leitura operacional falha. Histórico inacessível continua fail-closed; contexto privado só vai à ponte gratuita existente.
- Evento de interface `ninja:chat-updated` pede releitura autenticada, não transporta mensagens/segredos. Chave do mascote por projeto evita exibir histórico do projeto anterior. Chat mantém uma janela de conversa com dimensão estável e rolagem interna.
- AGENTS.md/CLAUDE.md permanecem idênticos e intocados: acima do orçamento de tamanho com regras do usuário, sem espaço para acrescentar regra técnica com segurança.