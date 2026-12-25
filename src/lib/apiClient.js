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
    // The backend needs a complete profile for this action (BE-1.4): go to the
    // completion page, then come back here (FE-1.2.4, decision FQ1).
    if (error.response?.status === 403 && error.response.data?.code === "PROFILE_INCOMPLETE") {
      const here = window.location.pathname + window.location.search;
      if (!window.location.pathname.startsWith("/profile/complete")) {
        window.location.assign(`/profile/complete?redirect=${encodeURIComponent(here)}`);
      }
    }
    // A suspended account (FE-5.6, decision MOD4) is logged out on any request: drop the
    // token and go to the login page, which shows the suspended notice. With no token there,
    // AuthProvider also disconnects Echo and wipes the chat keys/messages on startup.
    if (error.response?.status === 403 && error.response.data?.code === "ACCOUNT_SUSPENDED") {
      if (getToken()) {
        clearSession();
        const onNotice =
          window.location.pathname === "/login" &&
          new URLSearchParams(window.location.search).get("suspended") === "1";
        if (!onNotice) window.location.assign("/login?suspended=1");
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
