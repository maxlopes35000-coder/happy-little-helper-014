# NINJA PROMAX — Arquivos e continuidade da migração

**27/11/2026 UTC · PARCIAL · Inspeção, comparação e preparação somente.**

## 1. Resultado da análise dos arquivos

Os nomes `database_export` e `Criador Mídia` foram informados pelo proprietário, mas os dois arquivos **não estão disponíveis nesta sessão**. Foram verificadas recursivamente a pasta de uploads e sua alternativa: 444 arquivos em cada uma, sem correspondência a esses nomes ou variantes export/database/criador/midia/mídia. Os anexos históricos não serão presumidos como o pacote anunciado. Isso não comprova que o download no aparelho falhou; apenas que não há arquivo identificável disponível aqui.

| Item | database_export | Criador Mídia |
|---|---|---|
| Recebimento confirmado | Não | Não |
| Formato real / assinatura binária | NÃO VERIFICADO | NÃO VERIFICADO |
| Extensão / tamanho em bytes | NÃO VERIFICADO | NÃO VERIFICADO |
| SHA-256 | NÃO CALCULADO | NÃO CALCULADO |
| Conteúdo / inventário | NÃO VERIFICADO | NÃO VERIFICADO |
| Corrupção / objetos ausentes | NÃO VERIFICADO | NÃO VERIFICADO |
| Compatibilidade de restauração | NÃO VERIFICADO | NÃO VERIFICADO |
| Restauração testada | Não executada | Não executada |

Não é possível concluir se o primeiro é SQL, arquivo PostgreSQL custom, gzip ou ZIP, nem se o segundo contém imagens, vídeos, documentos ou somente uma lista/atalho. Os nomes não identificam formatos.

**Recebimento seguro:** o export completo pode conter dados pessoais, hashes de senha e registros de segredos cifrados. Não colocá-lo no GitHub, em Files públicos, no app ou em link público; não colar seu conteúdo no chat. Disponibilizar por mecanismo privado aprovado, cuja disponibilidade ainda precisa ser estabelecida. Para explicar um problema de download, uma captura sem dados sensíveis basta, mas não substitui o arquivo. Um inventário sanitizado permite preparação, não certificação dos bytes do backup.

## 2. Integridade e compatibilidade — procedimento preparado

Após os arquivos estarem disponíveis privadamente:

1. Registrar bytes, extensão, assinatura binária, UTC de recebimento e hash SHA-256 sem imprimir conteúdo; comparar com checksum do fornecedor se fornecido. Hash local sozinho não prova completude na origem.
2. Inspecionar cabeçalho e índice de arquivo comprimido sem executar SQL, scripts, macros ou arquivos anexados. Detectar truncamento, CRC inválido, duplicados, nomes com travessia de diretório, links simbólicos e expansão excessiva. Não extrair cegamente.
3. Ler índice de arquivo PostgreSQL por operação de listagem somente, quando o formato suportar; SQL textual exige análise sem execução, identificando schemas, tabelas, dados, funções, triggers, índices, constraints, políticas e comandos potencialmente destrutivos. Não gerar dump da origem.
4. Verificar presença de schema e dados, cobertura Auth, histórico de migrações e dependências/extensões. Não imprimir hashes de senha, chaves, tokens, valores privados ou corpos de registros.
5. Comparar nomes/definições e contagens do export com evidência da origem, considerando **o instante do snapshot**. Dados novos após a exportação exigem reconciliação posterior; diferenças de tempo não são automaticamente corrupção.
6. Inventariar mídia por caminho relativo, bytes, assinatura/MIME e checksum; validar decodificação das imagens, leitura dos documentos e metadados/duração dos vídeos quando existirem. Extensão não basta.
7. Cruzar binários com metadados de Storage e referências da aplicação: objetos esperados ausentes, órfãos, colisões de caminho, tamanho/MIME divergente e referências quebradas. O pacote sozinho não prova ausência de arquivos na origem.
8. Identificar versão PostgreSQL, owners/grants, schemas gerenciados e extensões suportadas no destino. Presença de Auth no export não autoriza sobrescrever schemas gerenciados. Escolher o procedimento suportado somente após conhecer o formato.

**Níveis de evidência:** arquivo legível → cobertura comparada → restauração compatível em ambiente isolado → fluxos testados. Nenhum nível anterior equivale ao seguinte. Nunca declarar backup integralmente restaurável apenas por hash, tamanho ou índice legível.

## 3. Origem versus destino

Destino planejado: projeto independente indicado pelo proprietário, região **sa-east-1 (INFORMADO, não verificado no provedor)**. Não assumir que esse projeto está vazio ou é um ambiente isolado. O proprietário informou anteriormente não possuir projeto separado de restauração.

Reutilizada a auditoria de **27/11/2026, 03:18–03:24 UTC**, sem novas consultas à origem. As conexões disponíveis nesta rodada são GitHub, Google Ads, Analytics e Search Console; nenhuma conexão autenticada de leitura ao destino foi demonstrada. As ferramentas de banco vinculadas à origem não serão redirecionadas.

| Categoria | Origem: evidência anterior | Destino atual / diferença |
|---|---|---|
| Tabelas públicas | 131, todas com RLS habilitada | NÃO VERIFICADO; nenhuma tabela ausente identificada |
| Registros | Contagens parciais no relatório da origem; não inventário integral de linhas | NÃO VERIFICADO; nenhum registro ausente comprovado |
| Funções SQL | 72 públicas | NÃO VERIFICADO |
| Políticas RLS | 269 públicas | NÃO VERIFICADO; RLS habilitada não prova autorização correta |
| Auth | 1 usuário; hashes não consultados | NÃO VERIFICADO; provedores/configuração separados do export |
| Storage | 1 bucket privado creator-media, 3 objetos | NÃO VERIFICADO; binários não inspecionados |
| Triggers | 92 não internos em public/auth/storage | NÃO VERIFICADO; não confundir com triggers exclusivamente públicos |
| Índices / relacionamentos | 287 índices, 131 PKs, 250 FKs, 782 constraints | NÃO VERIFICADO |
| Colunas / enums | 1.566 colunas, 4 enums públicos | NÃO VERIFICADO |
| Migrações | 68 registros Drizzle; arquivos locais não são histórico aplicado | NÃO VERIFICADO; não reaplicar todos os arquivos SQL |
| Jobs | 6 schedules Cloud ativos listados; 2 crons declarados no código Vercel | NÃO VERIFICADO; configuração não comprova execução |

Os antigos números do destino (82 tabelas, por exemplo) são históricos, não comparação atual. Não subtrair contagens para alegar uma lista de tabelas faltantes.

**Comparação preparada:** conjuntos de nomes qualificados, tipos/defaults/nullabilidade de colunas; definições normalizadas de funções e triggers; constraints, índices e estado de validação; grants e políticas por papel/comando; contagens exatas por tabela no mesmo recorte temporal; agregados/checksums de dados em canal privado, sem expor linhas; identidades Auth e referências; bucket/caminho/checksum; método, UTC, destino, autenticação e executor de cada job. Contagens iguais não provam conteúdo igual.

## 4. Fontes e integrações a recuperar ou reconfigurar

Inventário reutilizado: `docs/MAPA_DEPENDENCIAS_CLOUD.md` e `docs/auditoria-elite/dependencias-repositorio.json`. Listagem de conexões conferida nesta rodada, sem chamadas externas de negócio.

| Fonte | Recuperável de arquivo/código, se presente | Nova configuração/acesso e teste necessários |
|---|---|---|
| GitHub / Cérebro | Código pelo repo; índice e conexão cifrada podem estar no banco | Permissões repo, token server, chave de cifra compatível, webhook assinado; conectar não equivale a indexar |
| Backend independente | Estrutura/dados pelo export compatível | Acesso de leitura, projeto isolado, Auth, Storage, chaves do destino e variáveis por ambiente |
| Firebase | Não há uso conectado comprovado; não presumir conteúdo no export | Opcional, fora do caminho crítico; projeto/config/credenciais próprios se aprovado; não duplicar Analytics |
| Google Analytics | Configuração/eventos locais eventualmente no banco/código | Mesma propriedade e permissões, consentimento, domínio e leitura real; histórico principal está no Google |
| Search Console | Snapshots locais eventualmente exportados | Propriedade verificada, OAuth/escopos e scheduler; conexão Lovable não é credencial portátil |
| Google Ads | Rascunhos/contas referenciadas e métricas locais eventualmente exportadas | OAuth/acesso developer e conta; histórico principal externo; sem criar campanha ou gastar |
| Meta Ads / Ad Library | Referências e análises locais eventualmente exportadas | App, OAuth/token server, escopos e conta; conexão ativa não comprovada; não expor snapshot com token |
| TikTok Ads | Referências/drafts locais eventualmente exportados | App aprovado, conta, OAuth e escopos; conexão ativa não comprovada; sem scraping |
| APIs externas / IA | Catálogo, inputs e resultados persistidos eventualmente no export; lógica no código | Groq, Cloudflare e demais provedores aprovados: novas variáveis ou acesso seguro existente, cotas e leitura real; sem geração paga |
| OAuth do app / MCP | Identidades/consentimentos eventualmente no banco; callbacks no código | Provedores, client IDs/secrets, URLs, issuer/audience e sessões; tokens de origem não garantem login no destino |
| Webhooks / pagamentos | Endpoints e eventos locais eventualmente no banco; verificação no código | URLs e segredos de assinatura, modo de teste, replay/dedupe; não reenviar eventos financeiros ou alterar origem agora |
| Secrets / variáveis | **Export oficial não contém segredos de infraestrutura**; registros app cifrados podem existir | Canal seguro, inventário por nome sem valores, chave de cifra original ou reautorização; nunca inventar chaves ausentes |
| Mídia | Binários somente no pacote separado, se presentes; metadados no banco | Bucket privado, caminhos, políticas, URLs assinadas; URLs assinadas antigas expiram e devem ser regeneradas |
| Schedules | Definições eventualmente no export/código; managed schedules podem ser externos | Reconfigurar um executor por job após aprovação; bloquear efeitos externos no teste sem desativar origem |

Google Ads e Search Console usam conexões gerenciadas Lovable atualmente; não prometer independência mantendo esses vínculos sem validar uma alternativa autorizada. Não reconectar, instalar Firebase ou trocar credenciais nesta etapa.

## 5. Custos e limitações

- Nenhuma compra, criação de projeto, geração IA ou alteração de billing realizada.
- Arquivos indisponíveis: tamanho de banco/mídia, tráfego de transferência e adequação à capacidade do destino **NÃO VERIFICADOS**.
- Plano contratado, uso, saldo e limites atuais do destino **NÃO VERIFICADOS**. Projeto de teste separado pode gerar cobrança; avaliar antes de criar. Região não garante capacidade nem latência.
- Tarifas/cotas publicadas na auditoria anterior estão em `docs/PLANO_REDUCAO_CUSTOS.md`; não foram reconfirmadas nem tratadas como custo da conta nesta rodada. Independência não significa hospedagem gratuita ou sem pausa.
- Manter origem e ambiente de teste simultaneamente pode gerar dois custos. Storage/egress, compute, OAuth, hospedagem, scheduler e IA têm limites separados.
- Export oficial: até 200 GiB de banco, arquivo até 100 GiB, uma exportação a cada 24 horas; exige backend em execução. Export não inclui binários Storage, código de Edge Functions, segredos ou configurações de provedores. Referência: https://docs.lovable.dev/features/database-backups.
- Compatibilidade de extensões, versões, cifragem, schemas gerenciados e arquivos grandes continua pendente. Não corrigir a origem para facilitar importação.

## 6. Plano de execução controlada

| Fase | Ação | Estado / condição |
|---|---|---|
| P0 | Reutilizar auditoria e preparar critérios | Feito; este relatório não é certificado de restore |
| P1 | Receber e inspecionar arquivos privadamente | BLOQUEADO: arquivos não disponíveis |
| P2 | Comparar destino somente leitura | BLOQUEADO: acesso seguro ou inventário sanitizado do destino |
| P3 | Definir projeto de teste separado | BLOQUEADO: projeto/acesso e avaliação de eventual custo pelo dono |
| P4 | Aprovar plano específico de importação | PLANEJADO: formato/compatibilidade, diferenças, alvo inequívoco e autorização |
| P5 | Restaurar banco e mídia no isolado | NÃO AUTORIZADO; sem DROP/clean, sobrescrita cega ou mudanças na origem |
| P6 | Configurar app de teste / Auth / integrações | NÃO EXECUTADO; destino isolado, credenciais próprias, nenhuma ação externa automática |
| P7 | Validar estrutura, dados, segurança e fluxos | PLANEJADO; evidências por capacidade e UTC |
| P8 | Propor reconciliação final e futura troca | FORA DA AUTORIZAÇÃO ATUAL; nova autorização específica após validação |

**Ambiente isolado necessário:** um projeto separado do original e de qualquer destino com dados existentes, acesso administrativo limitado a ele, capacidade compatível com o export, região avaliada, aplicação de teste separada, variáveis próprias, provedores em modo seguro e scheduler sem efeitos externos. Uma branch/preview usando o mesmo banco não é isolamento. Nada será criado sem informar requisitos e obter aprovação.

Se houver dados no destino indicado, preservá-los; inventariar, comparar e obter cópia preservada antes de qualquer futura operação nele. Conflitos exigem decisão por objeto/registro, não substituição geral. “Restore to this backup” da Lovable altera a origem e **não será utilizado** para esta migração.

## 7. Testes necessários e evidência de conclusão

- Arquivos: checksum, estrutura legível, cobertura, truncamento/compressão e segurança de extração.
- Estrutura restaurada: catálogo completo, enums, constraints validadas, índices, funções, triggers, grants, RLS e extensões; comparar definições e histórico, não somente totais.
- Dados: contagens exatas e comparação de conteúdo em privado, integridade referencial, IDs/UTC/moedas e ausência de DEMO contado como OBSERVADO.
- Auth: login do dono por senha e provedores configurados, logout, recuperação, renovação, redirects/issuer; nenhum hash ou token no relatório. Sessões atuais podem exigir novo login.
- Segurança: anônimo sem acesso privado, usuário permitido/restrito, isolamento por projeto e Viewer sem escrita, segredos inacessíveis. Identidades de teste apenas no isolado com aprovação.
- Mídia: todos os objetos esperados presentes por checksum/caminho, imagem/documento/vídeo legíveis, URL assinada válida e acesso indevido negado.
- App: browser e server apontam só ao isolado; CRM, Radar, Cérebro, AI Factory, páginas, PDF, histórico e demais módulos em fluxos com entrada e leitura de volta. Abertura HTTP 200 não basta.
- Jobs/webhooks: método/assinatura, dedupe, limite e erro controlado em sandbox; sem anúncios, mensagens, publicação, cobrança ou scheduler duplicado de produção.
- Preservação: nenhuma conexão, dado, política, conta, arquivo, agenda ou disponibilidade da origem alterada.

**Nesta rodada:** verificação de disponibilidade dos anexos e listagem de conexões somente. Nenhum teste de backup, restauração, login no destino ou mídia executado. Os 30 testes anteriores continuam documentados em `RESULTADOS_30_TESTES.md`, não foram repetidos e não validam migração.

### Dependências objetivas

**Do proprietário:** esclarecer o envio dos arquivos; disponibilizar pacote por canal privado aprovado; acesso seguro de leitura ao destino ou inventário sanitizado; disponibilizar projeto isolado e avaliar custo; autorizar posteriormente restauração específica. Não enviar senha/chave administrativa no chat.

**Executável aqui:** preparar critérios, reutilizar catálogo/mapa, registrar bloqueios e analisar os arquivos quando disponíveis; comparar destino quando houver acesso sem trocar a origem. **Não executável agora:** certificar arquivos ausentes, apontar registros/tabelas faltantes sem destino, restaurar ou declarar migração concluída.