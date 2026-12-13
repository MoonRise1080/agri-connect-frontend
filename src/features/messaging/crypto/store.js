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

/**
 * Deletes everything (logout, or no login at startup). Never throws: a browser without
 * IndexedDB (or private mode) simply has nothing stored.
 */
export async function clearMessagingData() {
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
