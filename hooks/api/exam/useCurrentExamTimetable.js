import { useQuery } from "@tanstack/react-query";
import { getCurrentExamTimetable } from "../../../services/exam";

/**
 * The exam timetable Home swaps in during the exam period. It is refreshed
 * when an exam timetable notification arrives (PushNotificationsBridge) and,
 * in case one was missed, every few minutes while Home is open.
 */
export const useCurrentExamTimetable = (studentId) =>
  useQuery({
    queryKey: ["exam-timetable", studentId, "current"],
    queryFn: () => getCurrentExamTimetable(studentId),
    enabled: !!studentId,
    refetchInterval: 5 * 60 * 1000,
  });
