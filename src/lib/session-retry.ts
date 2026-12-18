import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { needsRefresh } from "./auth-messages";

/** True when the backend refused the request because the sign-in expired or is invalid. */
export function isAuthError(e: unknown): boolean {
  const err = e as { code?: string; status?: number; message?: string } | null;
  if (!err) return false;
  if (err.code === "PGRST301" || err.code === "PGRST302" || err.status === 401) return true;
  return /jwt|token is expired|invalid claim|not authenticated|unauthorized|invalid token|invalid_token|expired_token|session_expired/i.test(String(err.message ?? ""));
}

/**
 * Wraps a query so an expired sign-in (e.g. a tab reopened after hours) renews the session once and
 * runs the query again, instead of showing an empty Radar.
 */
export function withSessionRetry<A extends unknown[], T>(fn: (...args: A) => Promise<T>): (...args: A) => Promise<T> {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      if (!isAuthError(e)) throw e;
      const { error } = await supabase.auth.refreshSession();
      if (error) throw e;
      return fn(...args);
    }
  };
}

/**
 * Access token that is still valid for a few minutes: renews the session first when it is about to expire,
 * so calls to our own server never arrive with an expired sign-in.
 */
export async function getFreshAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) return null;
  if (needsRefresh(session.expires_at, Math.floor(Date.now() / 1000), 60)) {
    const { data: renewed } = await supabase.auth.refreshSession();
    return renewed.session?.access_token ?? session.access_token;
  }
  return session.access_token;
}

/**
 * "checking" until the stored session is read; then whether someone is signed in.
 * A missing session is confirmed once more after a short pause (and a renewal attempt) before saying
 * "signed out", so a slow read of the saved sign-in never throws the person back to the sign-in page.
 */
export function useSignedIn(): "checking" | boolean {
  const [state, setState] = useState<"checking" | boolean>("checking");
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const confirmMissing = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        const { data } = await supabase.auth.getSession();
        if (data.session) { if (alive) setState(true); return; }
        const { data: renewed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        if (alive) setState(Boolean(renewed.session));
      }, 700);
    };
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (data.session) setState(true); else confirmMissing();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (session) { if (timer) clearTimeout(timer); setState(true); return; }
      // Only an explicit sign-out ends the session right away.
      if (event === "SIGNED_OUT") { if (timer) clearTimeout(timer); setState(false); }
    });
    return () => { alive = false; if (timer) clearTimeout(timer); sub.subscription.unsubscribe(); };
  }, []);
  return state;
}
