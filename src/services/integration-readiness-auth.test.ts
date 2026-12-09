import { describe, expect, it, vi } from "vitest";
import { authorizeReadinessRequest } from "./integration-readiness-auth.server";

function readers(overrides: Partial<Parameters<typeof authorizeReadinessRequest>[0]> = {}) {
  return {
    userId: "user-1",
    projectId: "project-1",
    readProject: vi.fn(async () => ({ organization_id: "org-1" })),
    readMembership: vi.fn(async () => ({ role: "Owner" })),
    ...overrides,
  };
}

describe("authorizeReadinessRequest", () => {
  it("requires a project id", async () => {
    const result = await authorizeReadinessRequest(readers({ projectId: "  " }));
    expect(result).toEqual({ ok: false, status: 400, error: "project_id_required" });
  });

  it("returns 404 for a project that RLS does not expose", async () => {
    const result = await authorizeReadinessRequest(readers({ readProject: async () => null }));
    expect(result).toEqual({ ok: false, status: 404, error: "project_not_found" });
  });

  it("returns 403 when the user is not a member of the organization", async () => {
    const result = await authorizeReadinessRequest(readers({ readMembership: async () => null }));
    expect(result).toEqual({ ok: false, status: 403, error: "integration_readiness_forbidden" });
  });

  it("reads the membership using the authenticated user, never a client-supplied id", async () => {
    const input = readers();
    await authorizeReadinessRequest(input);
    expect(input.readMembership).toHaveBeenCalledWith("org-1", "user-1");
  });

  it("authorizes a real member and keeps the role", async () => {
    const result = await authorizeReadinessRequest(readers({ readMembership: async () => ({ role: "Viewer" }) }));
    expect(result).toEqual({ ok: true, organizationId: "org-1", role: "Viewer" });
  });
});
