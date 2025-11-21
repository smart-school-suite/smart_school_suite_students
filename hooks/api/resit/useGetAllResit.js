import { useQuery } from "@tanstack/react-query";
import { getAllResits } from "../../../services/resit";

export const useGetAllResit = (studentId) => {
  return useQuery({
    queryKey: ["resits", studentId],
    queryFn: () => getAllResits(studentId),
    enabled: !!studentId,
  });
};
