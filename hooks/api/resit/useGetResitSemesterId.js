import { useQuery } from "@tanstack/react-query";
import { getResitSemesterId } from "../../../services/resit";

export const useGetResitSemesterId = (studentId, semesterId) => {
     return useQuery({
         queryKey:["semester-resits", semesterId],
         queryFn:() =>  getResitSemesterId(studentId, semesterId),
         enabled:!!semesterId
     })
}