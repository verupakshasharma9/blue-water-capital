const DB_NAME = 'BlueWaterCapitalDB';
const DB_VERSION = 1;
const STORE_NAME = 'journal_entries';

export interface JournalEntry {
  id?: number;
  date: string;
  market: 'Nifty' | 'Bank Nifty';
  style: 'Option Buyer' | 'Option Seller';
  direction: 'Long' | 'Short';
  indexPrice: number;
  entryPremium: number;
  strike: string;
  indexTarget: number;
  indexStop: number;
  premiumTarget: number;
  premiumStop: number;
  lots: number;
  capitalDeployed: number;
  maxLoss: number;
  expectedProfit: number;
  outcome: 'Win' | 'Loss' | 'Breakeven' | 'Pending';
  notes: string;
  screenshot?: string; // Base64 string
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('Failed to open database'));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

export const db = {
  async getAll(): Promise<JournalEntry[]> {
    const database = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        // Sort entries by date descending (newest first)
        const entries = request.result as JournalEntry[];
        entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        resolve(entries);
      };

      request.onerror = () => {
        reject(new Error('Failed to fetch journal entries'));
      };
    });
  },

  async add(entry: JournalEntry): Promise<number> {
    const database = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.add(entry);

      request.onsuccess = () => {
        resolve(request.result as number);
      };

      request.onerror = () => {
        reject(new Error('Failed to save journal entry'));
      };
    });
  },

  async delete(id: number): Promise<void> {
    const database = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to delete journal entry with id ${id}`));
      };
    });
  },

  async clearAll(): Promise<void> {
    const database = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error('Failed to clear journal database'));
      };
    });
  },

  async importData(entries: JournalEntry[]): Promise<void> {
    const database = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      // Clear existing records first
      const clearRequest = store.clear();

      clearRequest.onsuccess = () => {
        let completed = 0;
        let hasError = false;

        if (entries.length === 0) {
          resolve();
          return;
        }

        entries.forEach((entry) => {
          // Remove ID so they auto-increment fresh or preserve them? We preserve them if they exist
          const addRequest = store.add(entry);
          
          addRequest.onsuccess = () => {
            completed++;
            if (completed === entries.length && !hasError) {
              resolve();
            }
          };

          addRequest.onerror = () => {
            if (!hasError) {
              hasError = true;
              reject(new Error('Failed to import some journal entries'));
            }
          };
        });
      };

      clearRequest.onerror = () => {
        reject(new Error('Failed to clear database for import'));
      };
    });
  }
};
