import { createContext, useContext } from "react";

/**
 * Opening attachments of the open chat (FE-3.6.8): provided by AttachmentsProvider (in ChatPane).
 * → { open(file) → Promise<{ url, ext, mime, image, name }>, save(file) → Promise }
 */
export const AttachmentsContext = createContext(null);

export function useAttachments() {
  return useContext(AttachmentsContext);
}
