import axios from "axios";
import { API_BASE_URL } from "../constants/api/apiRoute";
import { secureStorage } from "../utils/securesStore";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL.PROD,
  withCredentials: true,
  withXSRFToken: true,
});

// 💡 Ensure this is above interceptor
const handleGetAuthCredentials = async () => {
  const apiKey = await secureStorage.getItem("API-KEY");
  const authToken = await secureStorage.getItem("AUTH-TOKEN");

  return {
    apiKey,
    authToken,
  };
};

axiosInstance.interceptors.request.use(
  async (config) => {
    const { apiKey, authToken } = await handleGetAuthCredentials();

    if (!config.headers) {
      config.headers = {};
    }

    if (apiKey) {
      config.headers["API-KEY"] = apiKey;
    }

    if (authToken) {
      config.headers["Authorization"] = `Bearer ${authToken}`;
    }

    config.headers["Content-Type"] = "application/json";
    config.headers["Accept"] = "application/json";

    return config;
  },
  (error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error),
);

export default axiosInstance;
