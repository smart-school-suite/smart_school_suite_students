import axiosInstance from "../axios/authAxios";

export const getAllNotification = async () => {
   const response = await axiosInstance.get("student/notifications");
   return response.data;
}