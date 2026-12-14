import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import DeleteListingDialog from "./DeleteListingDialog";

/**
 * Edit / Delete on the owner's own listing (FE-2.2.3 / 2.3.3), for both markets: on the details page
 * (`variant="page"`) and on the cards in place of Contact seller (`variant="card"`).
 * - `onDelete()` → promise (the feature's delete call); afterwards `onDeleted()` runs, or the page goes
 *   to `marketPath` when there's none.
 * - `editDialog`: the market's list dialog component; it's given `listing`, `open`, `onOpenChange` and
 *   `onSaved` (gets the updated listing after an edit).
 */
export default function ListingOwnerActions({ listing, onDelete, onDeleted, marketPath, editDialog, onSaved, variant = "page" }) {
  const EditDialog = editDialog;
  const { t } = useI18n();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);

  return (
    // Inside a card, clicks here (and in the dialogs, which React bubbles through) must not open the listing
    <div className="space-y-2" onClick={variant === "card" ? (event) => event.stopPropagation() : undefined}>
      {variant === "page" && <p className="text-sm text-gray-600">{t("listing.yourListing")}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex flex-1 items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 font-medium text-white transition-colors hover:bg-ink-hover"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          {t("listing.edit")}
        </button>
        <DeleteListingDialog
          title={listing.title}
          onDelete={onDelete}
          onDeleted={onDeleted ?? (() => navigate(marketPath, { replace: true }))}
        />
      </div>

      {/* Mounted only while open, so it starts from the current listing each time */}
      {editing && (
        <EditDialog listing={listing} open onOpenChange={(open) => !open && setEditing(false)} onSaved={onSaved} />
      )}
    </div>
  );
}
