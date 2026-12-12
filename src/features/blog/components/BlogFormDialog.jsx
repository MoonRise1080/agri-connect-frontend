import React, { useState, useEffect } from "react";
import axios from "axios";

const BlogFormDialog = ({ isOpen, onClose, onBlogAdded, blogToEdit }) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    image: null,
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const base_url = import.meta.env.VITE_BASE_API;
  const categories = [
    "Market Update",
    "Farming Tips",
    "Policy Update",
    "Weather Update",
    "Disease Alert",
  ];

  // Reset form when modal opens/closes or when editing
  useEffect(() => {
    if (isOpen) {
      if (blogToEdit) {
        // Pre-fill for editing
        setFormData({
          title: blogToEdit.title || "",
          description: blogToEdit.description || "",
          category: blogToEdit.category || "",
          image: null,
        });
        setImagePreview(blogToEdit.image_url || null);
      } else {
        // Reset for new blog
        resetForm();
      }
    }
  }, [isOpen, blogToEdit]);

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      category: "",
      image: null,
    });
    setImagePreview(null);
    setErrors({});
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear specific error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2048 * 1024) {
      setErrors((prev) => ({
        ...prev,
        image: "Image size should be less than 2MB",
      }));
      return;
    }

    setFormData((prev) => ({ ...prev, image: file }));
    setImagePreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, image: "" }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.length > 255) {
      newErrors.title = "Title must be less than 255 characters";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    } else if (formData.description.length < 10) {
      newErrors.description = "Description must be at least 10 characters long";
    }

    if (!formData.category) {
      newErrors.category = "Please select a category";
    }

    // Image required only for new blogs
    if (!blogToEdit && !formData.image) {
      newErrors.image = "Please select an image";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();

      // Only append non-empty values
      if (formData.title) formDataToSend.append("title", formData.title);
      if (formData.description)
        formDataToSend.append("description", formData.description);
      if (formData.category)
        formDataToSend.append("category", formData.category);
      if (formData.image) formDataToSend.append("image", formData.image);

      const token = localStorage.getItem("token");
      const headers = {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`,
      };

      let response;
      if (blogToEdit) {
        // Update existing blog
        response = await axios.post(
          `${base_url}/api/blogs/${blogToEdit.id}?_method=PUT`,
          formDataToSend,
          { headers }
        );
        alert("Blog updated successfully!");
      } else {
        // Create new blog
        response = await axios.post(`${base_url}/api/blogs`, formDataToSend, {
          headers,
        });
        alert("Blog created successfully!");
      }

      // Success - clean up and close
      resetForm();
      onBlogAdded?.(response.data.data);
    } catch (error) {
      console.error("Error saving blog:", error);

      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else {
        alert(
          error.response?.data?.message ||
            "Failed to save blog. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      resetForm();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {blogToEdit ? "Edit Blog Post" : "Create New Blog Post"}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {blogToEdit
                ? "Update your blog details below"
                : "Share your agricultural insights with the community"}
            </p>
          </div>
          <button
            onClick={handleClose}
            disabled={loading}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Blog Title *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="Enter an engaging title for your blog post"
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors ${
                errors.title ? "border-red-300" : "border-gray-300"
              }`}
              disabled={loading}
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600">{errors.title}</p>
            )}
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="category"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Category *
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors ${
                errors.category ? "border-red-300" : "border-gray-300"
              }`}
              disabled={loading}
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-sm text-red-600">{errors.category}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Blog Content *
            </label>
            <textarea
              id="description"
              name="description"
              rows="6"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Write your blog content here..."
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-vertical transition-colors ${
                errors.description ? "border-red-300" : "border-gray-300"
              }`}
              disabled={loading}
            />
            <div className="flex justify-between items-center mt-1">
              {errors.description && (
                <p className="text-sm text-red-600">{errors.description}</p>
              )}
              <p className="text-xs text-gray-500 ml-auto">
                {formData.description.length} characters (minimum 10 required)
              </p>
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label
              htmlFor="image"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              {blogToEdit ? "Update Image (Optional)" : "Featured Image *"}
            </label>
            <div className="space-y-4">
              <input
                type="file"
                id="image"
                name="image"
                accept="image/jpeg,image/png,image/jpg,image/webp"
                onChange={handleImageChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors ${
                  errors.image ? "border-red-300" : "border-gray-300"
                }`}
                disabled={loading}
              />
              {errors.image && (
                <p className="text-sm text-red-600">{errors.image}</p>
              )}
              <p className="text-xs text-gray-500">
                Supported formats: JPEG, PNG, JPG, WebP. Maximum size: 2MB
              </p>

              {/* Image Preview */}
              {imagePreview && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Image Preview:
                  </p>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="max-w-full h-40 object-cover rounded-lg mx-auto"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-3 h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  {blogToEdit ? "Updating..." : "Creating..."}
                </>
              ) : blogToEdit ? (
                "Update Blog Post"
              ) : (
                "Publish Blog Post"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BlogFormDialog;
