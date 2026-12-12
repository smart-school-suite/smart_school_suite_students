import { useQuery } from "@tanstack/react-query";
import { getExamStandings } from "../../../services/results";

export const useGetExamStandings = (studentId, examId) => {
  return useQuery({
    queryKey: ["exam-standings", studentId, examId],
    queryFn: () => getExamStandings(studentId, examId),
    enabled: !!studentId && !!examId,
  });
};
