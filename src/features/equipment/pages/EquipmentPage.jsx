import { useEffect, useState } from "react";
import { Grid3X3, List } from "lucide-react";
import { Dialog } from "radix-ui";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/components/Button";
import Snackbar from "@/components/Snackbar";
import Navbar from "@/components/layout/Navbar";
import StatusDropdown from "@/components/StatusDropdown";
import SearchBar from "@/components/SearchBar";
import useListingFeed from "@/hooks/useListingFeed";
import { LISTING_PAGE_SIZE } from "@/constants/listing";
import { EQUIPMENT_CATEGORIES } from "@/constants/equipment";
import EquipmentCard from "../components/EquipmentCard";
import ListEquipmentDialog from "../components/ListEquipmentDialog";
import { getEquipment } from "../api";
import ProfileCompletionBanner from "@/features/profile/components/ProfileCompletionBanner";
import ChatPromptBanner from "@/features/messaging/components/ChatPromptBanner";
import { useMessagingKeys } from "@/features/messaging/messagingKeysContext";

export default function EquipmentPage() {
  const [viewMode, setViewMode] = useState("grid");
  const perPage = LISTING_PAGE_SIZE[viewMode];
  const { items: equipments, loading, loadingMore, hasMore, error, filters, setCategory, setSearch, reload, replaceItem, removeItem } =
    useListingFeed(getEquipment, perPage);
  const { offerChatSetup } = useMessagingKeys();

  const [snackbar, setSnackbar] = useState({ show: false, header: "", message: "" });
  const showSnackbar = (header, message) => setSnackbar({ show: true, header, message });

  useEffect(() => {
    if (error) showSnackbar("Error", "Failed to load equipment. Please try again.");
  }, [error]);

  return (
    <div className="min-h-screen bg-surface">
      <Navbar />
      <ProfileCompletionBanner />
      <ChatPromptBanner />
      {/* Header */}
      <header className="border-b border-gray-200 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Farm Equipment Marketplace</h1>
              <p className="text-gray-600 mt-1">
                Rent or buy reliable farm equipment directly from farmers
              </p>
            </div>
            <Dialog.Root>
              <Dialog.Trigger asChild></Dialog.Trigger>
              <ListEquipmentDialog
                onListed={() => {
                  reload();
                  // A seller with chat off is offered to turn it on (FE-3.2.6, MQ2)
                  offerChatSetup();
                }}
              />
            </Dialog.Root>
          </div>
        </div>
      </header>

      {/* Search and Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <SearchBar onSearch={setSearch} />

          <div className="flex items-center gap-4">
            <StatusDropdown
              selectedStatus={filters.category === "all" ? "" : filters.category}
              onStatusChange={setCategory}
              options={EQUIPMENT_CATEGORIES}
              includeAllOption={true}
            />

            <div className="flex items-center gap-2 border border-gray-300 rounded-md p-1">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="px-2 py-1.5"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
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
            viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
          }`}
        >
          <AnimatePresence>
            {loading
              ? Array.from({ length: perPage }).map((_, index) => (
                  <motion.div
                    key={`skeleton-${index}`}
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
                    <EquipmentCard equipment={equipment} onSaved={replaceItem} onDeleted={() => removeItem(equipment.id)} />
                  </motion.div>
                ))}
          </AnimatePresence>
        </div>

        {loadingMore && (
          <p className="text-center text-gray-500 mt-8">Loading more equipment...</p>
        )}

        {!hasMore && equipments.length > 0 && !loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mt-8">
            <p className="text-gray-600">No more equipment to load</p>
          </motion.div>
        )}

        {/* Empty state */}
        {equipments.length === 0 && !loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mt-12">
            <p className="text-gray-600 text-lg">No equipment found matching your criteria</p>
          </motion.div>
        )}
      </main>

      <Snackbar
        show={snackbar.show}
        onClose={() => setSnackbar((prev) => ({ ...prev, show: false }))}
        header={snackbar.header}
        message={snackbar.message}
      />
    </div>
  );
}
