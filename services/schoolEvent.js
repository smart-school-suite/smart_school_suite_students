import axiosInstance from "../axios/authAxios";

// GET school-event/student/event-upcoming (EventService::getStudentUpcomingEvents):
// the events the signed-in student is invited to that have not ended yet,
// soonest first, with their pictures (object keys), likes and is_liked.
export const getUpcomingSchoolEvents = async () => {
  const response = await axiosInstance.get("school-event/student/event-upcoming");
  return response.data;
};

// POST school-event/{id}/like: likes the event, or takes the like back if the
// student already liked it. Returns { event_id, likes_count, is_liked }.
export const toggleSchoolEventLike = async (eventId) => {
  const response = await axiosInstance.post(`school-event/${encodeURIComponent(eventId)}/like`);
  return response.data;
};
