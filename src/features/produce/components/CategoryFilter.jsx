import { motion } from "framer-motion";
import { PRODUCE_CATEGORIES } from "@/constants/produce";
import { useI18n } from "@/i18n/languageContext";
import { toTitleCase } from "@/lib/format";
import { PILL_SPRING } from "../motion";

/**
 * Category chips for the produce market (FE-7.5, plan §3.7 / UI1; replaces StatusDropdown on
 * this page only). Props: `value` ("all" or a category), `onChange` (`""` for All, otherwise
 * the category). Clicking the active chip does nothing.
 *
 * The active green pill is one shared motion.span (`layoutId`, decision UI6) that slides
 * between chips behind a relative label row; the category chips also show a 6px currentColor
 * dot. `pointer-events-none` on the pill keeps clicks on the button. Under reduced motion
 * (MotionConfig reducedMotion="user" on the page) the pill jumps instead of sliding.
 */
export default function CategoryFilter({ value = "all", onChange }) {
  const { t } = useI18n();
  const options = [
    { key: "all", label: t("produce.all") },
    ...PRODUCE_CATEGORIES.map((category) => ({ key: category, label: toTitleCase(category) })),
  ];

  return (
    <div
      role="group"
      aria-label={t("produce.categoryFilter")}
      className="mt-3.5 flex flex-wrap items-center gap-2"
    >
      {options.map(({ key, label }) => {
        const active = value === key;
        return (
          <motion.button
            key={key}
            type="button"
            aria-pressed={active}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              if (active) return;
              onChange(key === "all" ? "" : key);
            }}
            className={`relative inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 ${
              active
                ? "border-green-600 text-white"
                : "border-gray-300 bg-surface text-gray-700 hover:border-green-600/60 hover:text-green-700"
            }`}
          >
            {active && (
              <motion.span
                layoutId="produce-category-pill"
                transition={PILL_SPRING}
                className="pointer-events-none absolute inset-0 rounded-full bg-green-600 shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {key !== "all" && (
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
              )}
              {label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
