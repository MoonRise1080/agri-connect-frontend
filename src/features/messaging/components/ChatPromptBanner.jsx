import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { useMessagingKeys } from "../messagingKeysContext";

// Dismissed for this browser tab's session only, like the profile banner
const DISMISS_KEY = "chatPromptDismissed";

function wasDismissed() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * "Turn on chat" prompt for users with listings whose chat is off (FE-3.2.6, MQ2): until they turn
 * it on, buyers can't chat with them (`contact.can_chat` is false). Renders nothing otherwise.
 */
export default function ChatPromptBanner({ className = "" }) {
  const { status, info, openChatSetup } = useMessagingKeys();
  const { t } = useI18n();
  const [dismissed, setDismissed] = useState(wasDismissed);

  if (status !== "off" || !info?.has_listings || dismissed) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Storage unavailable: hide for this page view only
    }
    setDismissed(true);
  };

  return (
    <div className={`border-b border-green-200 bg-green-50 ${className}`}>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <MessageCircle className="h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />
        <p className="flex-1 text-sm text-gray-800">
          <span className="font-semibold">{t("messaging.bannerTitle")}</span> {t("messaging.bannerText")}
        </p>
        <button
          type="button"
          onClick={openChatSetup}
          className="shrink-0 rounded-md bg-green-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {t("messaging.bannerAction")}
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("messaging.bannerDismiss")}
          className="shrink-0 rounded-md p-1 text-gray-700 hover:bg-green-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
