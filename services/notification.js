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

/** GET student/notification-preferences: { push_enabled, branch_default, categories: [{ category, enabled }] }. */
export const getNotificationPreferences = async () => {
   const response = await axiosInstance.get("student/notification-preferences");
   return response.data;
}

/** PUT student/notification-preferences with { push_enabled?, categories?: { [category]: bool } }; answers the new summary. */
export const updateNotificationPreferences = async (changes) => {
   const response = await axiosInstance.put("student/notification-preferences", changes);
   return response.data;
}

/** POST student/notifications/test: sends the student a test notification (rate limited). */
export const sendTestNotification = async () => {
   const response = await axiosInstance.post("student/notifications/test");
   return response.data;
}

/**
 * POST student/notifications/mark-read { ids }: the notifications the student
 * has seen. An API without that route marks them one by one instead.
 */
export const markNotificationsRead = async (ids) => {
   try {
      const response = await axiosInstance.post("student/notifications/mark-read", { ids });
      return response.data;
   } catch (error) {
      const status = error?.response?.status;
      if (status !== 404 && status !== 405) throw error;
      await Promise.all(ids.map((id) => axiosInstance.post(`student/notification/${encodeURIComponent(id)}/read`).catch(() => null)));
      return null;
   }
}
