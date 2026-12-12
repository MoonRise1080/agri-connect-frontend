import apiClient from "@/lib/apiClient";

/** Laravel paginator: { data, current_page, last_page, ... } */
export async function getBlogs(params) {
  const { data } = await apiClient.get("/blogs", { params });
  return data;
}

export async function getBlog(id) {
  const { data } = await apiClient.get(`/blogs/${id}`);
  return data;
}

export async function getBlogCategories() {
  const { data } = await apiClient.get("/categories");
  return data;
}

export async function createBlog(formData) {
  const { data } = await apiClient.post("/blogs", formData);
  return data.data;
}

// Multipart uploads can't use PUT in PHP, so Laravel's _method override is used
export async function updateBlog(id, formData) {
  const { data } = await apiClient.post(`/blogs/${id}`, formData, {
    params: { _method: "PUT" },
  });
  return data.data;
}

export async function deleteBlog(id) {
  await apiClient.delete(`/blogs/${id}`);
}
