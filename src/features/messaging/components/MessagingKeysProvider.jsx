import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/authContext";
import { getMyKeys } from "../api";
import { activateMessagingStore, deleteIdentity, getIdentity } from "../crypto/store";
import { KEYS_CANCELLED, KEYS_UNAVAILABLE, MessagingKeysContext } from "../messagingKeysContext";
import MessagingSetupDialog from "./MessagingSetupDialog";
import UnlockMessagesDialog from "./UnlockMessagesDialog";

const IDLE = { status: "idle", info: null, identity: null };

function failure(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

/**
 * Holds the logged-in user's chat keys (FE-3.2.4) and shows the setup / PIN dialogs when a page
 * asks for them (`requestKeys`). See useMessagingKeys() for what it provides.
 *
 * On login it asks the API whether chat is on (GET /messaging/keys/me) and looks for this user's
 * keys in IndexedDB. Keys from an older key pair (a reset elsewhere) are dropped, so the PIN is asked
 * again.
 */
export default function MessagingKeysProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState(IDLE);
  const [dialog, setDialog] = useState(null); // { kind: "setup" | "unlock", reason }
  const stateRef = useRef(IDLE);
  const waiting = useRef([]); // requestKeys() promises waiting for the dialog
  const generation = useRef(0); // ignores answers that arrive after a logout / user change
  const inFlight = useRef(null);

  const update = useCallback((next) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const settle = useCallback((fn) => {
    const list = waiting.current;
    waiting.current = [];
    list.forEach(fn);
  }, []);

  /** Loads the chat status; resolves to the new state. Concurrent calls share one request. */
  const load = useCallback(() => {
    if (!userId) return Promise.resolve(IDLE);
    if (inFlight.current) return inFlight.current;
    activateMessagingStore(userId); // logout (clearMessagingData) deactivates it

    const gen = generation.current;
    if (stateRef.current.status !== "ready") update({ ...stateRef.current, status: "loading" });

    const promise = (async () => {
      let next;
      try {
        const info = await getMyKeys();
        // Always open the store for this user: that also wipes another user's leftovers
        const local = await getIdentity(userId).catch(() => null);
        const current = info.has_keys && local && local.version === info.version && local.publicKey === info.public_key;
        const identity = current ? local : null;
        if (local && !current) await deleteIdentity(userId).catch(() => {}); // from an older key pair
        next = { status: !info.has_keys ? "off" : identity ? "ready" : "locked", info, identity };
      } catch {
        next = { status: "error", info: null, identity: null };
      }
      if (gen !== generation.current) return stateRef.current; // logged out meanwhile
      update(next);
      return next;
    })().finally(() => {
      inFlight.current = null;
    });

    inFlight.current = promise;
    return promise;
  }, [userId, update]);

  // A new login (or logout): start again.
  useEffect(() => {
    generation.current += 1;
    inFlight.current = null;
    settle((waiter) => waiter.reject(failure(KEYS_CANCELLED)));
    setDialog(null);
    update(IDLE);
    if (userId) load();
  }, [userId, load, settle, update]);

  const requestKeys = useCallback(
    async ({ reason } = {}) => {
      let current = stateRef.current;
      if (current.status !== "ready" && current.status !== "off" && current.status !== "locked") {
        current = await load();
      }
      if (current.status === "ready") return current.identity;
      if (current.status === "idle") throw failure(KEYS_CANCELLED);
      if (current.status === "error") throw failure(KEYS_UNAVAILABLE);

      return new Promise((resolve, reject) => {
        waiting.current.push({ resolve, reject });
        setDialog({ kind: current.status === "off" ? "setup" : "unlock", reason });
      });
    },
    [load],
  );

  const handleReady = useCallback(
    (identity) => {
      const info = stateRef.current.info ?? {};
      update({
        status: "ready",
        identity,
        info: { ...info, has_keys: true, has_backup: true, version: identity.version, public_key: identity.publicKey, locked_until: null },
      });
      setDialog(null);
      settle((waiter) => waiter.resolve(identity));
    },
    [settle, update],
  );

  const handleCancel = useCallback(() => {
    setDialog(null);
    settle((waiter) => waiter.reject(failure(KEYS_CANCELLED)));
  }, [settle]);

  // The server knows better (chat turned on in another tab, or not on after all): reload, switch dialog.
  const switchDialog = useCallback(
    async (kind) => {
      await load();
      setDialog((open) => (open ? { ...open, kind } : open));
    },
    [load],
  );

  const toUnlock = useCallback(() => switchDialog("unlock"), [switchDialog]);
  const toSetup = useCallback(() => switchDialog("setup"), [switchDialog]);

  const openChatSetup = useCallback(() => {
    requestKeys({ reason: "seller" }).catch(() => {});
  }, [requestKeys]);

  const offerChatSetup = useCallback(async () => {
    const current = await load(); // has_listings has just changed
    if (current.status === "off" && current.info?.has_listings) {
      setDialog({ kind: "setup", reason: "afterListing" });
    }
  }, [load]);

  const value = useMemo(
    () => ({ ...state, requestKeys, openChatSetup, offerChatSetup, reload: load }),
    [state, requestKeys, openChatSetup, offerChatSetup, load],
  );

  return (
    <MessagingKeysContext.Provider value={value}>
      {children}
      {userId && dialog?.kind === "setup" && (
        <MessagingSetupDialog
          userId={userId}
          reason={dialog.reason}
          onReady={handleReady}
          onCancel={handleCancel}
          onAlreadyOn={toUnlock}
        />
      )}
      {userId && dialog?.kind === "unlock" && (
        <UnlockMessagesDialog
          userId={userId}
          onReady={handleReady}
          onCancel={handleCancel}
          onNotOn={toSetup}
        />
      )}
    </MessagingKeysContext.Provider>
  );
}
