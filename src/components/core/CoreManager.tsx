import { useEffect, useMemo, useState } from "react";
import { Building2, FolderKanban, Layers3, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Organization = {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
};

type Workspace = {
  id: string;
  organization_id: string;
  name: string;
  created_at: string;
};

type Project = {
  id: string;
  workspace_id: string;
  organization_id: string;
  name: string;
  created_at: string;
};

type CoreSnapshot = {
  organizations: Organization[];
  workspaces: Workspace[];
  projects: Project[];
};

export function CoreManager() {
  const [state, setState] = useState<CoreSnapshot>({
    organizations: [],
    workspaces: [],
    projects: [],
  });
  const [role, setRole] = useState<string>("—");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"organization" | "workspace" | "project">("organization");
  const [organizationId, setOrganizationId] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setError("Sessão inválida. Entre novamente para carregar o NINJA Core.");
      setLoading(false);
      return;
    }

    const userId = authData.user.id;

    const organizationsResult = await supabase
      .from("organizations")
      .select("id,name,owner_id,created_at")
      .order("created_at", { ascending: true });

    const workspacesResult = await supabase
      .from("workspaces")
      .select("id,organization_id,name,created_at")
      .order("created_at", { ascending: true });

    const projectsResult = await supabase
      .from("projects")
      .select("id,workspace_id,organization_id,name,created_at")
      .order("created_at", { ascending: true });

    const roleResult = await supabase
      .from("organization_members")
      .select("role")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();

    const firstError =
      organizationsResult.error ??
      workspacesResult.error ??
      projectsResult.error ??
      roleResult.error;

    if (firstError) {
      setError(firstError.message || "Não foi possível carregar o contexto do NINJA Core.");
      setLoading(false);
      return;
    }

    const organizations = (organizationsResult.data ?? []) as Organization[];
    const workspaces = (workspacesResult.data ?? []) as Workspace[];
    const projects = (projectsResult.data ?? []) as Project[];

    setState({ organizations, workspaces, projects });
    setOrganizationId((current) =>
      organizations.some((item) => item.id === current) ? current : (organizations[0]?.id ?? ""),
    );
    setWorkspaceId((current) =>
      workspaces.some((item) => item.id === current) ? current : (workspaces[0]?.id ?? ""),
    );
    setRole(String(roleResult.data?.role ?? "—"));
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const organization = useMemo(
    () => state.organizations.find((item) => item.id === organizationId) ?? state.organizations[0],
    [state.organizations, organizationId],
  );

  const workspaceOptions = useMemo(
    () =>
      state.workspaces.filter((item) =>
        organization ? item.organization_id === organization.id : true,
      ),
    [state.workspaces, organization],
  );

  useEffect(() => {
    if (!workspaceOptions.some((item) => item.id === workspaceId)) {
      setWorkspaceId(workspaceOptions[0]?.id ?? "");
    }
  }, [workspaceOptions, workspaceId]);

  const add = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setSaving(true);
    setError("");

    try {
      if (kind === "organization") {
        const { data, error: rpcError } = await supabase.rpc("create_ninja_organization", {
          p_name: trimmedName,
          p_workspace_name: "Command Workspace",
          p_project_name: "NINJA PROMAX",
        });

        if (rpcError) throw new Error(rpcError.message || "Não foi possível criar a organização.");

        const created = data as { organization_id?: string; workspace_id?: string; project_id?: string } | null;
        if (created?.organization_id) setOrganizationId(created.organization_id);
        if (created?.workspace_id) setWorkspaceId(created.workspace_id);
      }

      if (kind === "workspace") {
        if (!organization?.id) throw new Error("Selecione uma organização.");
        const { error: insertError } = await supabase
          .from("workspaces")
          .insert({ organization_id: organization.id, name: trimmedName });

        if (insertError) throw new Error(insertError.message || "Não foi possível criar o workspace.");
      }

      if (kind === "project") {
        const workspace = workspaceOptions.find((item) => item.id === workspaceId) ?? workspaceOptions[0];
        if (!organization?.id || !workspace?.id) throw new Error("Selecione organização e workspace.");

        const { error: insertError } = await supabase
          .from("projects")
          .insert({
            organization_id: organization.id,
            workspace_id: workspace.id,
            name: trimmedName,
          });

        if (insertError) throw new Error(insertError.message || "Não foi possível criar o projeto.");
      }

      setName("");
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  };

  const cards = [
    ["Organizations", state.organizations.length, Building2],
    ["Workspaces", state.workspaces.length, Layers3],
    ["Projects", state.projects.length, FolderKanban],
    ["Seu papel", role, ShieldCheck],
  ] as const;

  if (loading) {
    return (
      <section className="ninja-panel mt-6 rounded-xl p-6">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <RefreshCw size={16} className="animate-spin text-red-300" />
          Sincronizando o NINJA Core com o backend...
        </div>
      </section>
    );
  }

  return (
    <section className="mt-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, count, Icon]) => (
          <div key={label} className="ninja-panel rounded-xl p-5">
            <Icon size={19} className="text-red-300" />
            <p className="mt-4 text-2xl font-semibold">{count}</p>
            <p className="mt-1 text-xs uppercase tracking-[.14em] text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="ninja-panel mt-6 rounded-xl p-5">
        <div className="mb-5 grid gap-3 md:grid-cols-[1fr_1fr_1.5fr_auto]">
          <select
            value={kind}
            onChange={(event) =>
              setKind(event.target.value as "organization" | "workspace" | "project")
            }
            className="rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-2 text-sm"
          >
            <option value="organization">Organization</option>
            <option value="workspace">Workspace</option>
            <option value="project">Project</option>
          </select>

          {kind !== "organization" ? (
            <select
              value={organizationId}
              onChange={(event) => setOrganizationId(event.target.value)}
              className="rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-2 text-sm"
            >
              {state.organizations.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          ) : (
            <div className="rounded-lg border border-white/5 bg-white/[.02] px-3 py-2 text-sm text-slate-500">
              Bootstrap atômico
            </div>
          )}

          {kind === "project" ? (
            <select
              value={workspaceId}
              onChange={(event) => setWorkspaceId(event.target.value)}
              className="rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-2 text-sm"
            >
              {workspaceOptions.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          ) : (
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && void add()}
              placeholder={"Nome do " + kind}
              className="min-w-0 rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-2 text-sm outline-none focus:border-red-400/50"
            />
          )}

          {kind === "project" ? (
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && void add()}
              placeholder="Nome do projeto"
              className="min-w-0 rounded-lg border border-white/10 bg-[#0b0d12] px-3 py-2 text-sm outline-none focus:border-red-400/50"
            />
          ) : null}

          {kind === "project" ? (
            <button
              type="button"
              onClick={() => void add()}
              disabled={saving || !name.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              <Plus size={16} /> Criar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void add()}
              disabled={saving || !name.trim()}
              className="hidden rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold disabled:opacity-50 md:inline-flex md:items-center md:justify-center md:gap-2"
            >
              <Plus size={16} /> Criar
            </button>
          )}
        </div>

        {kind !== "project" ? (
          <div className="mb-5 md:hidden">
            <button
              type="button"
              onClick={() => void add()}
              disabled={saving || !name.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold disabled:opacity-50"
            >
              <Plus size={16} /> Criar
            </button>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-lg border border-red-500/25 bg-red-500/5 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-white/5 bg-white/[.02] p-4">
            <p className="font-mono text-[9px] tracking-[.18em] text-slate-600">ORGANIZAÇÃO ATIVA</p>
            <p className="mt-2 text-sm text-white">{organization?.name ?? "Nenhuma organização"}</p>
          </div>
          <div className="rounded-lg border border-white/5 bg-white/[.02] p-4">
            <p className="font-mono text-[9px] tracking-[.18em] text-slate-600">WORKSPACE ATIVO</p>
            <p className="mt-2 text-sm text-white">
              {workspaceOptions.find((item) => item.id === workspaceId)?.name ?? "Nenhum workspace"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-red-400/30 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Sincronizar agora
        </button>
      </div>
    </section>
  );
}
