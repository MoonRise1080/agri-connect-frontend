import apiClient from "@/lib/apiClient";

/** @returns {{ data: object[], pagination: object }} */
export async function getEquipment(params) {
  const { data } = await apiClient.get("/equipment", { params });
  return data;
}

export async function createEquipment(formData) {
  const { data } = await apiClient.post("/equipment", formData);
  return data.data;
}
