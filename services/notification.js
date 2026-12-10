import axiosInstance from "../axios/authAxios";

export const getAllNotification = async () => {
   const response = await axiosInstance.get("student/notifications");
   return response.data;
}

/** POST student/notification/read: marks every unread notification as read. */
export const markAllNotificationsRead = async () => {
   const response = await axiosInstance.post("student/notification/read");
   return response.data;
}
