import type { FaqCase } from "../types/faq";

const DB_NAME = "k1-faq-tool";
const DB_VERSION = 2;
const FAQ_STORE = "faqs";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      const store = db.objectStoreNames.contains(FAQ_STORE)
        ? request.transaction!.objectStore(FAQ_STORE)
        : db.createObjectStore(FAQ_STORE, { keyPath: "id" });

      if (!store.indexNames.contains("sourceId")) {
        store.createIndex("sourceId", "sourceId", { unique: false });
      }
      if (!store.indexNames.contains("portalName")) {
        store.createIndex("portalName", "portalName", { unique: false });
      }
      if (!store.indexNames.contains("inquiryType")) {
        store.createIndex("inquiryType", "inquiryType", { unique: false });
      }
      if (!store.indexNames.contains("roleType")) {
        store.createIndex("roleType", "roleType", { unique: false });
      }
      if (!store.indexNames.contains("registeredDate")) {
        store.createIndex("registeredDate", "registeredDate", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FAQ_STORE, mode);
    const store = transaction.objectStore(FAQ_STORE);
    const request = run(store);
    let result: T | undefined;

    if (request) {
      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => reject(request.error);
    }

    transaction.oncomplete = () => {
      db.close();
      resolve(result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function getAllFaqs(): Promise<FaqCase[]> {
  const faqs = await withStore<FaqCase[]>("readonly", (store) => store.getAll());
  return faqs ?? [];
}

export async function saveFaq(faq: FaqCase): Promise<void> {
  await withStore<IDBValidKey>("readwrite", (store) => store.put(faq));
}

export async function saveFaqs(faqs: FaqCase[]): Promise<void> {
  await withStore<void>("readwrite", (store) => {
    faqs.forEach((faq) => store.put(faq));
  });
}

export async function deleteFaq(id: string): Promise<void> {
  await withStore<undefined>("readwrite", (store) => store.delete(id));
}

export async function replaceFaqs(faqs: FaqCase[]): Promise<void> {
  await withStore<void>("readwrite", (store) => {
    store.clear();
    faqs.forEach((faq) => store.put(faq));
  });
}
