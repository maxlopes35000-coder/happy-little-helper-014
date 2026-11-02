import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { parsePreferences, type Preferences } from "@/services/notifications";

export const notificationPrefsKey = (projectId?: string) => ["notification-preferences", projectId] as const;

/** The signed-in person's notification choices for this project (RLS returns only their own rows). */
export function useNotificationPreferences(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: notificationPrefsKey(projectId),
    staleTime: 60_000,
    queryFn: async (): Promise<Preferences> => {
      const { data, error } = await supabase.from("notification_preferences").select("category, panel, min_severity").eq("project_id", projectId!);
      if (error) throw error;
      return parsePreferences(data ?? []);
    },
  });
}
