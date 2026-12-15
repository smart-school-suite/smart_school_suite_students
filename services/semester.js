import axiosInstance from "../axios/authAxios";

export const getSemesters = async () => {
  const response = await axiosInstance.get("semester");
  return response.data;
};

/** The signed-in student's own semesters, with status and course totals. */
export const getStudentSemesters = async () => {
  const response = await axiosInstance.get("school-semester/student/semesters");
  return response.data;
};
