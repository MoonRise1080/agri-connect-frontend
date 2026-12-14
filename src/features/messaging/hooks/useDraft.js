import { useCallback, useEffect, useRef, useState } from "react";
import { getDraft, saveDraft } from "../crypto/store";
import { useMessagingKeys } from "../messagingKeysContext";

const SAVE_DELAY_MS = 400;

/**
 * Unsent text of one chat (FE-3.3.4, FE-3.6.9; E7), kept in IndexedDB (removed on logout).
 * Saved shortly after typing stops, and when the chat changes or closes.
 * → { text, setText, clear, ready (false until the saved draft is loaded) }
 */
export default function useDraft(conversationId) {
  const { identity } = useMessagingKeys();
  const userId = identity?.userId ?? null;
  const [text, setTextState] = useState("");
  const [ready, setReady] = useState(false);
  const pending = useRef(null); // { userId, conversationId, text, timer }

  const flush = useCallback(() => {
    const draft = pending.current;
    if (!draft) return;
    clearTimeout(draft.timer);
    pending.current = null;
    saveDraft(draft.userId, draft.conversationId, draft.text).catch(() => {});
  }, []);

  useEffect(() => {
    setTextState("");
    setReady(false);
    if (!userId || !conversationId) return undefined;
    let current = true;
    getDraft(userId, conversationId)
      .catch(() => "")
      .then((saved) => {
        if (!current) return;
        setTextState(saved);
        setReady(true);
      });
    return () => {
      current = false;
      flush();
    };
  }, [userId, conversationId, flush]);

  const setText = useCallback(
    (value) => {
      setTextState(value);
      if (!userId || !conversationId) return;
      clearTimeout(pending.current?.timer);
      pending.current = { userId, conversationId, text: value, timer: setTimeout(flush, SAVE_DELAY_MS) };
    },
    [userId, conversationId, flush],
  );

  const clear = useCallback(() => setText(""), [setText]);

  return { text, setText, clear, ready };
}
