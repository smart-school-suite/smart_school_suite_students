import axiosInstance from "../axios/authAxios";

/** One page of the published materials of a course; `meta` has the pages. */
export const getMaterials = async ({ courseId, search, page = 1 }) => {
  const response = await axiosInstance.get("course/student/materials", {
    params: { course_id: courseId, search: search || undefined, page, per_page: 20 },
  });
  return response.data;
};

/** A link to the file that works for a few minutes. Ask for it when needed; never keep it. */
export const getMaterialLink = async (id) => {
  const response = await axiosInstance.post(`course/student/materials/${encodeURIComponent(id)}/download`);
  return response.data?.data;
};
