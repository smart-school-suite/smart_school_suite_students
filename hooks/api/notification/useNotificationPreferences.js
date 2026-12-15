import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getNotificationPreferences,
  sendTestNotification,
  updateNotificationPreferences,
} from "../../../services/notification";
import { applyPreferenceChanges } from "../../../utils/notificationPreferences";

const preferencesKey = (studentId) => ["notifications", "preferences", studentId];

/** The student's push preferences (raw API body; read with toPreferences). */
export const useNotificationPreferences = (studentId) =>
  useQuery({
    queryKey: preferencesKey(studentId),
    queryFn: getNotificationPreferences,
    enabled: !!studentId,
  });

/**
 * Changes preferences ({ push_enabled?, categories? }). The switch moves at
 * once; on failure it moves back, and on success the server's summary is kept.
 */
export const useUpdateNotificationPreferences = (studentId) => {
  const queryClient = useQueryClient();
  const key = preferencesKey(studentId);
  return useMutation({
    mutationFn: updateNotificationPreferences,
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (body) => applyPreferenceChanges(body, changes));
      return { previous };
    },
    onError: (_error, _changes, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (body) => {
      if (body?.data?.categories) queryClient.setQueryData(key, body);
    },
  });
};

export const useSendTestNotification = () => useMutation({ mutationFn: sendTestNotification });
