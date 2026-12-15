import { useQuery } from "@tanstack/react-query";
import { getResitTimetable } from "../../../services/exam";

/** The resit papers the student writes; kept under "exam-timetable" so timetable pushes refresh it. */
export const useGetResitTimetable = (studentId, resitExamId) => {
  return useQuery({
    queryKey: ["exam-timetable", studentId, "resit", resitExamId],
    queryFn: () => getResitTimetable(studentId, resitExamId),
    enabled: !!studentId && !!resitExamId,
  });
};
