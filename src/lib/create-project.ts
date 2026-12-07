import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { setActiveProjectId } from "./ninja-data";

/**
 * Cria organização + espaço de trabalho + projeto em uma chamada (RPC oficial do onboarding)
 * e já deixa o projeto novo ativo. É o caminho único usado por qualquer tela sem projeto.
 */
export async function createProjectAndOpen(name: string): Promise<string> {
  const nome = name.trim() || "Meu primeiro projeto";
  const { error } = await supabase.rpc("create_ninja_organization", {
    p_name: nome,
    p_workspace_name: "Command Workspace",
    p_project_name: nome,
  });
  if (error) throw error;

  const { data, error: readError } = await supabase
    .from("projects")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (readError) throw readError;

  const id = data && typeof data.id === "string" ? data.id : "";
  if (!id) throw new Error("projeto_criado_sem_id");
  setActiveProjectId(id);
  return id;
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProjectAndOpen,
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });
}

export function createProjectErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (/projeto_criado_sem_id/.test(message)) return "O projeto foi criado, mas não apareceu na lista. Recarregue a página.";
  if (/permission denied|row-level security|42501/i.test(message)) return "Sua conta não tem permissão para criar projeto nesta organização.";
  if (/function .* does not exist|schema cache/i.test(message)) return "O banco ainda não tem a função de criação. Aplique as migrations pendentes.";
  return `Não foi possível criar o projeto: ${message.slice(0, 140) || "motivo não informado"}`;
}
