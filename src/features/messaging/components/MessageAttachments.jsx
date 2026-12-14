import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, ImageOff, Loader2, RotateCw } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { formatBytes } from "../attachments";
import { useAttachments } from "../attachmentsContext";
import AttachmentViewer from "./AttachmentViewer";

const isImage = (file) => /^image\/(png|jpeg|webp)$/.test(file.mime ?? "");

/** Box size for a picture: its own shape, between square-ish limits, at most 240 px wide. */
function boxStyle(file) {
  const ratio = file.width && file.height ? Math.min(Math.max(file.height / file.width, 0.5), 1.5) : 0.75;
  return { width: 240, maxWidth: "100%", aspectRatio: `1 / ${ratio}` };
}

/**
 * A picture in a bubble (FE-3.6.8). While sending: the local file. Sent: downloaded and decrypted
 * when it scrolls into view (AttachmentsProvider), then opens full screen on click.
 */
function ImageAttachment({ file, progress, onOpen }) {
  const { t } = useI18n();
  const attachments = useAttachments();
  const box = useRef(null);
  const [state, setState] = useState({ status: "idle", image: null });
  const localUrl = useMemo(() => (file.local ? URL.createObjectURL(file.local) : null), [file.local]);
  useEffect(() => () => localUrl && URL.revokeObjectURL(localUrl), [localUrl]);

  const load = () => {
    setState({ status: "loading", image: null });
    attachments
      .open(file)
      .then((image) => setState({ status: "ready", image }))
      .catch((error) => setState({ status: error?.code === "BAD_FILE" ? "bad" : "error", image: null }));
  };

  const loadLatest = useRef(load);
  useEffect(() => {
    loadLatest.current = load;
  });

  useEffect(() => {
    if (localUrl || !file.id || !attachments) return undefined;
    const el = box.current;
    let started = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!started && entries.some((e) => e.isIntersecting)) {
          started = true;
          observer.disconnect();
          loadLatest.current();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [file.id, localUrl, attachments]);

  const src = localUrl ?? state.image?.url;
  return (
    <div ref={box} className="relative overflow-hidden rounded-lg bg-black/10" style={boxStyle(file)}>
      {src ? (
        <button
          type="button"
          disabled={!state.image}
          onClick={() => onOpen(state.image)}
          className="block h-full w-full"
          aria-label={t("messages.openPhoto").replace("{name}", file.name)}
        >
          <img src={src} alt={file.name} className="h-full w-full object-cover" />
        </button>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-current opacity-80">
          {state.status === "error" ? (
            <button type="button" onClick={load} className="flex flex-col items-center gap-1 text-xs font-medium">
              <RotateCw className="h-5 w-5" aria-hidden="true" />
              {t("messages.loadFileFailed")}
            </button>
          ) : state.status === "bad" ? (
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs">
              <ImageOff className="h-5 w-5" aria-hidden="true" />
              {t("messages.badFile")}
            </span>
          ) : (
            <Loader2 className="h-5 w-5 animate-spin" aria-label={t("messages.loading")} />
          )}
        </div>
      )}
      {progress != null && (
        <span className="absolute inset-x-2 bottom-2 h-1.5 overflow-hidden rounded-full bg-black/30">
          <span className="block h-full bg-white" style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
      )}
    </div>
  );
}

/** A document in a bubble (FE-3.6.8): name and size; click downloads and decrypts, then saves it. */
function FileAttachment({ file, mine, progress }) {
  const { t } = useI18n();
  const attachments = useAttachments();
  const [state, setState] = useState("idle"); // idle | saving | error | bad
  const size = formatBytes(file.plainSize ?? file.size);
  const canSave = Boolean(file.id && attachments);

  const save = () => {
    setState("saving");
    attachments
      .save(file)
      .then(() => setState("idle"))
      .catch((error) => setState(error?.code === "BAD_FILE" ? "bad" : "error"));
  };

  const content = (
    <>
      {state === "saving" ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <FileText className="h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-medium">{file.name}</span>
        <span className={`block text-xs ${mine ? "text-white/80" : "text-gray-500"}`}>
          {state === "error" ? t("messages.loadFileFailed") : state === "bad" ? t("messages.badFile") : size}
        </span>
        {progress != null && (
          <span className="mt-1 block h-1 overflow-hidden rounded-full bg-black/20">
            <span className="block h-full bg-current" style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        )}
      </span>
    </>
  );
  const box = `flex w-full items-center gap-2 rounded-md px-2 py-1.5 ${mine ? "bg-white/15" : "bg-surface"}`;
  if (!canSave) return <div className={box}>{content}</div>;
  return (
    <button
      type="button"
      onClick={save}
      disabled={state === "saving" || state === "bad"}
      className={`${box} hover:opacity-90`}
      aria-label={t("messages.downloadFile").replace("{name}", file.name)}
    >
      {content}
    </button>
  );
}

/**
 * The files of one message (FE-3.5.4, FE-3.6.8): pictures as pictures, other files as tiles.
 * `progress` (0–1) while sending.
 */
export default function MessageAttachments({ files, mine, progress }) {
  const [viewing, setViewing] = useState(null);
  const images = files.filter(isImage);
  const others = files.filter((file) => !isImage(file));
  return (
    <div className="space-y-1">
      {images.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {images.map((file, i) => (
            <ImageAttachment key={file.id ?? `local-${i}`} file={file} progress={progress} onOpen={setViewing} />
          ))}
        </div>
      )}
      {others.map((file, i) => (
        <FileAttachment key={file.id ?? `local-${i}`} file={file} mine={mine} progress={progress} />
      ))}
      <AttachmentViewer image={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
