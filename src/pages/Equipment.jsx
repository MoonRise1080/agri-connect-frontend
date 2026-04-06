import { useState, useEffect, useCallback } from "react";
import { Search, Grid3X3, List } from "lucide-react";
import { Dialog } from "radix-ui";
import Button from "../components/Button";
import Snackbar from "../components/Snackbar";
import Navbar from "../components/Navbar";
import EquipmentCard from "../components/EquipmentCard";
import StatusDropdown from "../components/StatusDropdown";
import ListEquipmentDialog from "./ListEquipmentDialog";
import SearchBar from "../components/SearchBar";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";

export default function Equipment() {
  const categoryOptions = [
    "tractor",
    "harvester",
    "tillage",
    "seeding",
    "irrigation",
  ];
  const [equipments, setEquipments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [viewMode, setViewMode] = useState("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const base_url = import.meta.env.VITE_BASE_API;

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

  const fetchEquipments = useCallback(
    async (reset = false) => {
      if (loading) return;

      setLoading(true);
      try {
        const pageToFetch = reset ? 1 : filters.page;

        const response = await axios.get(`${base_url}/api/equipment/`, {
          params: {
            page: pageToFetch,
            limit: filters.limit,
            ...(filters.category !== "all" && { category: filters.category }),
            ...(filters.search && { search: filters.search }),
          },
        });

        const equipmentsData = Array.isArray(response.data.data)
          ? response.data.data
          : [];

        if (reset) {
          setEquipments(equipmentsData);
          setFilters((prev) => ({ ...prev, page: 2 })); // next page for future pagination
        } else {
          setEquipments((prev) => [...prev, ...equipmentsData]);
          setFilters((prev) => ({ ...prev, page: prev.page + 1 }));
        }

        const { current_page, last_page } = response.data.pagination || {};
        setHasMore(current_page < last_page);
      } catch (error) {
        console.error("Error fetching equipments:", error);
        showSnackbar("Error", "Failed to load equipments. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [filters, loading],
  );

  useEffect(() => {
    fetchEquipments(true);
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
      fetchEquipments();
    }
  };

  const handleContactFarmer = (equipment) => {
    showSnackbar(
      "Contact Farmer",
      `Contacting ${equipment.farmer.name} about ${equipment.name}`,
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
                Farm Equipment Marketplace
              </h1>
              <p className="text-gray-600 mt-1">
                Rent or buy reliable farm equipment directly from farmers
              </p>
            </div>
            <Dialog.Root>
              <Dialog.Trigger asChild></Dialog.Trigger>
              <ListEquipmentDialog onListed={() => fetchEquipments(true)} />
            </Dialog.Root>
          </div>
        </div>
      </header>

      {/* Search and Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <SearchBar onSearch={handleSearch} />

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
      </div>

      {/* Equipment Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div
          className={`grid gap-6 ${
            viewMode === "grid"
              ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
              : "grid-cols-1"
          }`}
        >
          <AnimatePresence>
            {loading
              ? Array.from({ length: filters.limit }).map((_, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="rounded-lg bg-gray-100 h-64 animate-pulse"
                  />
                ))
              : equipments.map((equipment) => (
                  <motion.div
                    key={equipment.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <EquipmentCard
                      equipment={equipment}
                      onContactFarmer={handleContactFarmer}
                      showManufacturingDate={true} // 👈 Added support for manufacturing date
                    />
                  </motion.div>
                ))}
          </AnimatePresence>
        </div>

        {!hasMore && equipments.length > 0 && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center mt-8"
          >
            <p className="text-gray-600">No more equipments to load</p>
          </motion.div>
        )}

        {equipments.length === 0 && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center mt-12"
          >
            <p className="text-gray-600 text-lg">
              No equipments found matching your criteria
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
}
