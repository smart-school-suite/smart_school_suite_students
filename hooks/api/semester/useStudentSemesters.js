import { useQuery } from "@tanstack/react-query";
import { getStudentSemesters } from "../../../services/semester";

/** The signed-in student's semesters (raw API rows in data.data). */
export const useStudentSemesters = (studentId) =>
  useQuery({
    queryKey: ["semesters", "student", studentId],
    queryFn: getStudentSemesters,
    enabled: !!studentId,
  });
