# Deixar criação de conta e login funcionando

## O que está acontecendo

1. **Site publicado desatualizado** — a versão no ar foi gerada antes do banco existir, por isso aparece a mensagem de configuração ausente na tela de login. Na pré-visualização a tela já abre normalmente.
2. **Falta a tabela do onboarding** — verifiquei o banco: as tabelas de perfis, organizações, produtos, pedidos etc. existem, mas a tabela que guarda o progresso do onboarding **não foi criada**. Como o login e o cadastro levam direto para a tela de onboarding, mesmo entrando certo o usuário cai na mensagem "Não conseguimos carregar seu onboarding".
3. **Entrada por e-mail/senha e Google** precisam estar ligadas no backend para que cadastro e login funcionem de verdade.

## O que vou fazer

- Criar a tabela de progresso do onboarding com as permissões e regras de segurança corretas (cada pessoa só enxerga o próprio progresso).
- Ligar o acesso por e-mail e senha e configurar a entrada com Google.
- Ajustar o fluxo depois do cadastro: quando a confirmação por e-mail estiver pendente, mostrar o aviso em vez de jogar a pessoa para uma tela que ainda não pode carregar.
- Testar de verdade: criar uma conta, entrar, passar pelo onboarding e chegar ao painel.
- Publicar novamente para o site ao vivo ficar igual à pré-visualização.

## Sobre o outro backend que você mandou

Você enviou um identificador de outro projeto de banco (`piyqajwbrhewxisgkzgg`). Este app já usa o backend próprio do Lovable, que está ativo e com os dados criados. Vou continuar nele — trocar de banco agora apagaria a estrutura já pronta. Se quiser mesmo usar o outro, me diga e planejo a migração à parte.

## Detalhes técnicos

- Migration: `onboarding_progress` (user_id único referenciando `profiles`, `current_step`, `completed`, `data jsonb`), `GRANT` para `authenticated`/`service_role`, RLS com política `auth.uid() = user_id`.
- `enable_email_auth` + `configure_social_auth` (google).
- Regenerar `src/integrations/supabase/types.ts` e remover o cast temporário em `src/routes/_authenticated/onboarding.tsx`.
- `src/routes/auth.tsx`: não redirecionar quando `signUp` retorna sessão nula.
- Verificação com Playwright no fluxo cadastro → login → onboarding → dashboard.
