import apiClient from "@/lib/apiClient";

export async function getProfile() {
  const { data } = await apiClient.get("/profile");
  return data;
}

/** Partial update: send only the fields being changed. Division, district and upazila go together. */
export async function updateProfile(fields) {
  const { data } = await apiClient.put("/profile", fields);
  return data.user;
}

/** `{ complete, missing }` */
export async function getCompletion() {
  const { data } = await apiClient.get("/profile/completion");
  return data;
}

/** Uploads and replaces the avatar (the backend crops it to 400×400). Returns the updated user. */
export async function uploadAvatar(file) {
  const form = new FormData();
  form.append("avatar", file);
  const { data } = await apiClient.post("/profile/avatar", form);
  return data.user;
}

export async function removeAvatar() {
  const { data } = await apiClient.delete("/profile/avatar");
  return data.user;
}

/** Bangladesh divisions → districts → upazilas. Public and rarely changes. */
export async function getLocations() {
  const { data } = await apiClient.get("/locations");
  return data.data;
}
