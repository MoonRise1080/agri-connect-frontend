/**
 * Messaging data kept in this browser (FE-3.2.3; plan §3.2 "Encryption"): IndexedDB, one database.
 *
 * - identity:          my key pair for chat ({ userId, version, publicKey, privateKey }); the private
 *                      key is a non-extractable CryptoKey, so the page can use it but not read it.
 * - conversationKeys:  unlocked conversation keys (non-extractable), by "conversationId:version".
 * - messages:          decrypted messages, for searching message text (FE-3.3.4).
 * - drafts:            unsent text per chat (FE-3.6.9).
 *
 * Everything belongs to one logged-in user (`meta.owner`): opening it for another user wipes it
 * first. It is deleted on logout and whenever the app starts without a login (AuthProvider), so
 * nothing stays behind after a session ends.
 */

const DB_NAME = "agriconnect-messaging";
const DB_VERSION = 1;
const STORES = ["meta", "identity", "conversationKeys", "messages", "drafts"];

let connection = null; // { userId, db }
let opening = null; // { userId, promise } while a connection is being set up
let activeUser = null; // the logged-in user the store works for (activateMessagingStore)

/**
 * Lets the store work for `userId` (MessagingKeysProvider, when a session starts). Until then, and
 * after clearMessagingData(), every call is refused: a late write from a finished session (e.g. the
 * history download) can't recreate the database or touch the next user's data.
 */
export function activateMessagingStore(userId) {
  activeUser = userId;
}

/** Thrown (as `code`) when the store is used for a user who isn't logged in any more. */
export const STORE_INACTIVE = "STORE_INACTIVE";

function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore("meta");
      db.createObjectStore("identity", { keyPath: "userId" });
      db.createObjectStore("conversationKeys");
      db.createObjectStore("messages", { keyPath: "id" }).createIndex("conversationId", "conversationId");
      db.createObjectStore("drafts", { keyPath: "conversationId" });
    };
    req.onsuccess = () => {
      const db = req.result;
      // Another tab deleting the database (logout there) must not be blocked by us.
      db.onversionchange = () => {
        db.close();
        connection = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("The messaging store is busy in another tab."));
  });
}

/** Runs `work(stores)` in one transaction over the named stores; resolves with its result. */
async function run(userId, names, mode, work) {
  if (userId == null || userId !== activeUser) {
    throw Object.assign(new Error("Messaging store is not active for this user."), { code: STORE_INACTIVE });
  }
  const db = await database(userId);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, mode);
    const stores = Object.fromEntries(names.map((name) => [name, tx.objectStore(name)]));
    let result;
    Promise.resolve(work(stores)).then((value) => {
      result = value;
    }, reject);
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** The database, opened for `userId`. Data of a different user is wiped first. */
function database(userId) {
  if (connection?.userId === userId) return Promise.resolve(connection.db);
  if (opening?.userId === userId) return opening.promise;

  const promise = claim(userId).finally(() => {
    if (opening?.promise === promise) opening = null;
  });
  opening = { userId, promise };
  return promise;
}

async function claim(userId) {
  const db = connection?.db ?? (await openDatabase());
  const tx = db.transaction(STORES, "readwrite");
  const meta = tx.objectStore("meta");
  const owner = await request(meta.get("owner"));
  if (owner !== userId) {
    STORES.forEach((name) => tx.objectStore(name).clear());
    meta.put(userId, "owner");
  }
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  connection = { userId, db };
  return db;
}

export function getIdentity(userId) {
  return run(userId, ["identity"], "readonly", ({ identity }) => request(identity.get(userId)));
}

export function saveIdentity(identity) {
  return run(identity.userId, ["identity"], "readwrite", ({ identity: store }) => request(store.put(identity)));
}

export function deleteIdentity(userId) {
  return run(userId, ["identity"], "readwrite", ({ identity }) => request(identity.delete(userId)));
}

export function getConversationKey(userId, conversationId, version) {
  return run(userId, ["conversationKeys"], "readonly", ({ conversationKeys }) =>
    request(conversationKeys.get(`${conversationId}:${version}`)),
  );
}

export function saveConversationKey(userId, conversationId, version, key) {
  return run(userId, ["conversationKeys"], "readwrite", ({ conversationKeys }) =>
    request(conversationKeys.put(key, `${conversationId}:${version}`)),
  );
}

/*
 * Decrypted messages, for searching message text (FE-3.3.4). One record per message:
 * { id, conversationId, senderId, mine, text, fileNames, createdAt }.
 */

export function saveMessageRecords(userId, records) {
  if (!records.length) return Promise.resolve();
  return run(userId, ["messages"], "readwrite", ({ messages }) => {
    records.forEach((record) => messages.put(record));
  });
}

export function deleteMessageRecords(userId, ids) {
  if (!ids.length) return Promise.resolve();
  return run(userId, ["messages"], "readwrite", ({ messages }) => {
    ids.forEach((id) => messages.delete(id));
  });
}

/** Deletes a chat's records, all of them or only those with id ≤ `upToId` (chat cleared). */
export function deleteConversationRecords(userId, conversationId, upToId = Infinity) {
  return run(userId, ["messages"], "readwrite", ({ messages }) =>
    eachRecord(messages.index("conversationId").openCursor(IDBKeyRange.only(conversationId)), (cursor) => {
      if (cursor.value.id <= upToId) cursor.delete();
    }),
  );
}

/** Deletes the records of every chat not in `keepIds` (chats deleted or gone). */
export function deleteRecordsExcept(userId, keepIds) {
  return run(userId, ["messages"], "readwrite", ({ messages }) =>
    eachRecord(messages.openCursor(), (cursor) => {
      if (!keepIds.has(cursor.value.conversationId)) cursor.delete();
    }),
  );
}

/** Records for which `matches(record)` is true, newest first, at most `limit`. */
export function findMessageRecords(userId, matches, limit) {
  return run(userId, ["messages"], "readonly", ({ messages }) => {
    const found = [];
    return eachRecord(messages.openCursor(null, "prev"), (cursor) => {
      if (matches(cursor.value)) found.push(cursor.value);
      return found.length < limit;
    }).then(() => found);
  });
}

/** Walks a cursor; `step(cursor)` returning false stops early. */
function eachRecord(cursorRequest, step) {
  return new Promise((resolve, reject) => {
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor || step(cursor) === false) return resolve();
      cursor.continue();
    };
    cursorRequest.onerror = () => reject(cursorRequest.error);
  });
}

/* Small values: the history download's progress per chat ("history:<id>"), renewal checks. */

export function getMeta(userId, key) {
  return run(userId, ["meta"], "readonly", ({ meta }) => request(meta.get(key)));
}

export function setMeta(userId, key, value) {
  return run(userId, ["meta"], "readwrite", ({ meta }) => request(meta.put(value, key)));
}

/* Drafts: unsent text per chat (FE-3.6.9). */

export async function getDraft(userId, conversationId) {
  const draft = await run(userId, ["drafts"], "readonly", ({ drafts }) => request(drafts.get(conversationId)));
  return draft?.text ?? "";
}

export function saveDraft(userId, conversationId, text) {
  return run(userId, ["drafts"], "readwrite", ({ drafts }) =>
    request(text ? drafts.put({ conversationId, text }) : drafts.delete(conversationId)),
  );
}

/**
 * Deletes everything (logout, or no login at startup). Never throws: a browser without
 * IndexedDB (or private mode) simply has nothing stored.
 */
export async function clearMessagingData() {
  activeUser = null;
  try {
    await opening?.promise.catch(() => {});
    connection?.db.close();
    connection = null;
    await new Promise((resolve) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = resolve;
      req.onerror = resolve;
      req.onblocked = resolve; // finishes once the other tabs close their connection
    });
  } catch {
    // No IndexedDB here: nothing to clear
  }
}
