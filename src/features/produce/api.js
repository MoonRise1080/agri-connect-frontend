import apiClient from "@/lib/apiClient";

/** @returns {{ data: object[], pagination: object }} */
export async function getProduces(params) {
  const { data } = await apiClient.get("/produces", { params });
  return data;
}

export async function createProduce(formData) {
  const { data } = await apiClient.post("/produces", formData);
  return data.data;
}
