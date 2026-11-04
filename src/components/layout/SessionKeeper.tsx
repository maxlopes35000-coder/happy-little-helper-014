import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { needsRefresh } from "@/lib/auth-messages";

/**
 * Keeps the sign-in alive: when the person comes back to the tab, the internet returns, or every few minutes
 * while the app is open, the session is renewed before it expires (instead of failing on the next click).
 * Also refreshes screen data after signing in and clears it after signing out.
 */
export function SessionKeeper() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let busy = false;
    const keepAlive = async () => {
      if (busy || document.visibilityState !== "visible" || !navigator.onLine) return;
      busy = true;
      try {
        const { data } = await supabase.auth.getSession();
        const s = data.session;
        if (s && needsRefresh(s.expires_at, Math.floor(Date.now() / 1000))) await supabase.auth.refreshSession();
      } catch { /* a failed renewal is retried on the next trigger */ } finally { busy = false; }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void keepAlive(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", keepAlive);
    window.addEventListener("online", keepAlive);
    const interval = setInterval(keepAlive, 4 * 60 * 1000);
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") void queryClient.invalidateQueries();
      if (event === "SIGNED_OUT") queryClient.clear();
    });
    void keepAlive();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", keepAlive);
      window.removeEventListener("online", keepAlive);
      clearInterval(interval);
      sub.subscription.unsubscribe();
    };
  }, [queryClient]);
  return null;
}
