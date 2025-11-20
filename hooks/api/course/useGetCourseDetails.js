import { useQuery } from "@tanstack/react-query";
import { getCourseDetails } from "../../../services/course";

export const useGetCourseDetails = (courseId) => {
     return useQuery({
         queryKey: ["course-details", courseId],
         queryFn:() => getCourseDetails(courseId),
         enabled:!!courseId
     })
}