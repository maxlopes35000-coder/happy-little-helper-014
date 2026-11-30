import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb, mockAdmin } = vi.hoisted(() => ({
  mockDb: { from: vi.fn() },
  mockAdmin: { auth: { getUser: vi.fn() } },
}));

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: mockAdmin }));

import { beginOAuth, decryptSecret } from "./integration-accounts.server";

function query(data: Record<string, unknown> | null = null) {
  const chain: Record<string, any> = {};
  for (const method of ["select", "eq", "is", "insert", "update", "upsert", "limit"]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.maybeSingle = vi.fn(async () => ({ data, error: null }));
  chain.single = vi.fn(async () => ({ data, error: null }));
  return chain;
}

async function startPkce(provider: "klaviyo" | "canva") {
  const project = query({ id: "project-1", organization_id: "org-1" });
  const membership = query({ role: "Owner" });
  const state = query();
  mockDb.from
    .mockReturnValueOnce(project)
    .mockReturnValueOnce(membership)
    .mockReturnValueOnce(state);

  const clientIdEnv = provider === "klaviyo" ? "KLAVIYO_CLIENT_ID" : "CANVA_CLIENT_ID";
  process.env[clientIdEnv] = `${provider}-client`;

  const result = await beginOAuth({
    projectId: "project-1",
    userId: "user-1",
    provider,
    redirectUri: "https://ninja.example/api/integrations/oauth/callback",
  });

  const inserted = state.insert.mock.calls[0]?.[0] as Record<string, unknown>;
  const verifier = decryptSecret(String(inserted.code_verifier_ciphertext));
  return { authorizationUrl: result.authorizationUrl, verifier };
}

describe("OAuth PKCE S256", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAdmin.auth.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    (mockAdmin as unknown as { from: unknown }).from = mockDb.from;
    mockDb.from.mockReset();
    process.env.NINJA_INTEGRATION_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
    process.env.KLAVIYO_CLIENT_ID = "klaviyo-client";
    process.env.KLAVIYO_CLIENT_SECRET = "klaviyo-secret";
    process.env.CANVA_CLIENT_ID = "canva-client";
    process.env.CANVA_CLIENT_SECRET = "canva-secret";
  });

  it.each(["klaviyo", "canva"] as const)("stores the verifier encrypted and sends the matching S256 challenge for %s", async (provider) => {
    const { authorizationUrl, verifier } = await startPkce(provider);
    const params = new URL(authorizationUrl).searchParams;
    const expected = createHash("sha256").update(verifier, "utf8").digest("base64url");

    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(params.get("code_challenge_method")).toBe(provider === "canva" ? "s256" : "S256");
    expect(params.get("code_challenge")).toBe(expected);
    expect(authorizationUrl).not.toContain(verifier);
  });
});
