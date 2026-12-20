import { FileText, X } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { MAX_ATTACHMENTS } from "@/constants/messaging";
import { formatBytes } from "../attachments";

const PROBLEM_KEYS = {
  type: "messages.fileTypeProblem",
  size: "messages.fileSizeProblem",
  empty: "messages.fileEmptyProblem",
  count: "messages.fileCountProblem",
};

/**
 * The files waiting to be sent, above the text box (FE-3.6.7): thumbnails for pictures, tiles for
 * documents, each with ×; and why any were refused. `pending` from usePendingFiles. Upload progress
 * shows in the message's bubble once sent.
 */
export default function AttachmentPreview({ pending }) {
  const { t } = useI18n();
  const { items, problems } = pending;
  if (!items.length && !problems.length) return null;

  return (
    <div className="space-y-2 px-1 pb-2">
      {problems.length > 0 && (
        <div role="alert" className="flex items-start gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          <ul className="min-w-0 flex-1 space-y-0.5">
            {problems.map((problem, i) => (
              <li key={i}>
                {t(PROBLEM_KEYS[problem.code]).replace("{name}", problem.name).replace("{max}", MAX_ATTACHMENTS)}
              </li>
            ))}
          </ul>
          <button type="button" onClick={pending.dismissProblems} aria-label={t("messages.close")} className="rounded p-0.5 hover:bg-red-100">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {items.length > 0 && (
        <ul className="scrollbar-themed flex gap-2 overflow-x-auto pb-1" aria-label={t("messages.filesToSend")}>
          {items.map((item) => (
            <li key={item.id} className="relative shrink-0">
              {item.preview ? (
                <img src={item.preview} alt={item.file.name} className="h-16 w-16 rounded-md border border-gray-200 object-cover" />
              ) : (
                <div className="flex h-16 w-36 items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-2">
                  <FileText className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-gray-900">{item.file.name}</span>
                    <span className="block text-xs text-gray-500">{formatBytes(item.file.size)}</span>
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => pending.remove(item.id)}
                aria-label={t("messages.removeFile").replace("{name}", item.file.name)}
                className="absolute -right-1.5 -top-1.5 rounded-full bg-ink p-0.5 text-white shadow hover:bg-ink-hover"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
