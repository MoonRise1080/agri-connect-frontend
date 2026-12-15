/** Photo helpers shared by both markets' list / edit dialogs and api.js files (BE-2.4). */

/** Picker items from a listing's `image_urls` (existing photos have no `file`). */
export function photosFromUrls(urls = []) {
  return urls.map((url, i) => ({ id: `existing-${i}`, url }));
}

/** Splits picker items into the URLs to keep (in order) and the new files to upload. */
export function splitPhotos(images) {
  return {
    keepUrls: images.filter((img) => !img.file).map((img) => img.url),
    newFiles: images.filter((img) => img.file).map((img) => img.file),
  };
}

/** Body of `POST /{produces|equipment}/{id}/images`: kept URLs (empty value to keep none) + new files. */
export function listingPhotosFormData(keepUrls, files) {
  const formData = new FormData();
  if (keepUrls.length === 0) formData.append("image_urls", "");
  keepUrls.forEach((url) => formData.append("image_urls[]", url));
  files.forEach((file) => formData.append("images[]", file));
  return formData;
}

const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;
const PHOTO_WIDTHS = [400, 800, 1200];

/**
 * `<img>` props for showing a listing or blog photo: Cloudinary sends a copy near the size shown (never
 * enlarged, lighter format) instead of the original, which can be several MB. Any other URL is used
 * as it is. `sizes` is the width shown, as in HTML; spread the result before `alt` and `className`.
 * For display only: the edit forms must send back the original URLs (the API refuses others).
 */
function photoProps(url, { sizes, loading = "lazy", widths = PHOTO_WIDTHS }) {
  const [, base, rest] = CLOUDINARY_UPLOAD.exec(url ?? "") ?? [];
  if (!base) return { loading, src: url };
  const sized = (width) => `${base}c_limit,w_${width},f_auto,q_auto/${rest}`;
  return {
    loading, // before src, and "lazy" is needed for sizes="auto"
    sizes,
    srcSet: widths.map((width) => `${sized(width)} ${width}w`).join(", "),
    src: sized(800),
  };
}

/** Market and blog cards. "auto": the browser uses the card's real width (grid or list view); others assume the full width. */
export const cardPhotoProps = (url) => photoProps(url, { sizes: "auto, 100vw" });

/** Details page, main photo: about 640 px beside the details on desktop, the full width below that. */
export const galleryPhotoProps = (url, loading) =>
  photoProps(url, { sizes: "(min-width: 1024px) 640px, 100vw", loading });

/** Blog post, top image: up to 864 px wide, loaded at once. */
export const articlePhotoProps = (url) =>
  photoProps(url, { sizes: "(min-width: 896px) 864px, 100vw", loading: "eager" });

/** Small thumbnails (the 400 px copy is enough): details page strip, listing card in chat, edit form previews (also blog). */
export const thumbnailPhotoProps = (url) => photoProps(url, { sizes: "80px" });

/** Full-screen viewer: all photos load at once, so swiping doesn't show an empty screen. */
export const fullScreenPhotoProps = (url) =>
  photoProps(url, { sizes: "100vw", loading: "eager", widths: [...PHOTO_WIDTHS, 2000] });
