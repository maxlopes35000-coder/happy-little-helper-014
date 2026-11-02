import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { detectInstallPlatform, shouldOfferInstall, type InstallPlatform } from "@/services/install-prompt";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "ninja-install-dismissed-at";

function readDismissed(): number | null {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    const value = raw ? Number(raw) : NaN;
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** Floating card that offers to install NINJA PROMAX as an app (phone, PC, notebook). */
export function InstallAppPrompt() {
  const [platform, setPlatform] = useState<InstallPlatform | null>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const evaluate = (hasNative: boolean) => {
      const next = detectInstallPlatform(navigator.userAgent, navigator.maxTouchPoints ?? 0, hasNative);
      setPlatform(next);
      setVisible(shouldOfferInstall({ platform: next, isStandalone: isStandalone(), isEmbedded: window.self !== window.top, dismissedAt: readDismissed(), now: Date.now() }));
    };
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      evaluate(true);
    };
    const onInstalled = () => { setVisible(false); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // Safari never fires beforeinstallprompt; give it a moment, then show manual steps.
    const timer = window.setTimeout(() => evaluate(false), 2500);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    try { window.localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* storage blocked */ }
    setVisible(false);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice.catch(() => ({ outcome: "dismissed" as const }));
    setDeferred(null);
    if (choice.outcome === "accepted") setVisible(false);
    else dismiss();
  };

  if (!visible || !platform || (platform === "native-prompt" && !deferred)) return null;

  // <aside>, not <div>: global shell CSS forces direct child divs to position:relative.
  return (
    <aside
      role="dialog"
      aria-label="Instalar o app NINJA PROMAX"
      className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-sm animate-in fade-in slide-in-from-bottom-4 rounded-xl border border-primary/40 bg-card/95 p-4 text-card-foreground shadow-2xl backdrop-blur-xl lg:inset-x-auto lg:bottom-6 lg:right-6"
    >
      <button type="button" onClick={dismiss} aria-label="Fechar" className="absolute right-2 top-2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <img src="/pwa/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-lg border border-border" />
        <div className="min-w-0">
          <p className="text-sm font-semibold">Instalar o NINJA PROMAX</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Abra direto pelo ícone, em tela cheia, como um aplicativo.</p>
        </div>
      </div>

      {platform === "native-prompt" && (
        <div className="mt-3 flex gap-2">
          <Button size="sm" className="flex-1" onClick={() => void install()}>
            <Download className="h-4 w-4" /> Instalar app
          </Button>
          <Button size="sm" variant="ghost" onClick={dismiss}>Agora não</Button>
        </div>
      )}

      {platform === "ios-safari" && (
        <ol className="mt-3 space-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-2">1. Toque em <Share className="h-4 w-4 text-foreground" aria-label="Compartilhar" /> <span className="text-foreground">Compartilhar</span> na barra do Safari</li>
          <li className="flex items-center gap-2">2. Escolha <SquarePlus className="h-4 w-4 text-foreground" aria-hidden /> <span className="text-foreground">Adicionar à Tela de Início</span></li>
        </ol>
      )}

      {platform === "mac-safari" && (
        <p className="mt-3 text-xs text-muted-foreground">
          No menu do Safari, clique em <span className="text-foreground">Arquivo → Adicionar ao Dock</span>.
        </p>
      )}
    </aside>
  );
}
