import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { jwtExpired, resolveRequestSession } from "./request-session";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));

const getClaims = vi.fn();

function request(token?: string) {
  return new Request("https://app.test/api", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

function token(payload: Record<string, unknown>) {
  const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${b64({ alg: "none" })}.${b64(payload)}.signature`;
}

const env = { SUPABASE_URL: "https://project.supabase.co", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test" };

beforeEach(() => {
  getClaims.mockReset();
  vi.mocked(createClient).mockReturnValue({ auth: { getClaims } } as never);
});

describe("resolveRequestSession", () => {
  it("rejects a request without a token", async () => {
    const result = await resolveRequestSession(request(), env);
    expect(result).toMatchObject({ ok: false, failure: { code: "missing_token", status: 401 } });
  });

  it("rejects a malformed token before calling the backend", async () => {
    const result = await resolveRequestSession(request("not-a-jwt"), env);
    expect(result).toMatchObject({ ok: false, failure: { code: "malformed_token" } });
    expect(getClaims).not.toHaveBeenCalled();
  });

  it("reports missing server configuration", async () => {
    const result = await resolveRequestSession(request(token({ sub: "u1" })), {});
    expect(result).toMatchObject({ ok: false, failure: { code: "server_not_configured", status: 500 } });
  });

  it("classifies an expired token as expired_token", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "JWT expired" } });
    const expired = token({ sub: "u1", exp: Math.floor(Date.now() / 1000) - 60 });
    const result = await resolveRequestSession(request(expired), env);
    expect(result).toMatchObject({ ok: false, failure: { code: "expired_token", status: 401 } });
  });

  it("classifies a rejected token as invalid_token", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "invalid claim" } });
    const validTime = token({ sub: "u1", exp: Math.floor(Date.now() / 1000) + 3600 });
    const result = await resolveRequestSession(request(validTime), env);
    expect(result).toMatchObject({ ok: false, failure: { code: "invalid_token", status: 401 } });
  });

  it("returns the user id and a user-scoped client for a valid session", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-1", role: "authenticated" } }, error: null });
    const result = await resolveRequestSession(request(token({ sub: "user-1" })), env);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.session.userId).toBe("user-1");
    expect(result.session.claims).toMatchObject({ sub: "user-1" });
    expect(result.session.client).toBeDefined();
  });

  it("never treats an unreadable token as expired", () => {
    expect(jwtExpired("abc.def.ghi")).toBe(false);
  });
});
