import { useState, useEffect, useCallback } from 'react';
import { notificationService } from '../services/notificationService';
import { useAuth } from './useAuth';
import type { AppNotification } from '../types';

export interface UseNotificationsReturn {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  refresh: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

export const useNotifications = (): UseNotificationsReturn => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { state: authState } = useAuth();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const all = await notificationService.getAll();
      setNotifications(all);
      const count = all.filter(n => !n.read).length;
      setUnreadCount(count);
    } catch (err) {
      console.error('Error loading notifications:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    await load();
  }, [load]);

  const markAsRead = useCallback(async (id: string) => {
    await notificationService.markAsRead(id);
    await load();
  }, [load]);

  const markAllAsRead = useCallback(async () => {
    await notificationService.markAllAsRead();
    await load();
  }, [load]);

  const deleteNotification = useCallback(async (id: string) => {
    await notificationService.deleteNotification(id);
    await load();
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  // Subscribe to realtime
  useEffect(() => {
    if (authState.user) {
      notificationService.subscribeToRealtime(authState.user.id);

      // Polling para atualizar contagem (realtime events adicionam ao storage)
      const interval = setInterval(load, 30000);

      return () => {
        notificationService.unsubscribeFromRealtime();
        clearInterval(interval);
      };
    }
  }, [authState.user, load]);

  return {
    notifications,
    unreadCount,
    loading,
    refresh,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };
};
