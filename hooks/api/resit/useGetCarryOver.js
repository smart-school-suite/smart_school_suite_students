import { useQuery } from "@tanstack/react-query";
import { getResitCarryOver } from "../../../services/resit";

export const useGetResitCarryOver = (studentId) => {
     return useQuery({
         queryKey:["carry-over", studentId],
         queryFn:() => getResitCarryOver(studentId),
         enabled:!!studentId
     })
}