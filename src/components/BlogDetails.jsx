import React from "react";
import axios from "axios";

const BlogDetailsModal = ({ isOpen, blog, onClose, onEdit, onDeleted }) => {
  const userId = Number(localStorage.getItem("userId"));
  const base_url = import.meta.env.VITE_BASE_API;
  const API_BASE_URL = `${base_url}/api`;

  if (!isOpen || !blog) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case "Market Update":
        return "📈";
      case "Farming Tips":
        return "🌱";
      case "Policy Update":
        return "📋";
      case "Weather Update":
        return "🌤️";
      case "Disease Alert":
        return "🚨";
      default:
        return "📝";
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case "Market Update":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Farming Tips":
        return "bg-green-100 text-green-800 border-green-200";
      case "Policy Update":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "Weather Update":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "Disease Alert":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete this blog? This action cannot be undone."
      )
    )
      return;

    try {
      const token = localStorage.getItem("token");

      await axios.delete(`${API_BASE_URL}/blogs/${blog.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      alert("Blog deleted successfully!");
      onDeleted(); // refresh list + close modal
    } catch (error) {
      console.error("Error deleting blog:", error);
      alert(
        error.response?.data?.message ||
          "An error occurred while deleting the blog"
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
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
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <h2 className="text-lg font-semibold text-gray-900">
              Blog Details
            </h2>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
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

        {/* Modal Content */}
        <div className="p-6">
          {/* Category Badge */}
          <div className="mb-4">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getCategoryColor(
                blog.category
              )}`}
            >
              <span className="mr-1">{getCategoryIcon(blog.category)}</span>
              {blog.category}
            </span>
          </div>

          {/* Blog Title */}
          <h1 className="text-3xl font-bold text-gray-900 mb-6">
            {blog.title}
          </h1>

          {/* Meta Info */}
          <div className="flex items-center justify-between text-sm text-gray-500 mb-8 pb-6 border-b border-gray-200">
            <div className="flex items-center gap-6">
              <div className="flex items-center">
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span className="font-medium">By {blog.blogger_name}</span>
              </div>
              <div className="flex items-center">
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span>{formatDate(blog.created_at)}</span>
              </div>
            </div>
          </div>

          {/* Blog Image */}
          {blog.image_url && (
            <div className="mb-8">
              <img
                src={blog.image_url}
                alt={blog.title}
                className="w-full h-96 object-cover rounded-lg shadow-sm"
              />
            </div>
          )}

          {/* Blog Content */}
          <div className="prose prose-lg max-w-none mb-8">
            <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
              {blog.description}
            </div>
          </div>

          {/* Action Buttons (Only for blog owner) */}
          {blog.user_id === userId && (
            <div className="flex gap-3 pt-6 border-t border-gray-200">
              <button
                onClick={() => onEdit(blog)}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Edit Blog
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Delete Blog
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BlogDetailsModal;
