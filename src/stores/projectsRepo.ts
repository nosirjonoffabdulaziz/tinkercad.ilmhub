import type { Project } from '../types';

/**
 * Local project persistence in IndexedDB (database "ilmhub-circuits", store "projects").
 * Falls back to an in-memory map if IndexedDB is unavailable (e.g. some private modes).
 */
const DB = 'ilmhub-circuits';
const STORE = 'projects';
const VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;
const memory = new Map<string, Project>();
export let storageAvailable = typeof indexedDB !== 'undefined';

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const st = db.createObjectStore(STORE, { keyPath: 'id' });
          st.createIndex('updatedAt', 'updatedAt');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IndexedDB blocked'));
    } catch (e) {
      reject(e);
    }
  });
  dbPromise.catch(() => {
    storageAvailable = false;
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export async function listProjects(): Promise<Project[]> {
  try {
    const all = await tx<Project[]>('readonly', (s) => s.getAll() as IDBRequest<Project[]>);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [...memory.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

export async function getProject(id: string): Promise<Project | undefined> {
  try {
    return await tx<Project | undefined>('readonly', (s) => s.get(id) as IDBRequest<Project | undefined>);
  } catch {
    return memory.get(id);
  }
}

export async function saveProject(p: Project): Promise<void> {
  const copy: Project = JSON.parse(JSON.stringify(p));
  try {
    await tx('readwrite', (s) => s.put(copy));
  } catch {
    memory.set(copy.id, copy);
  }
}

export async function deleteProject(id: string): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete(id));
  } catch {
    memory.delete(id);
  }
}
