import axiosInstance from "../axios/authAxios";
export const getProfileDetails = async (studentId) => {
     const response = await axiosInstance.get(`student/${encodeURIComponent(studentId)}/profile`);
     return response.data;
}

/**
 * PATCH auth/student/profile: the signed-in student changes their own
 * username and/or phone (nothing else is accepted). Answers the same shape
 * as GET auth/student/me.
 */
export const updateMyProfile = async (changes) => {
     const response = await axiosInstance.patch("auth/student/profile", changes);
     return response.data;
}
