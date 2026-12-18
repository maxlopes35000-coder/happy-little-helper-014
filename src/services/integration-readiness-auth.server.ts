// Authorization rules for the integration readiness route, kept pure so every case can be tested
// without a database. The route injects the readers (user-scoped client → RLS still applies).
export type ReadinessAuthorization =
  | { ok: true; organizationId: string; role: string }
  | { ok: false; status: 400 | 403 | 404; error: string };

export type ReadinessReaders = {
  userId: string;
  projectId: string;
  readProject: (projectId: string) => Promise<{ organization_id: string } | null>;
  readMembership: (organizationId: string, userId: string) => Promise<{ role: string } | null>;
};

export async function authorizeReadinessRequest(input: ReadinessReaders): Promise<ReadinessAuthorization> {
  if (!input.projectId.trim()) return { ok: false, status: 400, error: "project_id_required" };

  const project = await input.readProject(input.projectId);
  if (!project) return { ok: false, status: 404, error: "project_not_found" };

  const membership = await input.readMembership(project.organization_id, input.userId);
  if (!membership) return { ok: false, status: 403, error: "integration_readiness_forbidden" };

  return { ok: true, organizationId: project.organization_id, role: membership.role };
}
