import { useMockApi } from '../const/mock';

const storageKey = (key: string) => useMockApi ? 'mock:' + key : key;

export const storage = {
  get<T>(key: string, defaultValue?: T): T | null {
    try {
      const item = localStorage.getItem(storageKey(key));
      return item ? (JSON.parse(item) as T) : defaultValue ?? null;
    } catch {
      return defaultValue ?? null;
    }
  },

  set<T>(key: string, value: T): boolean {
    try {
      localStorage.setItem(storageKey(key), JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key: string): boolean {
    try {
      localStorage.removeItem(storageKey(key));
      return true;
    } catch {
      return false;
    }
  },

  clear(): boolean {
    try {
      if (useMockApi) {
        Object.keys(localStorage).filter(key => key.startsWith('mock:'))
          .forEach(key => localStorage.removeItem(key));
      } else {
        localStorage.clear();
      }
      return true;
    } catch {
      return false;
    }
  },
};
