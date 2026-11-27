# NINJA PROMAX — Firebase complementar

**27/11/2026 UTC · Avaliação feita; integração real NÃO implementada.** Conector Firebase Cloud Messaging disponível na Lovable; nenhuma conexão Firebase cadastrada na lista acessível. Não instalar SDKs ou alterar Storage/login nesta fase.

## Avaliação atualizada

| Serviço | Uso / benefício | Web atual | Custo / limites | Decisão |
|---|---|---|---|---|
| Cloud Messaging | Push de vendas/falhas/oportunidades/PROMAX com opt-in | Compatível em navegadores suportados, HTTPS, service worker e permissão | FCM sem cobrança pelo serviço; cotas/limites, infra de envio e armazenamento têm seus custos | Prioridade da fase complementar |
| Analytics | Eventos/funis de uso | Compatível | Produto Analytics sem cobrança; BigQuery/export/serviços associados podem cobrar | GA4 já configurado por conexão: evitar dois trackers duplicados |
| Crashlytics | Agrupar falhas de frontend | **Web disponível em PREVIEW**, não apenas nativo | Produto sem cobrança conforme pricing; preview sem SLA/política de depreciação estável | Piloto isolado depois; comparar observabilidade existente/Sentry, não promessa de compatibilidade estável |
| App Check | Atestação adicional contra abuso | Compatível com atestação web e validação server | Cotas/custos dependem do provedor de atestação | Não substitui JWT, RLS, assinatura webhook ou aprovação |
| Remote Config | Flags e experiências remotas | Compatível | Pricing atual: até 100.000 fetches/dia gratuitos; excedente Blaze por uso; regras de transição 2026 | Preferir configurações atuais até justificar necessidade; não usar para autorizar gastos/permissões |

Fontes oficiais consultadas:
- [Firebase pricing](https://firebase.google.com/pricing)
- [Crashlytics Web — preview](https://firebase.google.com/docs/crashlytics/web/get-started)
- [Remote Config pricing](https://firebase.google.com/docs/remote-config/pricing)
- [FCM web client](https://firebase.google.com/docs/cloud-messaging/js/client)
- [App Check custom backend](https://firebase.google.com/docs/app-check/custom-resource-backend)

É incorreto afirmar hoje que Crashlytics é exclusivamente nativo: docs oficiais incluem Web, mas preview exige aceitação das limitações. Nenhum serviço nativo será inserido na app web.

## Plano FCM, sem execução nesta fase

1. Dono completa cartão **Firebase Cloud Messaging** com **Include web push** na fase aprovada; service account somente no formulário seguro, nunca chat/frontend. Não ativar Blaze/billing para isso automaticamente.
2. Registro browser após clique/consentimento; ler apiKey/projectId/appId/VAPID públicos da conexão. `messagingSenderId` é segundo segmento do appId; service worker recebe somente config pública.
3. Preview em iframe não pode solicitar permissão: mostrar ação para abrir em aba própria. Estados distintos: não configurado, não suportado, abrir em aba própria, negado e registrado.
4. Criar tabela de inscrições por usuário/projeto com escopo server, RLS e tokens privados; revisar jurisdição, retenção e revogação. Nenhuma migração de tokens nesta etapa.
5. Servidor autenticado valida usuário/permissão e envia pelo conector gateway. `LOVABLE_API_KEY` e chave da conexão server-only; nenhuma chamada administrativa direto do navegador.
6. Como gateway ainda depende da Lovable, classificar FCM conectado como complementar, **não independente**. Eventual envio direto em infraestrutura própria precisa de abordagem explicitamente aprovada e credenciais próprias; não trocar silenciosamente.
7. Avisos reais existentes originam push; deduplicar por evento, opt-in e preferências; não inventar conversões/ganhos. Sem cron de polling desnecessário.
8. Testar validate_only primeiro; envio real em um aparelho do dono após autorização. Token UNREGISTERED removido da inscrição apenas via fluxo aprovado; backoff limitado em 429/5xx.
9. Logout/desativar push encerra inscrição conforme política definida; não apagar alertas de /alerts.

Não reutilizar worker de cache antigo: a instalação atual é manifest-only com limpeza de cache; worker FCM terá escopo e função próprios, sem reintroduzir fallback offline inválido.

## Estado / participação

Push VERMELHO (ausente); Analytics complementar AMARELO (GA4 atual, sem duplicação); Crashlytics/App Check/Remote Config PLANEJADOS (não instalados). Exigem conta/configuração Firebase do dono, aprovação da fase, tabelas com permissões testadas e aparelho real. Nenhum segredo solicitado/armazenado nem push enviado nesta fase A.
