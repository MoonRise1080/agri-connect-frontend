import apiClient from "@/lib/apiClient";

export async function getConsultations() {
  const { data } = await apiClient.get("/consultations");
  return Array.isArray(data) ? data : [];
}

export async function generateConsultation({ cropType, issueType, problemDescription }) {
  const { data } = await apiClient.post("/consultations/generate", {
    cropType,
    issueType,
    problemDescription,
  });
  return data;
}
