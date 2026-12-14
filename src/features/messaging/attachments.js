/**
 * Attachment rules in the browser (FE-3.6.7, FE-3.6.8; plan §3.2, backend config/messaging.php):
 * up to 5 files of 5 MB, png / jpg / jpeg / webp / pdf / doc / docx / xls / xlsx. Files are checked
 * before they're encrypted, and again after they're downloaded and decrypted (by their first bytes,
 * not their name), so a file that isn't what it claims is never shown as an image.
 */
import { ATTACHMENT_TYPES, MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS } from "@/constants/messaging";

/** extension → what its first bytes look like, its MIME type, and whether it's shown as a picture */
const KINDS = {
  png: { magic: "png", mime: "image/png", image: true },
  jpg: { magic: "jpeg", mime: "image/jpeg", image: true },
  jpeg: { magic: "jpeg", mime: "image/jpeg", image: true },
  webp: { magic: "webp", mime: "image/webp", image: true },
  pdf: { magic: "pdf", mime: "application/pdf", image: false },
  doc: { magic: "ole", mime: "application/msword", image: false },
  xls: { magic: "ole", mime: "application/vnd.ms-excel", image: false },
  docx: { magic: "zip", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", image: false },
  xlsx: { magic: "zip", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", image: false },
};

export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp";
export const DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx";

/** "photo.JPG" → "jpg" */
export function extensionOf(name = "") {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return match ? match[1].toLowerCase() : "";
}

/** What the first bytes say the file is: "png" | "jpeg" | "webp" | "pdf" | "ole" | "zip" | null. */
export function sniff(bytes) {
  const b = new Uint8Array(bytes.slice ? bytes.slice(0, 12) : bytes);
  const starts = (...values) => values.every((v, i) => b[i] === v);
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (starts(0xff, 0xd8, 0xff)) return "jpeg";
  if (starts(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  if (starts(0x25, 0x50, 0x44, 0x46)) return "pdf"; // %PDF
  if (starts(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) return "ole"; // old Word / Excel
  if (starts(0x50, 0x4b, 0x03, 0x04)) return "zip"; // docx / xlsx
  return null;
}

/**
 * The file's kind when its name and its first bytes agree on an allowed type, else null.
 * → { ext, mime, image }
 */
export function kindOf(name, bytes) {
  const ext = extensionOf(name);
  const kind = KINDS[ext];
  if (!kind || !ATTACHMENT_TYPES.includes(ext) || sniff(bytes) !== kind.magic) return null;
  return { ext, mime: kind.mime, image: kind.image };
}

/**
 * Checks picked, dropped or pasted files before encrypting (FE-3.6.7).
 * `alreadyPicked`: how many are waiting in the composer. → { accepted: File[], problems: [{ code, name }] }
 * codes: "type" (not allowed, or not what its name says), "size" (over 5 MB), "empty", "count" (over 5).
 */
export async function checkFiles(files, alreadyPicked = 0) {
  const accepted = [];
  const problems = [];
  for (const file of files) {
    if (alreadyPicked + accepted.length >= MAX_ATTACHMENTS) {
      problems.push({ code: "count", name: file.name });
      continue;
    }
    if (file.size === 0) {
      problems.push({ code: "empty", name: file.name });
      continue;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      problems.push({ code: "size", name: file.name });
      continue;
    }
    const head = await file.slice(0, 12).arrayBuffer();
    if (!kindOf(file.name, head)) {
      problems.push({ code: "type", name: file.name });
      continue;
    }
    accepted.push(file);
  }
  return { accepted, problems };
}

/** Width and height of a picture (sent inside the encrypted content, for the bubble's layout). */
export async function imageSize(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

/** A safe download name: no folders or odd characters, ending in the real extension. */
export function downloadName(name, ext) {
  const base = (name || "file").replace(/\.[a-z0-9]+$/i, "").replace(/[^\p{L}\p{N} ._-]+/gu, "_").slice(0, 100).trim();
  return `${base || "file"}.${ext}`;
}

/** "1.2 MB", "340 KB" */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return null;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
