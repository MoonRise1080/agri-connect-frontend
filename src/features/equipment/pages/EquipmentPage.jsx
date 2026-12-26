import { useEffect, useRef, useState } from "react";
import { Grid3X3, List } from "lucide-react";
import { Dialog } from "radix-ui";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Snackbar from "@/components/Snackbar";
import Navbar from "@/components/layout/Navbar";
import SearchBar from "@/components/SearchBar";
import useListingFeed from "@/hooks/useListingFeed";
import { LISTING_PAGE_SIZE } from "@/constants/listing";
import { useI18n } from "@/i18n/languageContext";
import EquipmentCard from "../components/EquipmentCard";
import EquipmentCardSkeleton from "../components/EquipmentCardSkeleton";
import EquipmentPattern from "../components/EquipmentPattern";
import CategoryFilter from "../components/CategoryFilter";
import ListEquipmentDialog from "../components/ListEquipmentDialog";
import { getEquipment } from "../api";
import { PILL_SPRING } from "../motion";
import ProfileCompletionBanner from "@/features/profile/components/ProfileCompletionBanner";
import ChatPromptBanner from "@/features/messaging/components/ChatPromptBanner";
import { useMessagingKeys } from "@/features/messaging/messagingKeysContext";

const VIEW_MODES = [
  { value: "grid", labelKey: "equipment.gridView", Icon: Grid3X3 },
  { value: "list", labelKey: "equipment.listView", Icon: List },
];

/**
 * Equipment market page (redesigned in Phase 8, FE-8.4; copy of the Phase 7 ProducePage
 * shell, plan §3.8 / UI11, UI12, UI14, UI15). Tinted canvas with the repeating
 * EquipmentPattern behind the content; header + market bar + chips in font-prose inside
 * one page-level <MotionConfig reducedMotion="user">. Cards render directly in the grid
 * (no per-card entrance motion); the category pill and view-toggle thumb slide with a
 * shared layoutId. List layout is added in FE-8.5.
 */
export default function EquipmentPage() {
  const { t } = useI18n();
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

  // One container crossfade (UI15): only when new cards arrive after a category or view
  // change. A loading pass is remembered, and when it ends with a different category/view
  // the grid remounts once with a <=150 ms opacity fade. First load, the skeleton and
  // scroll-loaded pages never trigger it.
  const gridKey = `${filters.category}|${viewMode}`;
  const [gridFade, setGridFade] = useState(0);
  const shownGridKey = useRef(gridKey);
  const sawLoading = useRef(false);

  useEffect(() => {
    if (loading) {
      sawLoading.current = true;
      return;
    }
    if (!sawLoading.current) return;
    sawLoading.current = false;
    if (shownGridKey.current === gridKey) return;
    shownGridKey.current = gridKey;
    setGridFade((n) => n + 1);
  }, [loading, gridKey]);

  return (
    <div className="relative isolate min-h-screen bg-canvas">
      <EquipmentPattern />
      <Navbar />
      <ProfileCompletionBanner />
      <ChatPromptBanner />

      <MotionConfig reducedMotion="user">
        <div className="font-prose">
          {/* Header on the canvas */}
          <header className="mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6 lg:px-8 lg:pb-7 lg:pt-12">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              {/* Canvas-coloured mask (negative margins cancel the padding) keeps the background
                  pattern from sitting under the title/subtitle text. */}
              <div className="-mx-3 -my-1.5 w-fit bg-canvas px-3 py-1.5">
                <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-[-0.02em] text-gray-900 sm:text-5xl">
                  {t("equipment.marketTitle")}
                </h1>
                <p className="mt-2.5 max-w-md text-base text-gray-600">{t("equipment.marketSubtitle")}</p>
              </div>
              {/* shrink-0 keeps the ink trigger at its natural width so the long title never
                  squeezes its label into two lines (FE-8.6, 768 px). The dialog is not restyled. */}
              <div className="shrink-0">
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

          {/* Market bar + category chips */}
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 rounded-2xl border border-gray-300 bg-surface p-2 shadow-card sm:flex-row sm:items-center">
              <SearchBar
                variant="market"
                onSearch={setSearch}
                placeholder={t("equipment.searchPlaceholder")}
                label={t("equipment.searchLabel")}
                submitLabel={t("equipment.searchSubmit")}
              />
              <div
                role="group"
                aria-label={t("equipment.viewLabel")}
                className="inline-flex items-center gap-1 self-end rounded-xl bg-gray-100 p-1 ring-1 ring-inset ring-gray-200/80 sm:self-auto"
              >
                {VIEW_MODES.map((mode) => {
                  const active = viewMode === mode.value;
                  return (
                    <motion.button
                      key={mode.value}
                      type="button"
                      aria-label={t(mode.labelKey)}
                      aria-pressed={active}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setViewMode(mode.value)}
                      className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 ${
                        active
                          ? "text-white"
                          : "text-gray-600 transition-colors hover:bg-surface hover:text-gray-900"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="equipment-view-thumb"
                          transition={PILL_SPRING}
                          className="pointer-events-none absolute inset-0 rounded-lg bg-green-600 shadow-sm"
                        />
                      )}
                      <mode.Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <CategoryFilter value={filters.category} onChange={setCategory} />
          </div>

          {/* Equipment grid. Switching grid <-> list runs through AnimatePresence (mode="wait",
              keyed by viewMode): the old view fades out (opacity only, 120 ms) and the new view
              (skeleton or cards) fades and rises 8 px in (180 ms). It only runs after the first
              load (initial={false}); reduced motion drops the rise via MotionConfig. */}
          <main className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={viewMode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12, ease: "easeOut" } }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                <motion.div
                  key={gridFade}
                  initial={gridFade === 0 ? false : { opacity: 0.6 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className={`grid gap-6 ${
                    viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
                  }`}
                >
                  {loading
                    ? Array.from({ length: perPage }).map((_, index) => (
                        <EquipmentCardSkeleton key={`skeleton-${index}`} layout={viewMode} />
                      ))
                    : equipments.map((equipment) => (
                        <EquipmentCard
                          key={equipment.id}
                          equipment={equipment}
                          layout={viewMode}
                          onSaved={replaceItem}
                          onDeleted={() => removeItem(equipment.id)}
                        />
                      ))}
                </motion.div>
              </motion.div>
            </AnimatePresence>

            {/* Status texts on the canvas wear a canvas-coloured mask so the background pattern
                never sits under them (same colour as the page, so only the pattern is hidden). */}
            {loadingMore && (
              <p className="mx-auto mt-8 w-fit max-w-full rounded-full bg-canvas px-4 py-1.5 text-center text-gray-600">
                Loading more equipment...
              </p>
            )}

            {!hasMore && equipments.length > 0 && !loading && (
              <p className="mx-auto mt-8 w-fit max-w-full rounded-full bg-canvas px-4 py-1.5 text-center text-gray-600">
                No more equipment to load
              </p>
            )}

            {equipments.length === 0 && !loading && (
              <p className="mx-auto mt-12 w-fit max-w-full rounded-2xl bg-canvas px-5 py-2 text-center text-lg text-gray-600">
                No equipment found matching your criteria
              </p>
            )}
          </main>
        </div>
      </MotionConfig>

      <Snackbar
        show={snackbar.show}
        onClose={() => setSnackbar((prev) => ({ ...prev, show: false }))}
        header={snackbar.header}
        message={snackbar.message}
      />
    </div>
  );
}
