// Encrypted storage for tokens and sensitive values. Never AsyncStorage.

import * as SecureStore from 'expo-secure-store';

export const secureStore = {
  get(key: string): Promise<string | null> {
    return SecureStore.getItemAsync(key);
  },
  set(key: string, value: string): Promise<void> {
    return SecureStore.setItemAsync(key, value);
  },
  remove(key: string): Promise<void> {
    return SecureStore.deleteItemAsync(key);
  },
};
