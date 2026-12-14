import { Dialog } from "radix-ui";
import { Download, X } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";

/**
 * Full-screen view of a picture from a chat (FE-3.6.8). `image`: { url, name } (a decrypted
 * picture, see AttachmentsProvider) or null when closed.
 */
export default function AttachmentViewer({ image, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog.Root open={Boolean(image)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/90" />
        <Dialog.Content className="fixed inset-0 z-50 flex flex-col focus:outline-none" aria-describedby={undefined}>
          <div className="flex items-center gap-3 px-4 py-3 text-white">
            <Dialog.Title className="min-w-0 flex-1 truncate text-sm font-medium">{image?.name}</Dialog.Title>
            <a
              href={image?.url}
              download={image?.name}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-white/10"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {t("messages.download")}
            </a>
            <Dialog.Close className="rounded-full p-2 hover:bg-white/10" aria-label={t("messages.close")}>
              <X className="h-5 w-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center p-4" onClick={onClose}>
            {image && (
              <img
                src={image.url}
                alt={image.name}
                className="max-h-full max-w-full object-contain"
                onClick={(event) => event.stopPropagation()}
              />
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
