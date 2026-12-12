import apiClient from "@/lib/apiClient";

export async function getProfile() {
  const { data } = await apiClient.get("/profile");
  return data;
}

export async function updateProfile(fields) {
  const { data } = await apiClient.put("/profile/update", fields);
  return data.user;
}
