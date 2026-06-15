import { DEMO_STORAGE_KEY } from "./constants";
import { createSeedData, type DemoStoreData } from "./seed";

let memoryStore: DemoStoreData | null = null;

function loadFromStorage(): DemoStoreData | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoStoreData;
  } catch {
    return null;
  }
}

function persist(store: DemoStoreData): void {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
}

export function getStore(): DemoStoreData {
  if (memoryStore) return memoryStore;

  const stored = loadFromStorage();
  if (stored) {
    memoryStore = stored;
    return memoryStore;
  }

  memoryStore = createSeedData();
  persist(memoryStore);
  return memoryStore;
}

export function saveStore(store: DemoStoreData): void {
  memoryStore = store;
  persist(store);
}

export function resetDemoData(): DemoStoreData {
  localStorage.removeItem(DEMO_STORAGE_KEY);
  memoryStore = createSeedData();
  persist(memoryStore);
  return memoryStore;
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function generateShareId(): string {
  return `share-${crypto.randomUUID().slice(0, 8)}`;
}

type TableName = keyof Pick<
  DemoStoreData,
  "entries" | "profiles" | "categories" | "files" | "entry_access_logs" | "entry_saves"
>;

export function getTable<K extends TableName>(table: K): DemoStoreData[K] {
  return getStore()[table];
}

export function setTable<K extends TableName>(table: K, rows: DemoStoreData[K]): void {
  const store = getStore();
  store[table] = rows;
  saveStore(store);
}
