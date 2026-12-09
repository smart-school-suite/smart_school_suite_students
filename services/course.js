import axiosInstance from "../axios/authAxios";

export const getAllCourses = async (studentId) => {
     const response = await axiosInstance.get(`course/student/${encodeURIComponent(studentId)}`);
     return response.data;
}

export const getCoursesBySemester =  async (semesterId, studentId) => {
     const response = await axiosInstance.get(`course/semester/${encodeURIComponent(semesterId)}/student/${encodeURIComponent(studentId)}`);
     return response.data;
}

export const getCourseDetails = async (courseId) => {
      const  response = await axiosInstance.get(`course/${courseId}`);
      return response.data;
}