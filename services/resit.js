import axiosInstance from "../axios/authAxios";

export const getAllResits = async (studentId) => {
     const response = await axiosInstance.get(`student-resit/student/${studentId}/resits`);
     return response.data;
}

export const getResitSemesterId = async (studentId, semesterId) => {
     const response = await axiosInstance.get(`student-resit/student/${studentId}/semester/${semesterId}/resits`);
     return response.data;
}

export const getResitCarryOver = async (studentId) => {
     const response = await axiosInstance.get(`student-resit/student/${studentId}/carry-overs`);
     return response.data;
}