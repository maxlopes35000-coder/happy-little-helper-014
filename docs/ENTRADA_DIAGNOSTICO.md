# Entrada — diagnóstico (D1 · F0) — 10/11/2026

- `/` mostrava uma página de apresentação (src/routes/index.tsx) com fundo em canvas 2D (NinjaImmersiveShell) e imagens próprias; botão "Entrar" levava a `/auth`.
- `/auth` (src/routes/auth.tsx): login por e-mail/senha, cadastro, Google, recuperar senha e reenviar confirmação. Depois de entrar vai para `/onboarding` (que segue para o painel).
- three.js 0.187 já instalado (globo do Radar). gsap não existia: adicionado.
- Fonte e cores da plataforma: Space Grotesk; preto carbono, vermelho de acento, prata, âmbar. A paleta do prompt (turquesa/azul/ouro, Orbitron) foi trocada pelas cores originais a pedido do Max.

## Decisão
- A entrada cinematográfica fica em `/` e em `/auth` (mesmo componente). Logado em `/` → painel direto. A lógica de login não mudou: só foi movida para um componente reaproveitado pelas duas páginas.
- A apresentação antiga continua em `/sobre` (nenhuma imagem apagada).
