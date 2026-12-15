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

// GET school-event/student/events/{id} (EventService::getStudentEventDetails):
// one event the student is invited to, in the same shape as an item of the
// upcoming list. Past events are included; drafts and other students' events
// answer 404.
export const getStudentSchoolEvent = async (eventId) => {
  const response = await axiosInstance.get(`school-event/student/events/${encodeURIComponent(eventId)}`);
  return response.data;
};
