import axios from "axios";
import { API_BASE_URL } from "../constants/api/apiRoute";
export default axios.create({
  baseURL: API_BASE_URL.PROD,
  withCredentials: true,
});
