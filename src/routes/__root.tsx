import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useMemo, type ReactNode } from "react";
import appCss from "../styles.css?url";
import "../styles/ninja-immersive.css";
import "../styles/ninja-global.css";
import "../styles/ninja-power.css";
import "../styles/ninja-cyber-protocol.css";
import "../styles/ninja-internal-palette.css";
import "../styles/ninja-immersive-system.css";
import "../styles/promax.css";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { useLocaleSettings } from "../i18n/runtime";
import { Toaster } from "../components/ui/sonner";
import { PwaRuntime } from "../components/layout/PwaRuntime";
import { InstallAppPrompt } from "../components/layout/InstallAppPrompt";
import { GoogleAnalyticsRuntime } from "../components/layout/GoogleAnalyticsRuntime";
import { SessionKeeper } from "../components/layout/SessionKeeper";

function NotFoundComponent() {
  return <div className="flex min-h-screen items-center justify-center bg-background px-4"><div className="max-w-md text-center"><h1 className="text-7xl font-bold text-foreground">404</h1><h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2><p className="mt-2 text-sm text-muted-foreground">A página que você procura não existe ou foi movida.</p><div className="mt-6"><Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Ir para o início</Link></div></div></div>;
}
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const err = useMemo(() => (error instanceof Error ? error : new Error(String(error))), [error]); const router = useRouter();
  useEffect(() => { console.error(err); reportLovableError(err, { boundary: "tanstack_root_error_component" }); }, [err]);
  return <div className="flex min-h-screen items-center justify-center bg-background px-4"><div className="max-w-md text-center"><h1 className="text-xl font-semibold tracking-tight text-foreground">Esta página não carregou</h1><p className="mt-2 text-sm text-muted-foreground">Algo deu errado. Você pode tentar atualizar a página ou voltar ao início.</p><div className="mt-6 flex flex-wrap justify-center gap-2"><button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Tentar novamente</button><a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent">Ir para o início</a></div></div></div>;
}
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [
    { charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" }, { title: "NINJA PROMAX — Centro de Comando para Negócios Digitais" },
    { name: "description", content: "Plataforma profissional de comando para negócios digitais, com rastreamento, dados, inteligência e ação." }, { name: "author", content: "NINJA PROMAX" }, { name: "google-site-verification", content: "m-lCgWu21ENDxaBonm0x59queOIyvNaEIVVisFycCPE" },
    { property: "og:title", content: "NINJA PROMAX — Centro de Comando para Negócios Digitais" }, { property: "og:description", content: "Plataforma profissional de comando para rastreamento, dados, inteligência e ação em negócios digitais." },
    { property: "og:type", content: "website" }, { property: "og:locale", content: "pt_BR" }, { name: "theme-color", content: "#FF0033" }, { name: "mobile-web-app-capable", content: "yes" }, { name: "apple-mobile-web-app-capable", content: "yes" }, { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" }, { name: "apple-mobile-web-app-title", content: "NINJA PROMAX" }, { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "stylesheet", href: appCss }, { rel: "manifest", href: "/manifest.webmanifest" }, { rel: "icon", href: "/pwa/icon.svg", type: "image/svg+xml" }, { rel: "apple-touch-icon", href: "/pwa/apple-touch-icon.png" }] }),
  shellComponent: RootShell, component: RootComponent, notFoundComponent: NotFoundComponent, errorComponent: ErrorComponent,
});
function RootShell({ children }: { children: ReactNode }) { return <html lang="pt-BR"><head><HeadContent /></head><body className="ninja-global-shell">{children}<Scripts /></body></html>; }
function GlobalizationRuntimeBridge() {
  const settings = useLocaleSettings();
  useEffect(() => {
    document.documentElement.lang = settings.locale;
  }, [settings.locale]);
  return null;
}
function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><GlobalizationRuntimeBridge /><SessionKeeper /><PwaRuntime /><GoogleAnalyticsRuntime /><InstallAppPrompt /><Toaster position="top-right" richColors closeButton /><Outlet /></QueryClientProvider>;
}
