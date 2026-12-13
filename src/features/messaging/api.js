import apiClient from "@/lib/apiClient";

/**
 * The seller's phone number for a listing (backend BE-2.3). `type`: "produce" | "equipment".
 * Needs a logged-in user with a complete profile; 20 an hour.
 * Resolves to "+8801…"; rejects with 404 (seller hides it), 422 (own listing) or 429.
 */
export async function revealPhone(type, id) {
  const { data } = await apiClient.get(`/listings/${type}/${id}/contact`);
  return data.phone;
}
