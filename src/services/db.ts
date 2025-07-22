/**
 * @fileOverview A service to handle all IndexedDB operations.
 * This ensures that the application state is persisted locally in the browser,
 * allowing data to be saved even if the app is closed or reloaded.
 */

import { openDB, type IDBPDatabase } from 'idb';
import type { DataItem } from '@/components/Feed';

const DB_NAME = 'ward-survival-db';
const DB_VERSION = 1;
const STORE_NAME = 'dataItems';

let dbPromise: Promise<IDBPDatabase<unknown>> | null = null;

const getDb = (): Promise<IDBPDatabase<unknown>> => {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
};

export const db = {
  async getAllItems(): Promise<DataItem[]> {
    const db = await getDb();
    const items = await db.getAll(STORE_NAME);
    // Return sorted by timestamp descending to show newest first
    return items.sort((a, b) => b.timestamp - a.timestamp);
  },

  async addItem(item: DataItem): Promise<void> {
    const db = await getDb();
    await db.put(STORE_NAME, item);
  },

  async deleteItem(id: string): Promise<void> {
    const db = await getDb();
    await db.delete(STORE_NAME, id);
  },

  async clearAllItems(): Promise<void> {
    const db = await getDb();
    await db.clear(STORE_NAME);
  },
};
