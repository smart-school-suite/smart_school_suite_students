import { useQuery } from "@tanstack/react-query";
import { getStudentElections } from "../../../services/election";

/** The signed-in student's elections (raw API rows in data.data). */
export const useStudentElections = (studentId) =>
  useQuery({
    queryKey: ["elections", "student", studentId],
    queryFn: getStudentElections,
    enabled: !!studentId,
  });
