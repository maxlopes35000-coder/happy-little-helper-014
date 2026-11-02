import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** True when the backend refused the request because the sign-in expired or is invalid. */
export function isAuthError(e: unknown): boolean {
  const err = e as { code?: string; status?: number; message?: string } | null;
  if (!err) return false;
  if (err.code === "PGRST301" || err.code === "PGRST302" || err.status === 401) return true;
  return /jwt|token is expired|invalid claim|not authenticated/i.test(String(err.message ?? ""));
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

/** "checking" until the stored session is read; then whether someone is signed in. */
export function useSignedIn(): "checking" | boolean {
  const [state, setState] = useState<"checking" | boolean>("checking");
  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => { if (alive) setState(Boolean(data.session)); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setState(Boolean(session)));
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);
  return state;
}
