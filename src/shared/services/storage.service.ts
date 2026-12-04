import { createMMKV } from 'react-native-mmkv';

export const storage = createMMKV();

export const StorageService = {
  set: (key: string, value: string): void => {
    storage.set(key, value);
  },
  get: (key: string): string | undefined => storage.getString(key),
  remove: (key: string): void => {
    storage.remove(key);
  },
};
