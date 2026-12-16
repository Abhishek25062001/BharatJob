import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AppNotification } from '../types';
import { buildSeedNotifications } from '../data/seed';
import { appStorage, newId } from './storage';

export type NewNotification = Omit<AppNotification, 'id' | 'createdAt' | 'read'>;

interface NotificationsState {
  notifications: AppNotification[];

  add: (n: NewNotification) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  reset: () => void;
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set) => ({
      notifications: buildSeedNotifications(),

      add: (n) =>
        set((s) => ({
          notifications: [
            { ...n, id: newId('n'), createdAt: new Date().toISOString(), read: false },
            ...s.notifications,
          ],
        })),
      markRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      markAllRead: () =>
        set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      remove: (id) =>
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
      reset: () => set({ notifications: buildSeedNotifications() }),
    }),
    { name: 'bj-notifications', storage: appStorage, version: 1 },
  ),
);

export const selectUnreadNotifications = (s: NotificationsState) =>
  s.notifications.filter((n) => !n.read).length;
