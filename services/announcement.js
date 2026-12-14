import axiosInstance from "../axios/authAxios";

export const getAnnouncementLabels = async () => {
  const response = await axiosInstance.get("announcement-label");
  return response.data;
};

// GET announcement/student/announcements: the announcements the signed-in
// student received (published and not expired), newest first. One row per
// recipient record: { id, announcement_id, seen_at, announcement: { ...,
// announcement_category, announcement_label } }.
export const getStudentAnnouncements = async () => {
  const response = await axiosInstance.get("announcement/student/announcements");
  return response.data;
};

// POST announcement/student/announcements/{id}/seen: marks it read for this
// student. Returns { id, announcement_id, seen_at }.
export const markAnnouncementSeen = async (announcementId) => {
  const response = await axiosInstance.post(
    `announcement/student/announcements/${encodeURIComponent(announcementId)}/seen`,
  );
  return response.data;
};
