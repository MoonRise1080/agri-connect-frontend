import { useState } from "react";
import { Dialog } from "radix-ui";
import StatusDropdown from "@/components/StatusDropdown";
import Snackbar from "@/components/Snackbar";
import InputField from "@/components/InputField";
import Button from "@/components/Button";
import { Plus } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { photosFromUrls, splitPhotos } from "@/lib/listingPhotos";
import ListingPhotosInput from "@/components/listing/ListingPhotosInput";
import useRequireCompleteProfile from "@/features/profile/hooks/useRequireCompleteProfile";
import { EQUIPMENT_CATEGORIES, EQUIPMENT_TYPES, EQUIPMENT_CONDITIONS } from "@/constants/equipment";
import { createEquipment, updateEquipment, updateEquipmentImages } from "../api";

/** Form values from a listing (edit mode) or empty (create). */
function initialForm(listing) {
  return {
    title: listing?.title ?? "",
    description: listing?.description ?? "",
    category: listing?.category ?? "",
    type: listing?.type ?? "",
    condition: listing?.condition ?? "",
    price: listing?.price != null ? String(listing.price) : "",
    location: listing?.location ?? "",
    manufacturingDate: listing?.manufacturing_date ? listing.manufacturing_date.slice(0, 10) : "",
  };
}

/** Form field → API field. */
const API_FIELDS = {
  title: "title",
  description: "description",
  category: "category",
  type: "type",
  condition: "condition",
  price: "price",
  location: "location",
  manufacturingDate: "manufacturing_date",
};

/**
 * Create an equipment listing ("List Equipment" button), or edit one (FE-2.4, `listing` given).
 *
 * Edit mode: the parent controls `open` / `onOpenChange` (no trigger button); fields are
 * pre-filled and only changed ones are sent (`PUT /equipment/{id}`, so an old manufacturing
 * date that's still unchanged isn't re-checked); photos are kept, removed or added through
 * `POST /equipment/{id}/images` (1–5 in total, BE-2.4.4). `onSaved(listing)` gets the updated listing.
 */
export function ListEquipmentDialog({ onListed, listing, open: controlledOpen, onOpenChange, onSaved }) {
  const editing = Boolean(listing);
  const [ownOpen, setOwnOpen] = useState(false);
  const open = editing ? controlledOpen : ownOpen;
  const setOpen = editing ? onOpenChange : setOwnOpen;

  // Guests get the login dialog over the page; an incomplete profile goes to /profile/complete (FE-1.2.5)
  const guard = useRequireCompleteProfile();
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState(() => initialForm(listing));
  // What the server has; after a partial save in edit mode, saved fields aren't sent again
  const [saved, setSaved] = useState(() => initialForm(listing));
  const [images, setImages] = useState(() => photosFromUrls(listing?.image_urls));
  const [savedUrls, setSavedUrls] = useState(() => listing?.image_urls ?? []);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title || formData.title.trim().length < 2) {
      newErrors.title = "Equipment title is required";
    }

    if (!formData.category) newErrors.category = "Select a category";
    if (!formData.type) newErrors.type = "Select equipment type";
    if (!formData.condition) newErrors.condition = "Select condition";

    const price = parseFloat(formData.price);
    if (isNaN(price) || price <= 0) newErrors.price = "Enter a valid price";

    if (!formData.location.trim()) newErrors.location = "Enter a location";

    // The backend requires at least 10 characters
    const description = formData.description.trim();
    if (description.length < 10) {
      newErrors.description = "Description must be at least 10 characters";
    } else if (description.length > 500) {
      newErrors.description = "Description must be less than 500 characters";
    }

    if (!formData.manufacturingDate) {
      newErrors.manufacturingDate = "Manufacturing date is required";
    } else if (formData.manufacturingDate !== saved.manufacturingDate) {
      const selectedDate = new Date(formData.manufacturingDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate > today) newErrors.manufacturingDate = "Manufacturing date cannot be in the future";
    }

    if (images.length === 0) newErrors.images = editing ? "Keep or add at least one photo" : "Add at least one photo";

    return newErrors;
  };

  const create = async () => {
    const formDataToSend = new FormData();
    Object.entries(API_FIELDS).forEach(([field, apiField]) => formDataToSend.append(apiField, formData[field].trim()));
    images.forEach((img) => formDataToSend.append("images[]", img.file));

    await createEquipment(formDataToSend);

    setSnackbarMessage(`${formData.title} listed successfully`);
    setShowSnackbar(true);
    setFormData(initialForm());
    setImages([]);
    onListed?.();
    setOpen(false);
  };

  const update = async () => {
    let latest = null;

    const changes = {};
    Object.entries(API_FIELDS).forEach(([field, apiField]) => {
      if (formData[field].trim() !== saved[field]) changes[apiField] = formData[field].trim();
    });
    if (Object.keys(changes).length > 0) {
      latest = await updateEquipment(listing.id, changes);
      setSaved(Object.fromEntries(Object.entries(formData).map(([field, value]) => [field, value.trim()])));
      onSaved?.(latest);
    }

    const { keepUrls, newFiles } = splitPhotos(images);
    const photosChanged = newFiles.length > 0 || keepUrls.join("\n") !== savedUrls.join("\n");
    if (photosChanged) {
      try {
        latest = await updateEquipmentImages(listing.id, keepUrls, newFiles);
      } catch (error) {
        // The details (if any) are saved; only the photos failed
        const msg = getErrorMessage(error, "Couldn't save the photos");
        const failure = new Error(msg);
        failure.userMessage = latest ? `Details saved, but the photos weren't: ${msg}` : msg;
        throw failure;
      }
      setSavedUrls(latest.image_urls ?? []);
      setImages(photosFromUrls(latest.image_urls));
      onSaved?.(latest);
    }

    setOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setSubmitting(true);
    try {
      await (editing ? update() : create());
    } catch (error) {
      setFormError(
        error.userMessage ?? getErrorMessage(error, editing ? "Failed to save changes" : "Failed to list equipment")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onDialogOpenChange = (next) => {
    if (!next) {
      setOpen(false);
      return;
    }
    if (editing) setOpen(true);
    else guard(() => setOpen(true), { guestReason: "Log in or sign up to list your equipment." });
  };

  return (
    <>
      <Dialog.Root open={open} onOpenChange={onDialogOpenChange}>
        {!editing && (
          <Dialog.Trigger asChild>
            <Button className="flex items-center self-start lg:self-auto bg-ink hover:bg-ink-hover text-white px-6 py-2.5 rounded-lg">
              <Plus className="w-4 h-4 mr-2" />
              List Equipment
            </Button>
          </Dialog.Trigger>
        )}
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 max-h-[85vh] w-[90vw] max-w-[620px] translate-x-[-50%] translate-y-[-50%] rounded-lg bg-surface p-6 shadow-lg focus:outline-none overflow-y-auto">
            <Dialog.Title className="text-lg font-semibold">
              {editing ? "Edit Your Equipment" : "List Your Equipment"}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-gray-500">
              {editing
                ? "Change the details or photos and save."
                : "Fill in your equipment details. Farmers can contact you directly."}
            </Dialog.Description>

            <form onSubmit={handleSubmit} className="grid gap-4 mt-4">
              <ListingPhotosInput
                images={images}
                onChange={setImages}
                inputId="equipment-file-upload"
                label="Equipment Images"
                error={errors.images}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <InputField
                    label="Equipment Title"
                    name="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    placeholder="e.g., Power Tiller"
                    required
                  />
                  {errors.title && <p className="text-sm text-red-700">{errors.title}</p>}
                </div>
                <div className="space-y-2">
                  <div className="block text-sm font-medium text-gray-700 mb-1">Category</div>
                  <StatusDropdown
                    selectedStatus={formData.category}
                    onStatusChange={(value) => handleInputChange("category", value)}
                    options={EQUIPMENT_CATEGORIES}
                    includeAllOption={false}
                  />
                  {errors.category && <p className="text-sm text-red-700">{errors.category}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="block text-sm font-medium text-gray-700 mb-1">Type</div>
                  <StatusDropdown
                    selectedStatus={formData.type}
                    onStatusChange={(value) => handleInputChange("type", value)}
                    options={EQUIPMENT_TYPES}
                    includeAllOption={false}
                  />
                  {errors.type && <p className="text-sm text-red-700">{errors.type}</p>}
                </div>
                <div className="space-y-2">
                  <div className="block text-sm font-medium text-gray-700 mb-1">Condition</div>
                  <StatusDropdown
                    selectedStatus={formData.condition}
                    onStatusChange={(value) => handleInputChange("condition", value)}
                    options={EQUIPMENT_CONDITIONS}
                    includeAllOption={false}
                  />
                  {errors.condition && <p className="text-sm text-red-700">{errors.condition}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <InputField
                    label="Price (Tk)"
                    name="price"
                    type="number"
                    value={formData.price}
                    onChange={(e) => handleInputChange("price", e.target.value)}
                    placeholder="50000"
                    inputMode="decimal"
                    required
                  />
                  {errors.price && <p className="text-sm text-red-700">{errors.price}</p>}
                </div>
                <div className="space-y-2">
                  <InputField
                    label="Location"
                    name="location"
                    value={formData.location}
                    onChange={(e) => handleInputChange("location", e.target.value)}
                    placeholder="Enter location"
                    required
                  />
                  {errors.location && <p className="text-sm text-red-700">{errors.location}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <InputField
                    label="Manufacturing Date"
                    name="manufacturingDate"
                    type="date"
                    value={formData.manufacturingDate}
                    onChange={(e) => handleInputChange("manufacturingDate", e.target.value)}
                    required
                  />
                  {errors.manufacturingDate && <p className="text-sm text-red-700">{errors.manufacturingDate}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <InputField
                  label="Description"
                  name="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Describe equipment specifications, usage, etc."
                  textarea={true}
                  rows={4}
                />
                {errors.description && <p className="text-sm text-red-700">{errors.description}</p>}
              </div>

              {formError && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 mt-4">
                <Button
                  type="submit"
                  className="bg-ink text-white rounded-lg px-3 hover:bg-ink-hover flex items-center justify-center disabled:opacity-60"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                  ) : null}
                  {editing ? (submitting ? "Saving..." : "Save Changes") : submitting ? "Listing..." : "List Equipment"}
                </Button>

                <Dialog.Close asChild>
                  <Button type="button" variant="ghost">
                    Cancel
                  </Button>
                </Dialog.Close>
              </div>
            </form>

            <Dialog.Close asChild>
              <button
                className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none"
                aria-label="Close"
              >
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <path d="M1 1L14 14M14 1L1 14" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Success message after creating */}
      <Snackbar
        show={showSnackbar}
        onClose={() => setShowSnackbar(false)}
        header="Equipment Listed"
        message={snackbarMessage}
      />
    </>
  );
}

export default ListEquipmentDialog;
