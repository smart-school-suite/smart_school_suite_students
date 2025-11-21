import axiosInstance from "../axios/authAxios";

export const getAnnouncementLabels = async () => {
      const response = await axiosInstance.get("announcement-label");
      return response.data;
}