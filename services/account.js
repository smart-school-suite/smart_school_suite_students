import axiosInstance from "../axios/authAxios";

/**
 * Changes the signed-in student's password. The API signs out the student's
 * other devices; this one stays signed in.
 */
export const changePassword = async ({ current_password, new_password }) => {
  const response = await axiosInstance.post("auth/student/password/change", { current_password, new_password });
  return response.data;
};
