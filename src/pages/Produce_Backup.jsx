import { useState, useEffect, useCallback } from "react";
import { Search, Grid3X3, List, Plus } from "lucide-react";
import Button from "../components/Button";
import InputField from "../components/Button";
import Snackbar from "../components/Snackbar";
import Navbar from "../components/Navbar";
import ProduceCard from "../components/ProductCard";
import StatusDropdown from "../components/StatusDropdown";

export default function Produce() {
  const categoryOptions = ["vegetables", "grains", "fruits", "leafy-greens"];
  const [produces, setProduces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [viewMode, setViewMode] = useState("grid");
  const [filters, setFilters] = useState({
    category: "all",
    search: "",
    page: 1,
    limit: viewMode === "grid" ? 12 : 10,
  });

  const [snackbar, setSnackbar] = useState({
    show: false,
    header: "",
    message: "",
  });
  const showSnackbar = (header, message) => {
    setSnackbar({
      show: true,
      header,
      message,
    });
  };

  const hideSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, show: false }));
  };

  const fetchProduces = useCallback(
    async (reset = false) => {
      if (loading) return;

      setLoading(true);
      try {
        const queryParams = new URLSearchParams({
          page: reset ? "1" : filters.page?.toString() || "1",
          limit: filters.limit?.toString() || "12",
          ...(filters.category &&
            filters.category !== "all" && { category: filters.category }),
          ...(filters.search && { search: filters.search }),
        });

        const response = await fetch(
          `https://rickandmortyapi.com/api/character/${queryParams}`
        );
        const data = await response.json();

        if (reset) {
          setProduces(data.items);
          setFilters((prev) => ({ ...prev, page: 1 }));
        } else {
          setProduces((prev) => [...prev, ...data.items]);
        }

        setHasMore(data.hasMore);
      } catch (error) {
        console.error("Error fetching produces:", error);
        showSnackbar("Error", "Failed to load produces. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [filters, loading]
  );

  useEffect(() => {
    fetchProduces(true);
  }, [filters.category, filters.search, filters.limit]);

  const handleSearch = (search) => {
    setFilters((prev) => ({ ...prev, search, page: 1 }));
  };

  const handleCategoryChange = (category) => {
    setFilters((prev) => ({
      ...prev,
      category,
      page: 1,
    }));
  };

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setFilters((prev) => ({
      ...prev,
      limit: mode === "grid" ? 12 : 10,
      page: 1,
    }));
  };

  const loadMore = () => {
    if (!loading && hasMore) {
      setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }));
      fetchProduces();
    }
  };

  const handleContactFarmer = (produce) => {
    showSnackbar(
      "Contact Farmer",
      `Contacting ${produce.farmer.name} about ${produce.name}`
    );
  };

  // Infinite scroll
  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + document.documentElement.scrollTop >=
        document.documentElement.offsetHeight - 1000
      ) {
        loadMore();
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loading, hasMore]);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Fresh Produce Market
              </h1>
              <p className="text-gray-600 mt-1">
                Connect directly with farmers for the freshest produce
              </p>
            </div>
            <Button className="self-start lg:self-auto bg-gray-900 hover:bg-gray-800 text-white px-6 py-2.5">
              <Plus className="w-4 h-4 mr-2" />
              List Your Produce
            </Button>
          </div>
        </div>
      </header>

      {/* Search and Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex-1 max-w-2xl">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <InputField
                label="Search produce, farmer, or location..."
                type="text"
                name="search"
                value={filters.search || ""}
                onChange={(e) => handleSearch(e.target.value)}
                icon={Search}
                className="pl-10 py-3 text-base border-gray-300 focus:border-gray-400 focus:ring-gray-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <StatusDropdown
              selectedStatus={
                filters.category === "all" ? "" : filters.category
              }
              onStatusChange={(category) =>
                handleCategoryChange(category || "all")
              }
              options={categoryOptions}
              includeAllOption={true}
            />

            <div className="flex items-center gap-2 border border-gray-300 rounded-md p-1">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => handleViewModeChange("grid")}
                className="px-2 py-1.5"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => handleViewModeChange("list")}
                className="px-2 py-1.5"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Results count */}
        <div className="mt-4">
          <p className="text-gray-600">Showing {produces.length} results</p>
        </div>
      </div>

      {/* Products Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div
          className={`grid gap-6 ${
            viewMode === "grid"
              ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
              : "grid-cols-1"
          }`}
        >
          {produces.map((produce) => (
            <ProduceCard
              key={produce.id}
              produce={produce}
              onContactFarmer={handleContactFarmer}
            />
          ))}
        </div>

        {loading && (
          <div className="flex justify-center mt-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        )}

        {!hasMore && produces.length > 0 && (
          <div className="text-center mt-8">
            <p className="text-gray-600">No more produces to load</p>
          </div>
        )}

        {produces.length === 0 && !loading && (
          <div className="text-center mt-12">
            <p className="text-gray-600 text-lg">
              No produces found matching your criteria
            </p>
          </div>
        )}
        <Snackbar
          show={snackbar.show}
          onClose={hideSnackbar}
          header={snackbar.header}
          message={snackbar.message}
        />
      </main>
    </div>
  );
}
