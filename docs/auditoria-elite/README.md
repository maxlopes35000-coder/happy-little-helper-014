# Evidências — Operação Elite, fase A
Coleta: 27/11/2026 UTC. Catálogos da origem obtidos por consultas SELECT; nenhum registro de usuário exportado.

- `origem-tabelas.txt`: 131 tabelas, RLS, quantidade de políticas, FKs e índices por tabela.
- `origem-catalogo-estrutural.txt`: 1.566 colunas (tipos/ordem/nulabilidade/identidade), constraints, índices e quatro enums. Não inclui expressões completas de defaults, índices ou CHECKs; comparação semântica posterior obrigatória.
- `origem-funcoes-metadados.txt`: nomes/assinaturas, SECURITY DEFINER e search_path; fingerprint de código SQL, não de credenciais.
- `origem-politicas-metadados.txt`: nomes/comandos/roles; não substitui comparação dos predicados USING/WITH CHECK.
- `origem-triggers.txt`: nomes, relação, função e estado, incluindo trigger de criação de perfil em Auth.
- `dependencias-repositorio.json`: 138 arquivos com hosts e nomes de variáveis, nunca valores. Referência em código não comprova serviço conectado.
- `evidencias-navegador.json`: quatro telas autenticadas da origem e referências de configuração das publicações.

Arquivos de formato `map[...]` preservam o retorno da ferramenta e não são executáveis. Nenhum arquivo deste diretório é backup restaurável. Catálogo do destino, conteúdo binário do Storage e definições semânticas completas permanecem pendentes.
