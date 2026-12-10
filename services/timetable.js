import axiosInstance from "../axios/authAxios";

/**
 * GET semester-timetable/student/{studentId}/current:
 * { status, school_semester, timetable } (see StudentTimetable in the API).
 */
export const getStudentTimetable = async (studentId) => {
  const response = await axiosInstance.get(`semester-timetable/student/${encodeURIComponent(studentId)}/current`);
  return response.data;
};
