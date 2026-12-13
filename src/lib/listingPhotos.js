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
