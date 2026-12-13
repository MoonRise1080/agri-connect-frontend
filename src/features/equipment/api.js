import apiClient from "@/lib/apiClient";
import { listingPhotosFormData } from "@/lib/listingPhotos";

/** @returns {{ data: object[], pagination: object }} */
export async function getEquipment(params) {
  const { data } = await apiClient.get("/equipment", { params });
  return data;
}

export async function createEquipment(formData) {
  const { data } = await apiClient.post("/equipment", formData);
  return data.data;
}

/** One equipment listing (with `seller`, `is_owner`, `contact`; backend BE-2.1). */
export async function getEquipmentItem(id) {
  const { data } = await apiClient.get(`/equipment/${id}`);
  return data.data;
}

/** Up to 6 similar listings (backend BE-2.2). */
export async function getSimilarEquipment(id) {
  const { data } = await apiClient.get(`/equipment/${id}/similar`);
  return data.data;
}

/** Partial update of the details (no photos); returns the updated listing. */
export async function updateEquipment(id, fields) {
  const { data } = await apiClient.put(`/equipment/${id}`, fields);
  return data.data;
}

/**
 * Sets the photos: `keepUrls` (current photos to keep, in order) + `files` (new ones).
 * The result must have 1–5 photos (backend BE-2.4.4). Returns the updated listing.
 */
export async function updateEquipmentImages(id, keepUrls, files) {
  const { data } = await apiClient.post(`/equipment/${id}/images`, listingPhotosFormData(keepUrls, files));
  return data.data;
}

export async function deleteEquipment(id) {
  await apiClient.delete(`/equipment/${id}`);
}
