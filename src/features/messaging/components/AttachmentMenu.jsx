import { useRef } from "react";
import { DropdownMenu } from "radix-ui";
import { Camera, FileText, Image as ImageIcon, Plus } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { DOCUMENT_ACCEPT, IMAGE_ACCEPT } from "../attachments";
import useTouchScreen from "../hooks/useTouchScreen";

/**
 * The + menu left of the text box (FE-3.6.2; E9): Photo, Document, and Camera on phones.
 * Picked files go to `onFiles(FileList)` (checked there, see usePendingFiles).
 */
export default function AttachmentMenu({ onFiles, disabled = false }) {
  const { t } = useI18n();
  const touch = useTouchScreen();
  const photo = useRef(null);
  const document = useRef(null);
  const camera = useRef(null);

  const picked = (event) => {
    onFiles(event.target.files);
    event.target.value = ""; // the same file can be picked again
  };
  const item =
    "flex cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-gray-800 outline-none data-[highlighted]:bg-green-50 data-[highlighted]:text-green-800";

  return (
    <>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label={t("messages.attach")}
            className="shrink-0 rounded-full p-2.5 text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content side="top" align="start" sideOffset={6} className="z-50 min-w-44 rounded-lg border border-gray-200 bg-surface p-1 shadow-lg">
            <DropdownMenu.Item className={item} onSelect={() => photo.current.click()}>
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              {t("messages.attachPhoto")}
            </DropdownMenu.Item>
            <DropdownMenu.Item className={item} onSelect={() => document.current.click()}>
              <FileText className="h-4 w-4" aria-hidden="true" />
              {t("messages.attachDocument")}
            </DropdownMenu.Item>
            {touch && (
              <DropdownMenu.Item className={item} onSelect={() => camera.current.click()}>
                <Camera className="h-4 w-4" aria-hidden="true" />
                {t("messages.attachCamera")}
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <input ref={photo} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={picked} />
      <input ref={document} type="file" accept={DOCUMENT_ACCEPT} multiple hidden onChange={picked} />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={picked} />
    </>
  );
}
