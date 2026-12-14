import { useCallback, useEffect, useRef, useState } from "react";
import { checkFiles, imageSize } from "../attachments";

let nextId = 0;

/**
 * Files picked, dropped or pasted for the next message (FE-3.6.7), checked before encrypting
 * (attachments.js: type by name and first bytes, 5 MB, at most 5).
 * → { items: [{ id, file, width, height, preview }], problems: [{ code, name }], add(files), remove(id),
 *     clear(), dismissProblems(), forSending() → [{ file, width, height }] }
 * `preview` is an object URL for pictures; they're released on remove / clear / unmount.
 */
export default function usePendingFiles() {
  const [items, setItems] = useState([]);
  const [problems, setProblems] = useState([]);
  const latest = useRef([]); // the same list as `items`, for the async and cleanup code
  const adding = useRef(Promise.resolve());

  useEffect(
    () => () => latest.current.forEach((item) => item.preview && URL.revokeObjectURL(item.preview)),
    [],
  );

  const add = useCallback((fileList) => {
    const files = [...(fileList ?? [])];
    if (!files.length) return adding.current;
    // One batch at a time, so the 5-file limit counts the files of the batch before
    adding.current = adding.current.then(async () => {
      const { accepted, problems: found } = await checkFiles(files, latest.current.length);
      const added = await Promise.all(
        accepted.map(async (file) => {
          const picture = file.type.startsWith("image/");
          const size = picture ? await imageSize(file) : null;
          return { id: ++nextId, file, width: size?.width ?? null, height: size?.height ?? null, preview: picture ? URL.createObjectURL(file) : null };
        }),
      );
      latest.current = [...latest.current, ...added];
      setItems(latest.current);
      setProblems(found);
    });
    return adding.current;
  }, []);

  const remove = useCallback((id) => {
    const item = latest.current.find((x) => x.id === id);
    if (item?.preview) URL.revokeObjectURL(item.preview);
    latest.current = latest.current.filter((x) => x.id !== id);
    setItems(latest.current);
  }, []);

  const clear = useCallback(() => {
    latest.current.forEach((item) => item.preview && URL.revokeObjectURL(item.preview));
    latest.current = [];
    setItems([]);
    setProblems([]);
  }, []);

  const dismissProblems = useCallback(() => setProblems([]), []);

  const forSending = useCallback(
    () => latest.current.map(({ file, width, height }) => (width && height ? { file, width, height } : file)),
    [],
  );

  return { items, problems, add, remove, clear, dismissProblems, forSending };
}
