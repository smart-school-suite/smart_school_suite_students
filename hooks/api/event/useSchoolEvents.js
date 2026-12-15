import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getStudentSchoolEvent, getUpcomingSchoolEvents, toggleSchoolEventLike } from "../../../services/schoolEvent";

const eventsKey = (studentId) => ["events", "student", studentId];
const eventKey = (eventId) => ["events", "detail", eventId];

/** The signed-in student's current and upcoming events (raw API rows in data.data). */
export const useUpcomingSchoolEvents = (studentId) =>
  useQuery({
    queryKey: eventsKey(studentId),
    queryFn: getUpcomingSchoolEvents,
    enabled: !!studentId,
  });

/**
 * One event the student is invited to (raw API body in data.data). While it
 * loads, the copy from the upcoming list (Home) is shown, so the page opens
 * at once.
 */
export const useSchoolEvent = (eventId, studentId) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: eventKey(eventId),
    queryFn: () => getStudentSchoolEvent(eventId),
    enabled: !!eventId,
    placeholderData: () => {
      const list = queryClient.getQueryData(eventsKey(studentId));
      const row = Array.isArray(list?.data) ? list.data.find((e) => e?.event_id === eventId) : null;
      return row ? { data: row } : undefined;
    },
  });
};

/** A single event's cached body ({ data: event }) with `change` applied. */
const updateOne = (old, eventId, change) =>
  old?.data?.event_id === eventId ? { ...old, data: { ...old.data, ...change(old.data) } } : old;

const updateEvent = (old, eventId, change) =>
  old && Array.isArray(old.data)
    ? { ...old, data: old.data.map((e) => (e?.event_id === eventId ? { ...e, ...change(e) } : e)) }
    : old;

/**
 * Likes an event, or takes the like back. The heart and count change at once,
 * on Home and on the event's page; the server's answer then sets the real
 * count, and a failure puts them back.
 */
export const useToggleSchoolEventLike = (studentId) => {
  const queryClient = useQueryClient();
  const key = eventsKey(studentId);
  return useMutation({
    mutationFn: toggleSchoolEventLike,
    onMutate: async (eventId) => {
      const one = eventKey(eventId);
      await Promise.all([queryClient.cancelQueries({ queryKey: key }), queryClient.cancelQueries({ queryKey: one })]);
      const previous = queryClient.getQueryData(key);
      const previousOne = queryClient.getQueryData(one);
      const flip = (e) => ({
        is_liked: !e.is_liked,
        likes_count: Math.max(0, Number(e.likes_count ?? 0) + (e.is_liked ? -1 : 1)),
      });
      queryClient.setQueryData(key, (old) => updateEvent(old, eventId, flip));
      queryClient.setQueryData(one, (old) => updateOne(old, eventId, flip));
      return { previous, previousOne };
    },
    onSuccess: (response, eventId) => {
      const like = response?.data;
      if (!like) return;
      const real = () => ({ is_liked: Boolean(like.is_liked), likes_count: Number(like.likes_count ?? 0) });
      queryClient.setQueryData(key, (old) => updateEvent(old, eventId, real));
      queryClient.setQueryData(eventKey(eventId), (old) => updateOne(old, eventId, real));
    },
    onError: (_error, eventId, context) => {
      if (context?.previous !== undefined) queryClient.setQueryData(key, context.previous);
      if (context?.previousOne !== undefined) queryClient.setQueryData(eventKey(eventId), context.previousOne);
    },
  });
};
