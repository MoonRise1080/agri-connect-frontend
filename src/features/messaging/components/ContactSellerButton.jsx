import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DropdownMenu } from "radix-ui";
import { Loader2, MessageCircle, Phone } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import useRequireCompleteProfile from "@/features/profile/hooks/useRequireCompleteProfile";
import { errorCode, revealPhone } from "../api";
import { chatAboutListing } from "../chatAboutListing";
import { KEYS_CANCELLED, useMessagingKeys } from "../messagingKeysContext";
import PhoneNumberPanel from "./PhoneNumberPanel";

const BUTTON = {
  page: "flex w-full items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60",
  card: "flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 font-medium text-white transition-colors hover:bg-ink-hover disabled:opacity-60",
  // Produce market cards (FE-7.3, plan §3.7 / UI1): owner change — the solid "Join AgriConnect"
  // green (green-600, hover brand-700) with bold white text.
  marketCard:
    "flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 disabled:opacity-60",
};

const CHAT_ERRORS = {
  CHAT_NOT_ENABLED: "contact.chatOff",
  LISTING_NOT_FOUND: "contact.listingGone",
};

/**
 * "Contact seller" (FE-3.1; plan §3.1). `listingType`: "produce" | "equipment"; `listing` from the
 * API (`id`, `seller`, `is_owner`, `contact { can_chat, phone_available }`). Hidden on your own
 * listings. `variant`: "page" (details pages), "card" (equipment market cards) or "marketCard"
 * (produce market cards, FE-7.3); `label` replaces the text
 * (default "Contact farmer" for produce, "Contact seller" for equipment).
 *
 * Guests get the login dialog over the page; an incomplete profile goes to the completion page
 * (useRequireCompleteProfile). Then a menu: "Show phone number" (if the seller shares it) and
 * "Chat" (if the seller has turned on chat, MQ2), or a note that the seller can't be contacted.
 * Chat asks for the chat keys (setup or PIN), sends the listing card (E22, chatAboutListing.js)
 * and opens /messages/:id. Errors stay on the listing.
 */
export default function ContactSellerButton({ listingType, listing, variant = "page", label }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const guard = useRequireCompleteProfile();
  const { requestKeys } = useMessagingKeys();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(null); // "phone" | "chat"
  const [phone, setPhone] = useState(null);
  const [error, setError] = useState("");

  if (listing.is_owner || !listing.seller) return null;
  const { can_chat: canChat = false, phone_available: phoneAvailable = false } = listing.contact ?? {};

  const onOpenChange = (next) => {
    if (!next) return setOpen(false);
    guard(() => setOpen(true), { guestReason: t("contact.guestReasonContact") });
  };

  const showPhone = async () => {
    setBusy("phone");
    setError("");
    try {
      setPhone(await revealPhone(listingType, listing.id));
    } catch (err) {
      setError(getErrorMessage(err, t("contact.phoneError")));
    } finally {
      setBusy(null);
    }
  };

  const chat = async () => {
    setBusy("chat");
    setError("");
    try {
      const identity = await requestKeys();
      const id = await chatAboutListing(identity, {
        sellerId: listing.seller.id,
        listingType,
        listingId: listing.id,
      });
      navigate(`/messages/${id}`);
    } catch (err) {
      if (err?.code !== KEYS_CANCELLED) {
        const key = CHAT_ERRORS[errorCode(err)];
        setError(key ? t(key) : getErrorMessage(err, t("contact.chatError")));
      }
      setBusy(null);
    }
  };

  const item =
    "flex cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-gray-800 outline-none data-[highlighted]:bg-green-50 data-[highlighted]:text-green-800";

  return (
    // Inside a card, clicks here must not also open the listing
    <div className="space-y-2" onClick={(event) => event.stopPropagation()}>
      <DropdownMenu.Root open={open} onOpenChange={onOpenChange} modal={false}>
        <DropdownMenu.Trigger asChild>
          <button type="button" disabled={Boolean(busy)} aria-busy={Boolean(busy)} className={BUTTON[variant]}>
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              variant === "page" && <MessageCircle className="h-5 w-5" aria-hidden="true" />
            )}
            {busy === "chat" ? t("contact.opening") : busy === "phone" ? t("contact.loading") : (label ?? t(listingType === "produce" ? "contact.buttonFarmer" : "contact.button"))}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="center"
            sideOffset={6}
            onClick={(event) => event.stopPropagation()}
            className="z-50 min-w-[var(--radix-dropdown-menu-trigger-width)] rounded-lg border border-gray-200 bg-surface p-1 shadow-lg"
          >
            {phoneAvailable && (
              <DropdownMenu.Item className={item} onSelect={showPhone}>
                <Phone className="h-4 w-4 text-green-700" aria-hidden="true" />
                {t("contact.showPhone")}
              </DropdownMenu.Item>
            )}
            {canChat && (
              <DropdownMenu.Item className={item} onSelect={chat}>
                <MessageCircle className="h-4 w-4 text-green-700" aria-hidden="true" />
                {t("contact.chat")}
              </DropdownMenu.Item>
            )}
            {!phoneAvailable && !canChat && (
              <DropdownMenu.Label className="max-w-xs px-3 py-2.5 text-sm text-gray-600">
                {t("contact.unavailable")}
              </DropdownMenu.Label>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {phone && <PhoneNumberPanel phone={phone} onClose={() => setPhone(null)} />}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
