import apiClient from "@/lib/apiClient";
import { listingPhotosFormData } from "@/lib/listingPhotos";

/** @returns {{ data: object[], pagination: object }} */
export async function getProduces(params) {
  const { data } = await apiClient.get("/produces", { params });
  return data;
}

export async function createProduce(formData) {
  const { data } = await apiClient.post("/produces", formData);
  return data.data;
}

/** One produce listing (with `seller`, `is_owner`, `contact`; backend BE-2.1). */
export async function getProduce(id) {
  const { data } = await apiClient.get(`/produces/${id}`);
  return data.data;
}

/** Up to 6 similar listings (backend BE-2.2). */
export async function getSimilarProduce(id) {
  const { data } = await apiClient.get(`/produces/${id}/similar`);
  return data.data;
}

/** Partial update of the details (no photos); returns the updated listing. */
export async function updateProduce(id, fields) {
  const { data } = await apiClient.put(`/produces/${id}`, fields);
  return data.data;
}

/**
 * Sets the photos: `keepUrls` (current photos to keep, in order) + `files` (new ones).
 * The result must have 1–5 photos. Returns the updated listing.
 */
export async function updateProduceImages(id, keepUrls, files) {
  const { data } = await apiClient.post(`/produces/${id}/images`, listingPhotosFormData(keepUrls, files));
  return data.data;
}

export async function deleteProduce(id) {
  await apiClient.delete(`/produces/${id}`);
}
