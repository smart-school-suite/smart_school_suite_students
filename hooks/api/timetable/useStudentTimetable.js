import { useQuery } from "@tanstack/react-query";
import { getStudentTimetable } from "../../../services/timetable";

/** The semester the student follows and its weekly timetable. */
export const useStudentTimetable = (studentId) =>
  useQuery({
    queryKey: ["timetable", studentId, "current"],
    queryFn: () => getStudentTimetable(studentId),
    enabled: !!studentId,
  });
