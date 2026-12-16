import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** Shared AsyncStorage adapter for every persisted store. */
export const appStorage = createJSONStorage(() => AsyncStorage);

let idCounter = 0;
/** Short unique id for things created on-device (applications, messages…). */
export const newId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${(idCounter++).toString(36)}`;
