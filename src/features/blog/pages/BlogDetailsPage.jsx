import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BlogFormDialog from "../components/BlogFormDialog";
import BlockUserButton from "@/features/moderation/components/BlockUserButton";
import ReportButton from "@/features/moderation/components/ReportButton";
import useBlockUser from "@/features/moderation/hooks/useBlockUser";
import { useAuth } from "@/context/authContext";
import { getErrorMessage } from "@/lib/apiClient";
import { articlePhotoProps } from "@/lib/listingPhotos";
import { getBlog, deleteBlog } from "../api";

const BlogDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  const { user } = useAuth();
  const userId = user?.id;

  // Blocking the author (FE-5.5): only a logged-in visitor who isn't the author; status from
  // GET /api/users/{id}/block (the control is hidden from guests and from the author).
  const canBlockAuthor = Boolean(userId) && blog?.user_id != null && blog.user_id !== userId;
  const authorBlock = useBlockUser(blog?.user_id, { enabled: canBlockAuthor });

  useEffect(() => {
    fetchBlogDetails();
  }, [id]);

  const fetchBlogDetails = async () => {
    try {
      setLoading(true);
      const data = await getBlog(id);
      setBlog(data.data || data);
    } catch (error) {
      console.error("Error fetching blog details:", error);
    } finally {
      setLoading(false);
    }
  };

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
      await deleteBlog(blog.id);

      alert("Blog deleted successfully!");
      navigate("/blog");
    } catch (error) {
      alert(getErrorMessage(error, "An error occurred while deleting the blog"));
    }
  };

  const handleEdit = () => {
    setShowEditModal(true);
  };

  const handleCloseEdit = () => {
    setShowEditModal(false);
  };

  const handleBlogUpdated = () => {
    fetchBlogDetails(); // Refresh blog details
    setShowEditModal(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            <p className="mt-4 text-gray-600">Loading article...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center py-12 bg-surface rounded-xl shadow-sm border border-gray-200">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <p className="text-gray-600 mb-4">Blog not found.</p>
            <button
              onClick={() => navigate("/blog")}
              className="text-green-600 hover:text-green-700 font-medium"
            >
              ← Back to Blogs
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isOwner = userId != null && blog.user_id === userId;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate("/blog")}
          className="flex items-center text-green-600 hover:text-green-700 mb-8 transition-colors font-medium"
        >
          <svg
            className="w-5 h-5 mr-2"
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
          Back to Blogs
        </button>

        {/* Blog Article */}
        <article className="bg-surface rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Featured Image */}
          {blog.image_url && (
            <div className="w-full h-64 md:h-96">
              <img
                {...articlePhotoProps(blog.image_url)}
                alt={blog.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-8">
            {/* Category Badge */}
            <div className="mb-6">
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
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
              {blog.title}
            </h1>

            {/* Meta Info */}
            <div className="flex flex-wrap items-center gap-6 text-sm text-gray-500 mb-8 pb-6 border-b border-gray-200">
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

            {/* Blog Content */}
            <div className="prose prose-lg max-w-none mb-8">
              <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {blog.description}
              </div>
            </div>

            {/* Report (FE-5.3) + block the author (FE-5.5): everyone except the author; guests get the login dialog for reports */}
            {!isOwner && (
              <div
                className={`flex flex-wrap items-center gap-3 border-t border-gray-200 pt-6 ${
                  canBlockAuthor ? "justify-between" : "justify-end"
                }`}
              >
                {canBlockAuthor && (
                  <BlockUserButton
                    name={blog.blogger_name}
                    blocked={authorBlock.blockedByMe}
                    onBlock={authorBlock.block}
                    onUnblock={authorBlock.unblock}
                  />
                )}
                <ReportButton reportableType="blog" reportableId={blog.id} />
              </div>
            )}

            {/* Action Buttons (Only for blog owner) */}
            {isOwner && (
              <div className="flex gap-3 pt-6 border-t border-gray-200">
                <button
                  onClick={() => handleEdit(blog)}
                  className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-brand-700 transition-colors font-medium"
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
                  className="flex items-center px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-danger-700 transition-colors font-medium"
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
        </article>
      </main>

      {/* Edit Blog Modal */}
      <BlogFormDialog
        isOpen={showEditModal}
        onClose={handleCloseEdit}
        onBlogAdded={handleBlogUpdated}
        blogToEdit={blog}
      />

      <Footer />
    </div>
  );
};

export default BlogDetails;
