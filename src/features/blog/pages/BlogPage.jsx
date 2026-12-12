import React, { useState, useEffect } from "react";

import { useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import BlogFormDialog from "../components/BlogFormDialog";


const Blog = () => {
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAddBlog, setShowAddBlog] = useState(false);
  const [blogToEdit, setBlogToEdit] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [myBlogsOnly, setMyBlogsOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const navigate = useNavigate();

  const base_url = import.meta.env.VITE_BASE_API;
  const API_BASE_URL = `${base_url}/api`;
  const userId = Number(localStorage.getItem("userId"));


  // Fetch functions

  const fetchBlogs = async (
    page = 1,
    search = "",
    category = "all",
    myBlogs = false
  ) => {
    try {
      setLoading(true);
      let url = `${API_BASE_URL}/blogs?page=${page}&per_page=6`;

      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (category !== "all")
        url += `&category=${encodeURIComponent(category)}`;
      if (myBlogs) url += `&user_id=${userId}`;

      const response = await fetch(url);
      const data = await response.json();

      setBlogs(data.data || []);
      setCurrentPage(data.current_page || 1);
      setTotalPages(data.last_page || 1);
    } catch (error) {
      console.error("Error fetching blogs:", error);
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/categories`);
      const data = await response.json();
      setCategories(data || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };


  // Effects

  useEffect(() => {
    fetchBlogs();
    fetchCategories();
  }, []);


  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchBlogs(1, searchTerm, selectedCategory, myBlogsOnly);
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedCategory, myBlogsOnly]);


  // Event handlers
  const handleBlogClick = (blogId) => {
    navigate(`/blog/${blogId}`);

  };

  const handleAddBlog = () => {
    setBlogToEdit(null);
    setShowAddBlog(true);
  };


  const handleCloseAddBlog = () => {
    setShowAddBlog(false);
    setBlogToEdit(null);
  };

  const refreshBlogs = () => {
    fetchBlogs(currentPage, searchTerm, selectedCategory, myBlogsOnly);
    fetchCategories();

  };

  const handleBlogAdded = () => {
    refreshBlogs();
    handleCloseAddBlog();
  };


  const handlePageChange = (page) => {
    fetchBlogs(page, searchTerm, selectedCategory, myBlogsOnly);
    window.scrollTo(0, 0);
  };


  // Utility functions
  const getCategoryColor = (category) => {
    const colors = {
      "Market Update": "bg-blue-100 text-blue-800",
      "Farming Tips": "bg-green-100 text-green-800",
      "Policy Update": "bg-purple-100 text-purple-800",
      "Weather Update": "bg-yellow-100 text-yellow-800",
      "Disease Alert": "bg-red-100 text-red-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };


  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 bg-gradient-to-br from-blue-50 to-green-50">
        <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <span className="mr-2">📰</span>
              Agricultural Blog & Updates
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6">
              Stay Informed with{" "}
              <span className="text-green-600">Latest Insights</span>
            </h1>

            <p className="text-lg text-gray-600 max-w-3xl mx-auto mb-8">
              Get the latest market trends, farming tips, policy updates, and
              agricultural news.
            </p>
            <button
              onClick={handleAddBlog}
              className="inline-flex items-center bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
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
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Write New Article
            </button>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400"

                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}

                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search articles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"

              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.category} value={cat.category}>
                    {cat.category} ({cat.count})
                  </option>
                ))}
              </select>


              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="myBlogs"
                  checked={myBlogsOnly}
                  onChange={() => setMyBlogsOnly(!myBlogsOnly)}
                  className="h-4 w-4 text-green-600 border-gray-300 rounded"
                />
                <label
                  htmlFor="myBlogs"
                  className="text-gray-700 text-sm font-medium"
                >
                  My Blogs Only
                </label>
              </div>

            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
              <p className="mt-4 text-gray-600">Loading articles...</p>
            </div>
          )}


          {/* Blog Grid */}
          {!loading && blogs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {blogs.map((blog) => (
                <article
                  key={blog.id}
                  onClick={() => handleBlogClick(blog.id)}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
                >
                  {blog.image_url && (
                    <img
                      src={blog.image_url}
                      alt={blog.title}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  <div className="p-6">
                    <div className="mb-3">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(
                          blog.category
                        )}`}
                      >
                        {blog.category}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2">
                      {blog.title}
                    </h3>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {blog.description}
                    </p>
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <span>By {blog.blogger_name}</span>
                      <span>{formatDate(blog.created_at)}</span>
                    </div>
                  </div>
                </article>

              ))}
            </div>
          )}

          {/* No Results */}
          {!loading && blogs.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-200">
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
              <p className="text-gray-600">
                No articles found matching your criteria.
              </p>
            </div>
          )}

          {/* Pagination */}
          {!loading && blogs.length > 0 && totalPages > 1 && (
            <div className="flex justify-center">
              <nav className="flex items-center space-x-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page =
                    Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`px-3 py-2 text-sm font-medium rounded-md border ${
                        currentPage === page
                          ? "text-white bg-green-600 border-green-600"
                          : "text-gray-500 bg-white border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          )}
        </div>
      </main>


      {/* Add/Edit Blog Modal */}

      <BlogFormDialog
        isOpen={showAddBlog}
        onClose={handleCloseAddBlog}
        onBlogAdded={handleBlogAdded}
        blogToEdit={blogToEdit}
      />


      <Footer />
    </div>
  );
};

export default Blog;
