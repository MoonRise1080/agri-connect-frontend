import { useState } from "react";
import { Dialog } from "radix-ui";
import StatusDropdown from "@/components/StatusDropdown";
import Snackbar from "@/components/Snackbar";
import InputField from "@/components/InputField";
import Button from "@/components/Button";
import { Plus, Upload, X } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import useRequireCompleteProfile from "@/features/profile/hooks/useRequireCompleteProfile";
import { PRODUCE_CATEGORIES, PRODUCE_UNITS } from "@/constants/produce";
import { createProduce } from "../api";

export function ListProduceDialog({ onListed }) {
  const [open, setOpen] = useState(false);
  // Guests get the login dialog over the page; an incomplete profile goes to /profile/complete (FE-1.2.5)
  const guard = useRequireCompleteProfile();
  const [errors, setErrors] = useState({});
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    price: "",
    unit: "",
    quantity: "",
    location: "",
    harvestDate: "",
  });
  const [images, setImages] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const handleImageUpload = (files) => {
    const newImages = [];

    for (let i = 0; i < files.length; i++) {
      if (images.length + newImages.length >= 5) break;

      const file = files[i];
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          newImages.push({
            id: Date.now() + i,
            url: e.target.result,
            file: file,
          });

          if (
            newImages.length === files.length ||
            images.length + newImages.length === 5
          ) {
            setImages((prev) => [...prev, ...newImages]);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    handleImageUpload(files);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleImageUpload(files);
  };

  const removeImage = (id) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Validate title
    if (!formData.title || formData.title.length < 2) {
      newErrors.title = "Product title is required";
    }

    // Validate description
    const description = formData.description || "";
    if (description.length > 500) {
      newErrors.description = "Description must be less than 500 characters";
    }

    // Validate category
    if (!formData.category) {
      newErrors.category = "Select a category";
    }

    // Validate price
    const price = parseFloat(formData.price);
    if (isNaN(price) || price < 0) {
      newErrors.price = "Enter a valid price";
    }

    // Validate unit
    if (!formData.unit) {
      newErrors.unit = "Select a unit";
    }

    // Validate quantity
    const quantity = formData.quantity;
    if (!quantity) {
      newErrors.quantity = "Enter quantity";
    } else if (
      !/^\d+(\.\d+)?\s*(kg|grams|pieces|bunches|liters)?$/i.test(quantity)
    ) {
      newErrors.quantity = "Use a number, optionally with unit";
    }

    // Validate location
    if (!formData.location) {
      newErrors.location = "Enter a location";
    }

    // Validate harvest date
    if (!formData.harvestDate) {
      newErrors.harvestDate = "Harvest date is required";
    } else {
      const selectedDate = new Date(formData.harvestDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time part for accurate comparison

      if (selectedDate > today) {
        newErrors.harvestDate = "Harvest date cannot be in the future";
      }
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setSubmitting(true); // Start wait state

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("title", formData.title);
      formDataToSend.append("description", formData.description);
      formDataToSend.append("category", formData.category);
      formDataToSend.append("price", formData.price);
      formDataToSend.append("unit", formData.unit);
      formDataToSend.append("available_units_left", formData.quantity);
      formDataToSend.append("location", formData.location);
      formDataToSend.append("harvest_date", formData.harvestDate);

      images.forEach((img) => {
        formDataToSend.append("images[]", img.file);
      });

      await createProduce(formDataToSend);

      setSnackbarMessage(`${formData.title} listed successfully`);
      setShowSnackbar(true);

      // Reset form
      setFormData({
        title: "",
        description: "",
        category: "",
        price: "",
        unit: "",
        quantity: "",
        location: "",
        harvestDate: "",
      });
      setImages([]);

      if (onListed) onListed();

      // optionally close dialog
      setOpen(false);

      if (onListed) onListed();

      // optionally close dialog
      setOpen(false);
    } catch (error) {
      const msg = getErrorMessage(error, "Failed to list produce");
      setSnackbarMessage(msg);
      setShowSnackbar(true);
    } finally {
      setSubmitting(false); // End wait state
    }
  };

  return (
    <>
      <Dialog.Root open={open} onOpenChange={(next) => (next ? guard(() => setOpen(true), { guestReason: "Log in or sign up to list your produce." }) : setOpen(false))}>
        <Dialog.Trigger asChild>
          <Button className="flex items-center self-start lg:self-auto bg-ink hover:bg-ink-hover text-white px-6 py-2.5 rounded-lg">
            <Plus className="w-4 h-4 mr-2" />
            List Your Produce
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 data-[state=open]:animate-overlayShow" />
          <Dialog.Content className="fixed left-[50%] top-[50%] max-h-[85vh] w-[90vw] max-w-[620px] translate-x-[-50%] translate-y-[-50%] rounded-lg bg-surface p-6 shadow-lg focus:outline-none data-[state=open]:animate-contentShow overflow-y-auto">
            <Dialog.Title className="text-lg font-semibold">
              List Your Produce
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-gray-500">
              Fill in your item details. Buyers can contact you directly.
            </Dialog.Description>

            <form onSubmit={handleSubmit} className="grid gap-4 mt-4">
              {/* Image Upload Section */}
              <div className="space-y-2">
                <div className="block text-sm font-medium text-gray-700 mb-1">
                  Product Images (Max 5)
                </div>

                <div
                  className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-300 hover:border-gray-400"
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("file-upload").click()}
                >
                  <input
                    id="file-upload"
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">
                    Drag & drop images here or click to browse
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Upload up to 5 images (JPEG, PNG, etc.)
                  </p>
                </div>

                {/* Preview uploaded images */}
                {images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    {images.map((image) => (
                      <div key={image.id} className="relative group">
                        <img
                          src={image.url}
                          alt="Preview"
                          className="w-full h-32 object-cover rounded-md"
                        />
                        <button
                          type="button"
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeImage(image.id);
                          }}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <InputField
                    label="Product Title"
                    name="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    placeholder="e.g., Fresh Organic Tomatoes"
                    required
                  />
                  {errors.title && (
                    <p className="text-sm text-destructive">{errors.title}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </div>
                  <StatusDropdown
                    selectedStatus={formData.category}
                    onStatusChange={(value) =>
                      handleInputChange("category", value)
                    }
                    options={PRODUCE_CATEGORIES}
                    includeAllOption={false}
                  />
                  {errors.category && (
                    <p className="text-sm text-destructive">
                      {errors.category}
                    </p>
                  )}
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
                    placeholder="45"
                    inputMode="decimal"
                    required
                  />
                  {errors.price && (
                    <p className="text-sm text-destructive">{errors.price}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="block text-sm font-medium text-gray-700 mb-1">
                    Unit
                  </div>
                  <StatusDropdown
                    selectedStatus={formData.unit}
                    onStatusChange={(value) => handleInputChange("unit", value)}
                    options={PRODUCE_UNITS}
                    includeAllOption={false}
                  />
                  {errors.unit && (
                    <p className="text-sm text-destructive">{errors.unit}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <InputField
                    label="Available Quantity"
                    name="quantity"
                    value={formData.quantity}
                    onChange={(e) =>
                      handleInputChange("quantity", e.target.value)
                    }
                    placeholder="500 kg"
                    required
                  />
                  {errors.quantity && (
                    <p className="text-sm text-destructive">
                      {errors.quantity}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <InputField
                    label="Location"
                    name="location"
                    value={formData.location}
                    onChange={(e) =>
                      handleInputChange("location", e.target.value)
                    }
                    placeholder="Enter your location"
                    required
                  />
                  {errors.location && (
                    <p className="text-sm text-destructive">
                      {errors.location}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <InputField
                    label="Harvest Date"
                    name="harvestDate"
                    type="date"
                    value={formData.harvestDate}
                    onChange={(e) =>
                      handleInputChange("harvestDate", e.target.value)
                    }
                    required
                  />
                  {errors.harvestDate && (
                    <p className="text-sm text-destructive">
                      {errors.harvestDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <InputField
                  label="Description"
                  name="description"
                  value={formData.description}
                  onChange={(e) =>
                    handleInputChange("description", e.target.value)
                  }
                  placeholder="Describe your produce quality, harvest date, etc."
                  textarea={true}
                />
                {errors.description && (
                  <p className="text-sm text-destructive">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-4">
                <Button
                  type="submit"
                  className="bg-ink text-white rounded-lg px-3 hover:bg-ink-hover flex items-center justify-center"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                  ) : null}
                  {submitting ? "Listing..." : "List Produce"}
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
                  <path
                    d="M1 1L14 14M14 1L1 14"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Snackbar component for success message */}
      <Snackbar
        show={showSnackbar}
        onClose={() => setShowSnackbar(false)}
        header="Produce Listed"
        message={snackbarMessage}
      />
    </>
  );
}

export default ListProduceDialog;
