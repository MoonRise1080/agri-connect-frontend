import { useEffect, useMemo, useRef } from "react";
import { downloadAttachment } from "../api";
import { downloadName, kindOf } from "../attachments";
import { AttachmentsContext } from "../attachmentsContext";
import { decryptFile } from "../crypto/cipher";

/**
 * Downloads, decrypts and checks the attachments of one open chat (FE-3.6.8), each at most once.
 * The decrypted files live only in memory (object URLs) and are released when the chat closes.
 * A file whose first bytes don't match an allowed type is refused (code "BAD_FILE"), so nothing is
 * ever shown or saved as something it isn't.
 */
export default function AttachmentsProvider({ children }) {
  const cache = useRef(new Map()); // file id → Promise<opened>
  const urls = useRef([]);

  useEffect(() => {
    const opened = urls.current;
    const files = cache.current;
    return () => {
      opened.forEach((url) => URL.revokeObjectURL(url));
      files.clear();
    };
  }, []);

  const value = useMemo(() => {
    const open = (file) => {
      if (!file?.id || !file.key || !file.iv) return Promise.reject(Object.assign(new Error("No key"), { code: "BAD_FILE" }));
      if (!cache.current.has(file.id)) {
        const work = (async () => {
          const encrypted = await downloadAttachment(file.url);
          const plain = await decryptFile(encrypted, file.key, file.iv);
          const kind = kindOf(file.name, plain);
          if (!kind) throw Object.assign(new Error("Not an allowed file"), { code: "BAD_FILE" });
          // Pictures get their real type (for <img>); other files are only ever downloaded
          const blob = new Blob([plain], { type: kind.image ? kind.mime : "application/octet-stream" });
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          return { url, ...kind, name: downloadName(file.name, kind.ext) };
        })();
        work.catch(() => cache.current.delete(file.id)); // a failed download can be tried again
        cache.current.set(file.id, work);
      }
      return cache.current.get(file.id);
    };

    const save = async (file) => {
      const opened = await open(file);
      const link = document.createElement("a");
      link.href = opened.url;
      link.download = opened.name;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      return opened;
    };

    return { open, save };
  }, []);

  return <AttachmentsContext.Provider value={value}>{children}</AttachmentsContext.Provider>;
}
