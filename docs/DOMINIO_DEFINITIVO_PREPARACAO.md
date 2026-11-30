# Preparação do Domínio Definitivo — NINJA PROMAX

- **Status atual:** **NÃO COMPRADO / NÃO CONECTADO** (domínio público ativo permanece `https://happy-little-helper-014.lovable.app`).
- **Escolha provisória recomendada:** `ninjapromaxhq.com`
  - Referência de consulta informada pelo proprietário em 30/11/2026: disponível, preço inicial US$ 6,99 por 1 ano e renovação US$ 12,03/ano.
  - **Regra:** nenhuma compra, alteração de DNS, mudança de canônico ou publicação será feita sem registro concluído e autorização explícita do proprietário.

## O que já está preparado no código

- A origem pública foi centralizada em `src/config/public-site-url.ts`:
  - Servidor lê `PUBLIC_SITE_URL` (HTTPS obrigatório) com fallback seguro para `https://happy-little-helper-014.lovable.app`.
  - Cliente/build lê `VITE_PUBLIC_SITE_URL` (HTTPS obrigatório) com o mesmo fallback seguro.
  - Reutilizado em `src/services/inbound-webhooks.ts`, `src/lib/sales-pages.server.ts`, `src/lib/offer-plans.functions.ts` e `src/routes/sobre.tsx`.
  - O domínio provisório `ninjapromaxhq.com` **não** aparece em código de produção nem em tags canônicas.

## Checklist futuro (executar somente após compra e autorização do proprietário)

1. **Registro do domínio:** comprar `ninjapromaxhq.com` no registrador escolhido pelo proprietário (com privacidade WHOIS e renovação automática conferida).
2. **Configuração de DNS e TLS:** apontar os registros `A`/`CNAME` conforme a hospedagem ativa (Lovable Custom Domain ou Cloudflare/destino independente) e aguardar emissão do certificado HTTPS.
3. **Variáveis de ambiente:** configurar `PUBLIC_SITE_URL=https://ninjapromaxhq.com` (servidor) e `VITE_PUBLIC_SITE_URL=https://ninjapromaxhq.com` (build/cliente).
4. **Provedores OAuth e Webhooks:**
   - Adicionar `https://ninjapromaxhq.com/auth/callback` (e redirecionamentos autorizados) no Google OAuth e provedores configurados.
   - Atualizar URLs de webhook (Stripe, Kiwify, Hotmart) somente após validar resposta `200` no novo domínio, mantendo o anterior ativo durante a janela de transição.
5. **Google Search Console e GA4:**
   - Verificar a nova propriedade `https://ninjapromaxhq.com/` no Google Search Console via META tag ou DNS TXT e enviar o `sitemap.xml` do novo domínio.
   - Atualizar o fluxo de dados (Data Stream) do GA4 para o novo domínio.
6. **Validação pós-virada:** conferir HTTP 200, redirecionamento `www -> apex` (ou vice-versa), canônicos, login, checkout e webhooks com rollback pronto para o domínio anterior.