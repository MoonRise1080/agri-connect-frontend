import axios from "axios";
import { getToken, clearSession } from "./session";

/**
 * The single HTTP client for the AgriConnect API.
 * Feature code calls it through its own api.js (e.g. features/produce/api.js).
 */
const apiClient = axios.create({
  baseURL: `${import.meta.env.VITE_BASE_API}/api`,
  headers: { Accept: "application/json" },
});

// Attach the login token to every request
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// An expired or invalid token: clear it and send the user to login,
// then bring them back to where they were.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      clearSession();
      const here = window.location.pathname + window.location.search;
      if (!window.location.pathname.startsWith("/login")) {
        window.location.assign(`/login?redirect=${encodeURIComponent(here)}`);
      }
    }
    return Promise.reject(error);
  }
);

/** Best readable message from an API error. */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return error?.response?.data?.error || error?.response?.data?.message || fallback;
}

export default apiClient;
