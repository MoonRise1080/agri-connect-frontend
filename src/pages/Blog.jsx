import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import AddBlog from "../components/AddBlog.jsx";
import BlogCard from "../components/BlogCard.jsx";
import BlogDetailsModal from "../components/BlogDetails.jsx";

const Blog = () => {
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedBlog, setSelectedBlog] = useState(null);
  const [showAddBlog, setShowAddBlog] = useState(false);
  const [blogToEdit, setBlogToEdit] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [myBlogsOnly, setMyBlogsOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const base_url = import.meta.env.VITE_BASE_API;
  const API_BASE_URL = `${base_url}/api`;
  const userId = Number(localStorage.getItem("userId"));

  // Simplified fetch function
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

  // Initial load
  useEffect(() => {
    fetchBlogs();
    fetchCategories();
  }, []);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchBlogs(1, searchTerm, selectedCategory, myBlogsOnly);
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedCategory, myBlogsOnly]);

  // Event handlers - much simpler now
  const handleBlogClick = (blog) => {
    setSelectedBlog(blog);
  };

  const handleCloseBlogDetails = () => {
    setSelectedBlog(null);
  };

  const handleAddBlog = () => {
    setBlogToEdit(null);
    setShowAddBlog(true);
  };

  const handleEditBlog = (blog) => {
    setBlogToEdit(blog);
    setShowAddBlog(true);
    setSelectedBlog(null); // Close blog details when editing
  };

  const handleCloseAddBlog = () => {
    setShowAddBlog(false);
    setBlogToEdit(null);
  };

  // Refresh blogs and categories after any CRUD operation
  const refreshBlogs = () => {
    fetchBlogs(currentPage, searchTerm, selectedCategory, myBlogsOnly);
    fetchCategories(); // Also refresh categories to update counts
  };

  const handleBlogAdded = () => {
    refreshBlogs();
    handleCloseAddBlog();
  };

  // Handle blog deletion - refresh the list automatically
  const handleBlogDeleted = () => {
    refreshBlogs();
    setSelectedBlog(null); // Close the modal
  };

  const handlePageChange = (page) => {
    fetchBlogs(page, searchTerm, selectedCategory, myBlogsOnly);
    window.scrollTo(0, 0);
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
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Get the latest market trends, farming tips, policy updates, and
              agricultural news.
            </p>

            <div className="mt-8">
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
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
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
                placeholder="Search articles, topics, or authors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div className="lg:w-64">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.category} value={cat.category}>
                    {cat.category} ({cat.count})
                  </option>
                ))}
              </select>
            </div>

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
                My Blogs
              </label>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
              <p className="mt-4 text-gray-600">Loading articles...</p>
            </div>
          )}

          {/* Blog Grid - Always visible, no conditional rendering */}
          {!loading && blogs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {blogs.map((blog) => (
                <BlogCard key={blog.id} blog={blog} onClick={handleBlogClick} />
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

      {/* Modals - Clean separation */}
      <AddBlog
        isOpen={showAddBlog}
        onClose={handleCloseAddBlog}
        onBlogAdded={handleBlogAdded}
        blogToEdit={blogToEdit}
      />

      <BlogDetailsModal
        isOpen={!!selectedBlog}
        blog={selectedBlog}
        onClose={handleCloseBlogDetails}
        onEdit={handleEditBlog}
        onDeleted={handleBlogDeleted}
      />

      <Footer />
    </div>
  );
};

export default Blog;
