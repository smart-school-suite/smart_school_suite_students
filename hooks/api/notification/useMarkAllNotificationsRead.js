import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markAllNotificationsRead } from "../../../services/notification";

/**
 * Marks everything read. The list updates at once (read_at set locally) and
 * is refetched afterwards; on failure the previous list comes back.
 */
export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });
      const previous = queryClient.getQueryData(["notifications"]);
      queryClient.setQueryData(["notifications"], (old) => {
        if (!old?.data) return old;
        const now = new Date().toISOString();
        const unread = Array.isArray(old.data.unread) ? old.data.unread : [];
        const read = Array.isArray(old.data.read) ? old.data.read : [];
        return { ...old, data: { unread: [], read: [...unread.map((n) => ({ ...n, read_at: now })), ...read] } };
      });
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["notifications"], context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
};
