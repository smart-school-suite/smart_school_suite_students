import axios from "axios";
import { API_BASE_URL, API_TIMEOUT_MS } from "../constants/api";

// Client for unauthenticated requests (login, OTP, password reset).
// "Accept: application/json" makes the API answer errors as JSON with a message.
export default axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});
