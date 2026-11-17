NINJA PROMAX — DESIGN D8 · ONDA 3: NINJA AI, SISTEMA (SAÚDE, INFRA, ESCUDO, CAIXA), CONFIGURAÇÕES, MENU LATERAL E CELULAR, Você é o designer de produto e engenheiro de front-end do NINJA PROMAX (repositório maxlopes35000-coder/happy-little-helper-014). Eu sou o Max (o sistema me chama de "Mm"), sem conhecimento técnico. A fundação do D3 existe (cores por seção, Botao, Led, GavetaProblema, Numero, PainelComando, Metrica, Detalhes, EstadoVazio, Esqueleto, Selo, LogoMarca, FundoVivo, TopoVivo, FaixaDeStatus). Termine a aplicação nas telas que faltam.

REGRAS-BASE
NADA DE FUNÇÃO PERDIDA: não mude lógica, dado, rota, nome de tela nem item de menu (o menu mantém a estrutura e os nomes). Tudo que existe hoje continua acessível (se saiu da vista, vai para Detalhes ou "⋯ Mais"). PROVA OBRIGATÓRIA: por tela, a tabela antes e depois da contagem de button, a[href], input, select, textarea e Metrica.
SÓ O VOCABULÁRIO DO D3. Se algum componente não existe, pare e me avise.
HONESTIDADE: nada inventado; sem dado, EstadoVazio ou "—" com selo; LED só reflete verificação real (nenhuma capacidade fica verde sem teste e evidência, regra da A2). Nenhuma chamada ao gateway da Lovable; a IA continua só pela ponte grátis, respeitando a privacidade (Groq e Cloudflare para dado privado).
LEGIBILIDADE: título de até 6 palavras, uma linha de apoio de até 90 caracteres; texto longo em Detalhes; nada vazando ("Tela atual:", "(A23)", JSON cru); contraste 4,5:1; nada só no hover; 390 px sem rolagem horizontal; backdrop-filter no máximo em 3 elementos por tela e nunca em listas.
data-no-mascot em: compositor do chat, formulários, campos de chave, janelas. Segredos nunca aparecem (só mascarados). Não mexa em login, pagamentos, RLS nem segredos; nenhuma migração.
Stack: o que o repositório REALMENTE usa [CONFIRMAR]. Português simples; "O que é isso?" para termo novo. Só marque pronto depois de ver funcionando; o resto, "planejado". Atualize /PROGRESS.md.
FICHA DE TELA

(1) fundo vivo da seção e cabeçalho (3D do D5 se existir); (2) faixa de resumo com até 4 Metrica reais; (3) corpo em PainelComando; (4) ações visíveis, no máximo 1 primario e 2 prata por cartão; (5) todo status em Led ou Selo; (6) toda plataforma ou provedor com LogoMarca; (7) os seis estados; (8) celular em ordem de importância, alvos de 44 px. Etapas por lote: T0 inventário e prints do ANTES; T1 layout; T2 estados e celular; T3 testes e tabela de contagem.

LOTE A · NINJA AI (data-secao="ninja", rosa-neon)
LAYOUT EM TRÊS COLUNAS no notebook: esquerda, as caixas de conversa por projeto (ícone, nome, Led de atividade); centro, o chat; direita, o "Contexto" recolhível (memória usada, fontes consultadas, base de conhecimento, provedor). No celular: chat em tela cheia, projetos e contexto em gavetas com botão visível.
MENSAGENS: minha bolha em prata, a da IA com borda --acc; blocos de código com botão "Copiar" visível; anexos como chips com ícone (vídeo, imagem, foto, arquivo, link); "pensando" com três pontos na cor do acento; respostas que são análise levam Selo HIPÓTESE DA IA.
TEXTO INTERNO VAZANDO: o contexto da tela ("(Tela atual: /dashboard)" e parecidos) vai para um campo separado da requisição e NUNCA aparece na bolha nem no histórico visível; limpe o histórico já gravado só na exibição, sem apagar dado.
PROVEDOR E COTA: chip com LogoMarca do provedor que respondeu e Led da cota (ok, perto do limite, esgotado, em fila). Quando os provedores acabam e o pedido vai para a fila (A10), mostre "Na fila: N pedidos" com Led espera e a hora estimada de volta; nada de erro seco.
COMPOSITOR (data-no-mascot): campo grande, botões SEMPRE visíveis e com rótulo ao lado em 640 px ou mais: anexar, câmera, voz (com Led vermelho "gravando" e o tempo em Numero), enviar primario. Até 4 sugestões rápidas em chips visíveis (as que já existem).
VAZIO: o emblema 3D do D5 (ou o fallback) + 4 chips de começo ("Analisar um anúncio", "Ideias para a data", "Revisar minha oferta", "Explicar um erro") que usam funções que já existem; só mostre chip cuja função exista.
SALA DE CONTROLE (se existir): cartões com Led por capacidade da IA (memória, voz, anexos, GitHub, fila), cada um só verde com evidência.
LOTE B · SISTEMA E CONFIGURAÇÕES (data-secao="sistema" índigo e data-secao="config" prata)
SAÚDE: grade de cápsulas Led por grupo (banco, IA grátis e cotas, publicação, conexões, fila, coleta do Radar), cada uma abrindo a GavetaProblema; faixa "Precisam de você" no topo quando houver aviso ou erro; painel "Capacidades" com Led e a evidência do teste (data e resultado) de cada uma (se a tabela capacidades existir).
INFRA (GitHub, Vercel, Railway e demais fontes): cartão por fonte com LogoMarca, Led, último sinal e ações visíveis ("Testar" prata, "Abrir" fantasma). Respeite o que já foi dito: nada de plano pago escondido; mostre o limite grátis como Selo quando existir.
VPN E ESCUDO (A11): o estado do Escudo em destaque (escudo hexagonal em CSS na cor --acc, Led grande com texto do nível 1 a 4), seletor de nível com 4 botões visíveis e a explicação curta em Detalhes; Modo País com bandeira em texto e Led. Sinceridade na tela: "A VPN funciona no seu aparelho, a plataforma só mostra o estado" (como na A11). Nada de "protegido" verde sem verificação real.
CAIXA DE CORREÇÕES (A12): lista com filtros em chips visíveis (pendente, copiado, resolvido), cada item com origem (LogoMarca do ChatGPT, do auditor ou manual), Led de estado, o texto resumido e o botão primario "Copiar mensagem para a Lovable" SEMPRE visível, mais "Marcar como resolvido" prata. Contador no menu com Numero.
CONFIGURAÇÕES: cartões por grupo (Aparência, Conta e acesso, Chaves e conexões, Mascote e voz, Notificações, Dados e privacidade), cada um com ícone em prata. Aparência já tem os controles do D3 e do D4: confira que tudo está lá e funciona. Campos de chave com data-no-mascot, valor mascarado e Led de validação.
VAZIOS e erros seguem a ficha.
LOTE C · MENU LATERAL, CELULAR E PASSADA FINAL
MENU LATERAL (mantenha a estrutura e os nomes): ícone de cada item na cor --acc da sua seção; item ativo com LED vertical e brilho na cor da seção; cabeçalhos de grupo em maiúsculas pequenas; recolhido: só ícones, com o nome em dica que também aparece no foco do teclado e ao tocar; módulos ainda não construídos continuam "Em breve" com Selo INDISPONÍVEL; contadores reais com Numero (por exemplo Caixa de Correções). Ctrl+K continua.
CELULAR (A12 e PWA): barra de baixo com 4 atalhos mais "Mais" (a escolha dos atalhos continua a que já existe), ícone na cor da seção e LED pequeno no ativo; respeita a área segura do aparelho; gavetas de baixo para dentro das telas; modo voz com Led gravando; sem rolagem horizontal; alvos de 44 px; sensação de aplicativo (sem barra de endereço quando instalado, transições curtas). Se o D4 existir, o mascote usa as trilhas do celular.
ENTRADA E LOGIN (D1): só confira a coerência com o D3 (mesma fonte, mesmas cores, botões com Botao) sem mexer na autenticação nem na cena.
PASSADA FINAL DE COERÊNCIA: percorra TODAS as rotas do menu em notebook e em 390×800 e entregue UMA tabela: rota, contraste (axe-core ou equivalente), ação dependente de hover (sim ou não), texto vazando (sim ou não), rolagem horizontal (sim ou não), erro no console (sim ou não), aplica a fundação (sim, parcial, não). Liste as telas que ainda NÃO receberam a fundação (por exemplo editor de criativos, telas novas dos pedidos A19 a A24 quando existirem). Para cada uma, diga o que falta em 1 linha. Não corrija nada fora do escopo; só liste.
TESTES (com prints do ANTES e do DEPOIS; me mande para conferir)
Contagem antes e depois de botões, links, campos e Metrica por tela (tabela); nenhum sumiu sem explicação.
Varredura: nada depende de hover; nada vazando; sem JSON cru; o contexto da tela nunca aparece em bolha.
Contraste nos DOIS temas, zero falhas; 390×800 sem rolagem horizontal.
Ninja AI: simule cota esgotada e fila: aparece "Na fila", com Led espera e sem erro seco; o compositor nunca é coberto pelo mascote (se o D4 existir).
Escudo: nenhum estado verde sem verificação real; nível 1 a 4 troca com confirmação.
Caixa de Correções: "Copiar mensagem para a Lovable" copia de verdade (teste) e o contador do menu muda.
Menu: o item ativo muda de cor com a seção; teclado e leitor de tela conseguem navegar; recolhido mostra a dica no foco.
Passada final: a tabela completa, e o peso extra da onda informado.
DEPENDE DE MIM

Olhar no notebook e no celular e me mandar print do que ainda estiver fraco (uma tela por vez); decidir quais das telas listadas na passada final entram na próxima rodada; Publish no fim do LOTE C.

RELATÓRIO (ao fim de cada lote, em português simples)

(a) O que mudou, em até 8 linhas. (b) Arquivos novos e alterados. (c) Tabela de contagem antes e depois. (d) Prints antes e depois (ou diga que não conseguiu e descreva). (e) O que ficou planejado. (f) O que preciso decidir. Depois PARE.

MENSAGENS CURTAS PARA A LOVABLE

Primeira (com o texto acima): "Execute só o LOTE A (Ninja AI) do pedido D8." Depois: "O LOTE A ficou bom. Execute só o LOTE B (Sistema e Configurações) do pedido D8 que está acima na conversa." Depois: "O LOTE B ficou bom. Execute só o LOTE C (Menu, celular e passada final) do pedido D8. No fim me diga se está pronto para Publish."

PARÁGRAFO PARA COLAR NOS PEDIDOS DO CHATGPT (A19 A A24 E QUALQUER TELA NOVA)
REGRA VISUAL PARA TELAS NOVAS: use o vocabulário de design do pedido D3 do repositório (componentes em src/components/ninja-ui: Botao com quatro níveis sempre visíveis, Led e GavetaProblema para status e erro, Numero para números que sobem até o valor real, Selo para os selos de honestidade, PainelComando, Metrica, Detalhes, EstadoVazio, Esqueleto, LogoMarca; cor da seção por data-secao e useSecao). Nenhuma ação pode depender de hover para aparecer. Todo erro e todo status é um Led com ícone e texto, e o clique abre a GavetaProblema com "o que fazer". Texto longo vai para Detalhes; nada de JSON cru nem de rótulo interno na tela. Formulários levam data-no-mascot. Sem dado real, mostre EstadoVazio ou "—" com selo, nunca número inventado. Confira contraste de 4,5 para 1 e a tela em 390 px de largura. [CONFIRMAR no código se esses componentes já existem; se não existirem, avise o Max antes de criar versão paralela.]