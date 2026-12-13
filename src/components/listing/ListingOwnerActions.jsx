import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import DeleteListingDialog from "./DeleteListingDialog";

/**
 * Edit / Delete on the owner's own details page (FE-2.2.3 / 2.3.3), for both markets.
 * - `onDelete()` → promise (the feature's delete call); afterwards the page goes to `marketPath`.
 * - `editDialog`: the market's list dialog component; it's given `listing`, `open`, `onOpenChange` and
 *   `onSaved` (gets the updated listing after an edit).
 */
export default function ListingOwnerActions({ listing, onDelete, marketPath, editDialog, onSaved }) {
  const EditDialog = editDialog;
  const { t } = useI18n();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-600">{t("listing.yourListing")}</p>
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
          onDeleted={() => navigate(marketPath, { replace: true })}
        />
      </div>

      {/* Mounted only while open, so it starts from the current listing each time */}
      {editing && (
        <EditDialog listing={listing} open onOpenChange={(open) => !open && setEditing(false)} onSaved={onSaved} />
      )}
    </div>
  );
}
