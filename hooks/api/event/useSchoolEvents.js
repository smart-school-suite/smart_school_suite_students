import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getUpcomingSchoolEvents, toggleSchoolEventLike } from "../../../services/schoolEvent";

const eventsKey = (studentId) => ["events", "student", studentId];

/** The signed-in student's current and upcoming events (raw API rows in data.data). */
export const useUpcomingSchoolEvents = (studentId) =>
  useQuery({
    queryKey: eventsKey(studentId),
    queryFn: getUpcomingSchoolEvents,
    enabled: !!studentId,
  });

const updateEvent = (old, eventId, change) =>
  old && Array.isArray(old.data)
    ? { ...old, data: old.data.map((e) => (e?.event_id === eventId ? { ...e, ...change(e) } : e)) }
    : old;

/**
 * Likes an event, or takes the like back. The heart and count change at once;
 * the server's answer then sets the real count, and a failure puts them back.
 */
export const useToggleSchoolEventLike = (studentId) => {
  const queryClient = useQueryClient();
  const key = eventsKey(studentId);
  return useMutation({
    mutationFn: toggleSchoolEventLike,
    onMutate: async (eventId) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (old) =>
        updateEvent(old, eventId, (e) => ({
          is_liked: !e.is_liked,
          likes_count: Math.max(0, Number(e.likes_count ?? 0) + (e.is_liked ? -1 : 1)),
        })),
      );
      return { previous };
    },
    onSuccess: (response, eventId) => {
      const like = response?.data;
      if (!like) return;
      queryClient.setQueryData(key, (old) =>
        updateEvent(old, eventId, () => ({ is_liked: Boolean(like.is_liked), likes_count: Number(like.likes_count ?? 0) })),
      );
    },
    onError: (_error, _eventId, context) => {
      if (context?.previous !== undefined) queryClient.setQueryData(key, context.previous);
    },
  });
};
