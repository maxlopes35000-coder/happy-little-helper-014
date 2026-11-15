import { ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CatalogEntry } from "@/config/connection-catalog";
import type { IntegrationDefinition } from "@/config/integrations";
import type { ConnectSetup } from "@/services/connect-setup";
import { connectionMethod } from "@/services/connection-method";
import { SECRET_REQUIREMENTS } from "@/services/project-secrets";

export function ConnectionMethodGuide({ entry, integration, setup }: { entry?: CatalogEntry | undefined; integration?: IntegrationDefinition | undefined; setup?: ConnectSetup | undefined }) {
  const method = connectionMethod({ entry, integration, setup });
  const requirement = SECRET_REQUIREMENTS.find((row) => row.integrationId === (integration?.id ?? entry?.integrationId));
  const officialUrl = entry?.urls[0] ?? requirement?.url;
  return (
    <div className="space-y-3 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
      <p className="flex items-center gap-2 font-semibold text-foreground"><ShieldCheck className="size-4 shrink-0" />{method.label}</p>
      <ol className="list-decimal space-y-2 pl-5">{method.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      {method.kind === "credentials" && setup?.kind === "faltam_chaves" ? <p className="break-words">Nomes necessários (sem valores): <span className="font-mono text-foreground">{setup.keys.join(", ")}</span></p> : null}
      {method.kind === "credentials" && !setup?.kind && requirement ? <p className="break-words">Nomes previstos no sistema: <span className="font-mono text-foreground">{requirement.names.join(", ")}</span>. Confirme o método oficial antes de configurar.</p> : null}
      {officialUrl ? <Button variant="outline" size="sm" asChild><a href={officialUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />Documentação e acesso oficial</a></Button> : null}
      {entry?.confirmDoc ? <p>Requisitos deste serviço ainda aguardam conferência na documentação oficial.</p> : null}
    </div>
  );
}