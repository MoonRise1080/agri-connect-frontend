import apiClient from "@/lib/apiClient";

export async function login(email, password) {
  const { data } = await apiClient.post("/login", { email, password });
  return data; // { token, user }
}

export async function register({ name, email, password }) {
  const { data } = await apiClient.post("/register", { name, email, password });
  return data;
}

export async function logout() {
  await apiClient.post("/logout");
}

/** Always resolves with the same message, whether or not the email has an account (BE-1.8). */
export async function forgotPassword(email) {
  const { data } = await apiClient.post("/forgot-password", { email });
  return data; // { success, message }
}

/** On success the user logs in again with the new password (decision Q9); older logins end (Q8). */
export async function resetPassword({ email, token, password, password_confirmation }) {
  const { data } = await apiClient.post("/reset-password", { email, token, password, password_confirmation });
  return data; // { success, message }
}
