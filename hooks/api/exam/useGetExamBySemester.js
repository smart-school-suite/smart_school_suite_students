import { useQuery } from "@tanstack/react-query";
import { getExamBySemester } from "../../../services/exam";

export const useGetExamBySemester = (studentId, semesterId) => {
  return useQuery({
    queryKey: ["exams", studentId, "semester", semesterId],
    queryFn: () => getExamBySemester(studentId, semesterId),
    enabled: !!studentId && !!semesterId && semesterId !== "all",
  });
};
