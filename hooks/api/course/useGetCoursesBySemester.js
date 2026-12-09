import { useQuery } from "@tanstack/react-query";
import { getCoursesBySemester } from "../../../services/course";

export const useGetCoursesBySemester = (studentId, semesterId) => {
  return useQuery({
    queryKey: ["courses", studentId, "semester", semesterId],
    queryFn: () => getCoursesBySemester(semesterId, studentId),
    enabled: !!studentId && !!semesterId && semesterId !== "all",
  });
};
