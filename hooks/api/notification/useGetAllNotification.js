import { useQuery } from "@tanstack/react-query";
import { getAllNotification } from "../../../services/notification";

export const useGetAllNotifications = () => {
     return useQuery({
         queryKey:["notifications"],
         queryFn:() => getAllNotification(),
     })
}