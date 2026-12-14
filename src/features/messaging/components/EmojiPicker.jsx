import { lazy, Suspense } from "react";
import { Popover } from "radix-ui";
import { Loader2, Smile } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { useTheme } from "@/context/themeContext";

// Loaded only when the picker is first opened (FE-3.6.3)
const Picker = lazy(() => import("emoji-picker-react"));

// A fixed "frequently used" row: with it the picker keeps no list of recent emojis in localStorage
// (the storage rule in CLAUDE.md). Native emojis, so nothing is fetched from a CDN.
const SUGGESTED = ["1f44d", "1f64f", "1f60a", "1f602", "2764-fe0f", "1f44c", "1f33e", "1f954", "1f69c", "1f4b0"];

/**
 * The emoji button right of the text box (FE-3.6.3; E9). `onPick(emoji)` inserts it; the picker
 * stays open for more.
 */
export default function EmojiPicker({ onPick, disabled = false }) {
  const { t } = useI18n();
  const { theme } = useTheme();
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={t("messages.emoji")}
          className="shrink-0 rounded-full p-2.5 text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40"
        >
          <Smile className="h-5 w-5" aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 overflow-hidden rounded-lg shadow-lg"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Suspense
            fallback={
              <div className="flex h-[380px] w-[320px] items-center justify-center bg-surface text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin" aria-label={t("messages.loading")} />
              </div>
            }
          >
            <Picker
              colorScheme={theme === "dark" ? "dark" : "light"}
              onEmojiClick={(data) => onPick(data.emoji)}
              suggestedEmojis={SUGGESTED}
              previewConfig={{ showPreview: false }}
              width={320}
              height={380}
            />
          </Suspense>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
