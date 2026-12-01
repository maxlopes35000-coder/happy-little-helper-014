import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Banco falso que imita a semântica do PostgreSQL usada pela renovação:
 * - a função de claim é um UPDATE … WHERE … RETURNING atômico (JS é single-thread por chamada);
 * - updates respeitam filtros eq/gt, como o PostgREST.
 */
type Row = Record<string, unknown>;
const state = vi.hoisted(() => ({
  rows: new Map<string, Record<string, unknown>>(),
  audits: [] as Record<string, unknown>[],
  failPersist: 0,
  rpcMissing: false,
  clock: { now: () => Date.now() },
}));

function matches(row: Row, filters: Array<[string, string, unknown]>) {
  return filters.every(([op, col, val]) => {
    if (op === "eq") return row[col] === val;
    if (op === "in") return (val as unknown[]).includes(row[col]);
    if (op === "gt") return row[col] != null && Date.parse(String(row[col])) > Date.parse(String(val));
    return true;
  });
}

function from(table: string) {
  let mode: "select" | "update" | "insert" = "select";
  let patch: Row = {};
  const filters: Array<[string, string, unknown]> = [];
  const run = () => {
    if (table === "integration_audit_logs") {
      if (mode === "insert") state.audits.push(patch);
      return { data: null, error: null };
    }
    const hits = [...state.rows.values()].filter((r) => matches(r, filters));
    if (mode === "update") {
      if (patch.access_token_ciphertext && state.failPersist > 0) {
        state.failPersist -= 1;
        return { data: null, error: { message: "db down" } };
      }
      for (const r of hits) Object.assign(r, patch);
    }
    return { data: hits.map((r) => ({ ...r })), error: null };
  };
  const q: Record<string, unknown> = {
    select: () => q,
    insert: (v: Row) => { mode = "insert"; patch = v; return q; },
    update: (v: Row) => { mode = "update"; patch = v; return q; },
    eq: (c: string, v: unknown) => { filters.push(["eq", c, v]); return q; },
    in: (c: string, v: unknown[]) => { filters.push(["in", c, v]); return q; },
    gt: (c: string, v: unknown) => { filters.push(["gt", c, v]); return q; },
    limit: () => q,
    maybeSingle: async () => { const r = run(); return { data: r.error ? null : (r.data?.[0] ?? null), error: r.error }; },
    then: (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, ko),
  };
  return q;
}

async function rpc(fn: string, args: Row) {
  if (state.rpcMissing) return { data: null, error: { message: "function does not exist" } };
  const row = state.rows.get(String(args.p_connection_id));
  const now = state.clock.now();
  if (fn === "ninja_claim_integration_refresh") {
    if (!row) return { data: [], error: null };
    const free = !row.refresh_lock_owner || !row.refresh_lock_expires_at || Date.parse(String(row.refresh_lock_expires_at)) <= now;
    if (!["connected", "error"].includes(String(row.status)) || !row.refresh_token_ciphertext || !free) return { data: [], error: null };
    row.refresh_lock_owner = args.p_owner;
    row.refresh_lock_expires_at = new Date(now + Number(args.p_lease_seconds) * 1000).toISOString();
    return { data: [{ ...row }], error: null };
  }
  if (fn === "ninja_release_integration_refresh") {
    if (row && row.refresh_lock_owner === args.p_owner) { row.refresh_lock_owner = null; row.refresh_lock_expires_at = null; return { data: true, error: null }; }
    return { data: false, error: null };
  }
  return { data: null, error: { message: "unknown" } };
}

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from, rpc } }));

import { decryptSecret, encryptSecret, refreshIntegrationConnection, refreshDueIntegrationConnections } from "./integration-accounts.server";

const ID = "11111111-1111-1111-1111-111111111111";

function seed(extra: Row = {}) {
  state.rows.set(ID, {
    id: ID, project_id: "p1", organization_id: "o1", provider_id: "tiktok-ads", created_by: "u1",
    status: "connected", refresh_attempts: 0, sync_status: "healthy",
    access_token_ciphertext: encryptSecret("old-access"),
    refresh_token_ciphertext: encryptSecret("old-refresh"),
    refresh_lock_owner: null, refresh_lock_expires_at: null,
    next_refresh_at: new Date(Date.now() - 1000).toISOString(),
    ...extra,
  });
}
const row = () => state.rows.get(ID)!;

function providerReturns(body: Row, status = 200, delayMs = 5) {
  const fetchMock = vi.fn(async (_url: unknown, init?: { body?: URLSearchParams }) => {
    await new Promise((r) => setTimeout(r, delayMs));
    return new Response(JSON.stringify({ ...body, _sent: String(init?.body ?? "") }), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("renovação OAuth com lease atômica", () => {
  beforeEach(() => {
    state.rows.clear(); state.audits.length = 0; state.failPersist = 0; state.rpcMissing = false;
    state.clock.now = () => Date.now();
    process.env.NINJA_INTEGRATION_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString("base64");
    process.env.TIKTOK_CLIENT_KEY = "app"; process.env.TIKTOK_CLIENT_SECRET = "app-secret-value";
    vi.unstubAllGlobals();
  });

  it("A/B/C/D: dois workers ao mesmo tempo — só um chama o provedor e o token rotativo é trocado", async () => {
    seed();
    const fetchMock = providerReturns({ access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600 }, 200, 20);
    const [a, b] = await Promise.all([refreshIntegrationConnection(ID), refreshIntegrationConnection(ID)]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect([a.refreshed, b.refreshed].sort()).toEqual([false, true]);
    expect(decryptSecret(String(row().refresh_token_ciphertext))).toBe("new-refresh");
    expect(decryptSecret(String(row().access_token_ciphertext))).toBe("new-access");
    expect(row().refresh_lock_owner).toBeNull();
  });

  it("E: erro temporário deixa a conexão elegível de novo após o backoff", async () => {
    seed();
    providerReturns({ error: "server_error" }, 503);
    await expect(refreshIntegrationConnection(ID)).rejects.toThrow("oauth_refresh_failed:server_error");
    expect(row()).toMatchObject({ status: "error", refresh_attempts: 1, refresh_lock_owner: null });
    expect(decryptSecret(String(row().refresh_token_ciphertext))).toBe("old-refresh");
    // agendador encontra a conexão quando o backoff vence
    row().next_refresh_at = new Date(Date.now() - 1).toISOString();
    const fetchMock = providerReturns({ access_token: "a2", expires_in: 3600 });
    const results = await refreshDueIntegrationConnections();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results[0]).toMatchObject({ refreshed: true });
    expect(row()).toMatchObject({ status: "connected", refresh_attempts: 0 });
  });

  it("F/L: token revogado vira expirado, perde o refresh token e não é tentado de novo", async () => {
    seed();
    providerReturns({ error: "invalid_grant" }, 400);
    await expect(refreshIntegrationConnection(ID)).rejects.toThrow("invalid_grant");
    expect(row()).toMatchObject({ status: "expired", refresh_token_ciphertext: null, next_refresh_at: null });
    const fetchMock = providerReturns({ access_token: "x" });
    const again = await refreshIntegrationConnection(ID);
    expect(again.refreshed).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("L: conexão desconectada (revogada) recusa a renovação sem chamar o provedor", async () => {
    seed({ status: "revoked" });
    const fetchMock = providerReturns({ access_token: "x" });
    await expect(refreshIntegrationConnection(ID)).rejects.toThrow("integration_connection_revoked");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("G: lease vencida de um worker que caiu pode ser recuperada", async () => {
    seed({ refresh_lock_owner: "w_dead_worker_000", refresh_lock_expires_at: new Date(Date.now() - 1000).toISOString() });
    const fetchMock = providerReturns({ access_token: "a3", expires_in: 3600 });
    const out = await refreshIntegrationConnection(ID);
    expect(out.refreshed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("G': lease ainda válida de outro worker bloqueia sem chamar o provedor", async () => {
    seed({ refresh_lock_owner: "w_other_worker_00", refresh_lock_expires_at: new Date(Date.now() + 30_000).toISOString() });
    const fetchMock = providerReturns({ access_token: "a3" });
    const out = await refreshIntegrationConnection(ID);
    expect(out).toMatchObject({ refreshed: false, skipped: "lease_held_or_not_eligible" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(row().refresh_lock_owner).toBe("w_other_worker_00");
  });

  it("H/I: worker que perdeu a lease não grava tokens nem apaga a lease do novo dono", async () => {
    seed();
    vi.stubGlobal("fetch", vi.fn(async () => {
      // durante a chamada externa a lease vence e outro worker assume
      row().refresh_lock_owner = "w_new_owner_00000";
      row().refresh_lock_expires_at = new Date(Date.now() + 60_000).toISOString();
      row().refresh_token_ciphertext = encryptSecret("newer-refresh-from-other-worker");
      return new Response(JSON.stringify({ access_token: "stale", refresh_token: "stale-refresh", expires_in: 3600 }), { status: 200 });
    }));
    const out = await refreshIntegrationConnection(ID);
    expect(out).toMatchObject({ refreshed: false, skipped: "lease_lost" });
    expect(decryptSecret(String(row().refresh_token_ciphertext))).toBe("newer-refresh-from-other-worker");
    expect(row().refresh_lock_owner).toBe("w_new_owner_00000");
  });

  it("desconectar durante a renovação: a conexão continua revogada", async () => {
    seed();
    vi.stubGlobal("fetch", vi.fn(async () => {
      Object.assign(row(), { status: "revoked", refresh_token_ciphertext: null });
      return new Response(JSON.stringify({ access_token: "late", refresh_token: "late-r", expires_in: 3600 }), { status: 200 });
    }));
    const out = await refreshIntegrationConnection(ID);
    expect(out).toMatchObject({ refreshed: false, skipped: "lease_lost" });
    expect(row()).toMatchObject({ status: "revoked", refresh_token_ciphertext: null });
  });

  it("reconectar durante a renovação: os tokens novos da reconexão são mantidos", async () => {
    seed();
    vi.stubGlobal("fetch", vi.fn(async () => {
      row().refresh_token_ciphertext = encryptSecret("fresh-from-reconnect");
      return new Response(JSON.stringify({ access_token: "late", refresh_token: "late-r", expires_in: 3600 }), { status: 200 });
    }));
    const out = await refreshIntegrationConnection(ID);
    expect(out.refreshed).toBe(false);
    expect(decryptSecret(String(row().refresh_token_ciphertext))).toBe("fresh-from-reconnect");
  });

  it("J: auditoria e erros não carregam tokens nem segredos", async () => {
    seed();
    providerReturns({ error: "invalid_grant", error_description: "token old-refresh is bad" }, 400);
    const err = await refreshIntegrationConnection(ID).catch((e: Error) => e.message);
    const dump = JSON.stringify(state.audits) + String(err) + String(row().last_error);
    for (const secret of ["old-refresh", "old-access", "app-secret-value"]) expect(dump).not.toContain(secret);
  });

  it("K: gravação falha depois de o provedor girar o token — marca reconexão necessária, sem fingir sucesso", async () => {
    seed();
    state.failPersist = 2;
    providerReturns({ access_token: "new-access", refresh_token: "rotated", expires_in: 3600 });
    await expect(refreshIntegrationConnection(ID)).rejects.toThrow("integration_refresh_persist_failed_after_rotation");
    expect(row()).toMatchObject({ status: "expired", refresh_token_ciphertext: null, refresh_lock_owner: null });
  });

  it("K': uma falha momentânea de gravação é recuperada na segunda tentativa", async () => {
    seed();
    state.failPersist = 1;
    providerReturns({ access_token: "new-access", refresh_token: "rotated", expires_in: 3600 });
    const out = await refreshIntegrationConnection(ID);
    expect(out.refreshed).toBe(true);
    expect(decryptSecret(String(row().refresh_token_ciphertext))).toBe("rotated");
  });

  it("sem a função do banco, falha fechado e não chama o provedor", async () => {
    seed();
    state.rpcMissing = true;
    const fetchMock = providerReturns({ access_token: "x" });
    await expect(refreshIntegrationConnection(ID)).rejects.toThrow("integration_refresh_lease_unavailable");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(decryptSecret(String(row().refresh_token_ciphertext))).toBe("old-refresh");
  });
});
