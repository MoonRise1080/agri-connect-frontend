import { useState } from "react";
import { Upload, X } from "lucide-react";
import { MAX_LISTING_IMAGES } from "@/constants/listing";
import { thumbnailPhotoProps } from "@/lib/listingPhotos";

/**
 * Photo picker of the list / edit dialogs (both markets): drag & drop or browse,
 * previews with a remove button, at most MAX_LISTING_IMAGES.
 * `images`: `[{ id, url, file? }]` (controlled; new photos have a `file` and a data-URL preview);
 * `onChange(updater)` gets a state updater. `inputId` must be unique on the page.
 */
export default function ListingPhotosInput({ images, onChange, inputId, label, error }) {
  const [isDragging, setIsDragging] = useState(false);

  const addFiles = (files) => {
    const room = MAX_LISTING_IMAGES - images.length;
    const picked = files.filter((file) => file.type.startsWith("image/")).slice(0, room);
    if (picked.length === 0) return;

    Promise.all(
      picked.map(
        (file, i) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve({ id: `new-${Date.now()}-${i}`, url: e.target.result, file });
            reader.readAsDataURL(file);
          })
      )
    ).then((added) => onChange((prev) => [...prev, ...added].slice(0, MAX_LISTING_IMAGES)));
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  return (
    <div className="space-y-2">
      <div className="block text-sm font-medium text-gray-700 mb-1">
        {label} (Max {MAX_LISTING_IMAGES})
      </div>

      {images.length < MAX_LISTING_IMAGES && (
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragging ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400"
          }`}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => document.getElementById(inputId).click()}
        >
          <input
            id={inputId}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              addFiles(Array.from(e.target.files));
              e.target.value = ""; // picking the same file again still fires onChange
            }}
          />
          <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-600">Drag & drop images here or click to browse</p>
          <p className="text-xs text-gray-500 mt-1">Upload up to {MAX_LISTING_IMAGES} images (JPEG, PNG, etc.)</p>
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-4">
          {images.map((image) => (
            <div key={image.id} className="relative group">
              {/* Only the preview is a small copy; `image.url` stays the original, which is what gets saved */}
              <img {...thumbnailPhotoProps(image.url)} alt="Preview" className="w-full h-32 object-cover rounded-md" />
              <button
                type="button"
                aria-label="Remove photo"
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange((prev) => prev.filter((img) => img.id !== image.id));
                }}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
