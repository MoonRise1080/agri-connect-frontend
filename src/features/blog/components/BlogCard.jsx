import React from "react";

const BlogCard = ({ blog, onClick }) => {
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <article
      onClick={() => onClick(blog)}
      className="bg-surface rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group relative"
    >
      {/* Blog Image */}
      {blog.image_url && (
        <div className="h-48 overflow-hidden">
          <img
            src={blog.image_url}
            alt={blog.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      )}

      <div className="p-6">
        {/* Category Badge */}
        <div className="mb-3">
          <span
            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getCategoryColor(
              blog.category
            )}`}
          >
            <span className="mr-1">{getCategoryIcon(blog.category)}</span>
            {blog.category}
          </span>
        </div>

        {/* Title */}
        <h2 className="text-xl font-semibold text-gray-900 mb-3 group-hover:text-green-600 transition-colors line-clamp-2">
          {blog.title}
        </h2>

        {/* Description */}
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
          {blog.description}
        </p>

        {/* Meta */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center">
            <svg
              className="w-3 h-3 mr-1"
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
            {blog.blogger_name}
          </div>
          <div className="flex items-center">
            <svg
              className="w-3 h-3 mr-1"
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
            {formatDate(blog.created_at)}
          </div>
        </div>
      </div>
    </article>
  );
};

export default BlogCard;
