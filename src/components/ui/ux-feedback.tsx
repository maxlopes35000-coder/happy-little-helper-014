import { toast } from "sonner";

export const uxFeedback = {
  success(message: string) { toast.success(message); },
  error(message: string) { toast.error(message); },
  info(message: string) { toast.info(message); },
  loading(message: string) { return toast.loading(message); },
  dismiss(id?: string | number) { toast.dismiss(id); },
};

export async function withUxFeedback<T>(promise: Promise<T>, messages: { loading: string; success: string; error: string }) {
  const id = uxFeedback.loading(messages.loading);
  try {
    const result = await promise;
    uxFeedback.dismiss(id);
    uxFeedback.success(messages.success);
    return result;
  } catch (error) {
    uxFeedback.dismiss(id);
    uxFeedback.error(error instanceof Error ? error.message : messages.error);
    throw error;
  }
}
