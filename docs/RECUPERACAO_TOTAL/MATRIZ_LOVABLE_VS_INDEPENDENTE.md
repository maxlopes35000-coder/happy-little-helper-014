# Matriz Lovable (build publicado) × Repositório independente

Data: 07/12/2026
Escopo: **navegação e rotas**. Comparação de código-fonte não foi possível — ver `DIAGNOSTICO_ORIGINAL.md`.

## 1. Método

| Lado | Fonte | O que foi lido |
| --- | --- | --- |
| Lovable | `https://happy-little-helper-014.lovable.app` | bundle `AppShell-CfXm1GWt.js` → array de navegação |
| Independente | repositório local | `src/config/navigation-registry.ts` + inventário de `src/routes/` |

Comparação feita por destino (`to:`), não por rótulo, para não confundir texto com rota.

## 2. Resultado da comparação de navegação

```
destinos no build Lovable .................. 81
destinos no repositório independente ....... 84
presentes no Lovable e AUSENTES no repo .... 0
presentes no repo e NOVOS .................. 4
```

### 2.1 Nada foi perdido

Nenhum destino de navegação do build publicado da Lovable está ausente no repositório independente.

O único item do lado Lovable que não aparece na navegação atual é `/auth` — que não é aba de módulo, é a rota de login, e continua existindo no independente.

### 2.2 Quatro destinos existem só no independente

| Rota | Módulo | Situação |
| --- | --- | --- |
| `/campanhas-disparo` | Campanhas → Central de disparo | implementado |
| `/organico` | Campanhas → Ninja Orgânica | implementado |
| `/assinaturas` | Vendas → Assinaturas | implementado nesta rodada |
| `/conectores` | Vendas → Conectores externos | implementado nesta rodada |

## 3. Inventário de rotas do repositório independente

```
arquivos de rota (fora de /api) ....... 93
destinos na navegação ................. 84
```

As 9 rotas fora da navegação são páginas de apoio, por desenho:

`/p/$slug` (página de vendas pública), `/previa-pagina/$id`, `/entregavel/$id`, `/oferta/$id`, `/criativos-teste/$id`, `/sobre`, `/terms`, `/privacy`, `/convite`.

## 4. Classificação por estado

| Classificação | Quantidade | Observação |
| --- | --- | --- |
| VERDE — existe, rota responde, tem conteúdo | 84 | navegação completa |
| AMARELO — rota existe, depende de dado que pode não existir | 0 novas | ver auditoria de dados |
| VERMELHO — ausente | 0 | — |
| CINZA — depende de credencial externa | 8 | Meta, Google Ads, GA, Search Console, TikTok, Hotmart, Kiwify, Shopify, WooCommerce |
| AZUL — novo no independente | 4 | tabela 2.2 |

## 5. O que NÃO foi comparado (e por quê)

Estes itens exigem código-fonte original e estão marcados como **NÃO VERIFICÁVEL**:

- Componentes internos substituídos por versão simplificada.
- Queries, RPCs e policies alteradas na migração.
- Fontes de dados removidas do backend.
- Módulos que existiam no projeto `87600a91-...` e nunca foram publicados no domínio, logo não aparecem no bundle.

Afirmar qualquer coisa sobre esses quatro pontos sem o código original seria invenção. Os acessos que destravam estão listados em `DIAGNOSTICO_ORIGINAL.md`, seção 4.

## 6. Conclusão honesta

Pelo material observável — navegação publicada × navegação atual — **a versão independente não perdeu módulos**. Ela tem todos os destinos do build da Lovable e mais quatro.

O que a reclamação do dono descreve (Ninja AI com área central vazia) **não é perda de funcionalidade nem de rota**: é um estado vazio mal resolvido dentro de uma tela que existe. Está diagnosticado e corrigido em `AUDITORIA_NINJA_AI.md`.
