import { useState, useEffect, useCallback } from 'react';
import { showRepository } from '../services';
import { createCalendarEvent, deleteCalendarEvent } from '../services/calendarService';
import { syncService } from '../services/syncService';
import { cloudShowRepository } from '../services/cloudShowRepository';
import { notificationService } from '../services/notificationService';
import { detectShowChanges, buildChangeNotificationBody } from '../utils/showChangeDetector';
import { useAuth } from './useAuth';
import type { Show, CreateShowDTO, UpdateShowDTO, OperationResult, ShowStatus } from '../types';

export interface UseShowsReturn {
  shows: Show[];
  loading: boolean;
  error: string | null;
  syncing: boolean;
  refresh: () => Promise<void>;
  createShow: (data: CreateShowDTO) => Promise<OperationResult<Show>>;
  updateShow: (id: string, data: UpdateShowDTO) => Promise<OperationResult<Show>>;
  deleteShow: (id: string) => Promise<OperationResult>;
  getShowById: (id: string) => Show | undefined;
  getShowsByDate: (date: string) => Promise<Show[]>;
  getShowsByMonth: (year: number, month: number) => Promise<Show[]>;
  getShowsByStatus: (status: ShowStatus) => Promise<Show[]>;
  getUpcomingShows: () => Promise<Show[]>;
  getPastShows: () => Promise<Show[]>;
  markAsPaid: (id: string, paidDate?: string) => Promise<OperationResult>;
  markAsCompleted: (id: string) => Promise<OperationResult>;
  syncNow: () => Promise<void>;
}

export const useShows = (): UseShowsReturn => {
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const { state: authState } = useAuth();

  const loadShows = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await showRepository.getAll();
      setShows(data);
    } catch (err) {
      setError('Erro ao carregar eventos');
      console.error('Error loading shows:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    await loadShows();
  }, [loadShows]);

  const syncNow = useCallback(async () => {
    if (!authState.user) return;
    try {
      setSyncing(true);
      await syncService.syncAll(authState.user.id);
      await loadShows();
    } catch (err) {
      console.error('Sync error:', err);
    } finally {
      setSyncing(false);
    }
  }, [authState.user, loadShows]);

  const backgroundSync = useCallback(async (show: Show) => {
    if (!authState.user) return;
    try {
      await syncService.syncShow(show, authState.user.id);
    } catch (err) {
      console.error('Background sync error:', err);
    }
  }, [authState.user]);

  const notifyParticipantsOfChange = useCallback(
    async (showId: string, oldShow: Show, updates: UpdateShowDTO) => {
      if (!oldShow.isShared || !authState.user) return;
      if (oldShow.ownerId && oldShow.ownerId !== authState.user.id) return;

      try {
        const changes = detectShowChanges(oldShow, updates);
        if (changes.length === 0) return;

        const isCancellation = updates.status === 'cancelled';
        const notifType = isCancellation ? 'show_cancelled' as const : 'show_updated' as const;
        const body = buildChangeNotificationBody(oldShow.title, changes);

        await notificationService.sendShowChangeNotifications(
          showId,
          oldShow.title,
          body,
          notifType,
          authState.user.id
        );
      } catch (err) {
        console.error('Error notifying participants:', err);
      }
    },
    [authState.user]
  );

  const createShow = useCallback(
    async (data: CreateShowDTO): Promise<OperationResult<Show>> => {
      try {
        const newShow = await showRepository.create(data);

        try {
          const calendarEvent = await createCalendarEvent({
            title: newShow.title,
            location: newShow.venueName,
            notes: newShow.notes || `Tocando para ${newShow.artistName}`,
            date: newShow.date,
            startTime: newShow.startTime,
            endTime: newShow.endTime,
          });

          if (calendarEvent.success && calendarEvent.eventId) {
            await showRepository.update(newShow.id, {
              calendarEventId: calendarEvent.eventId,
            });
          }
        } catch (calErr) {
          console.warn('Calendar integration failed:', calErr);
        }

        await refresh();
        backgroundSync(newShow);

        return {
          success: true,
          data: newShow,
          message: 'Evento cadastrado com sucesso!',
        };
      } catch (err) {
        console.error('Error creating show:', err);
        return { success: false, message: 'Erro ao cadastrar evento' };
      }
    },
    [refresh, backgroundSync]
  );

  const updateShow = useCallback(
    async (id: string, data: UpdateShowDTO): Promise<OperationResult<Show>> => {
      try {
        const oldShow = await showRepository.getById(id);
        const updated = await showRepository.update(id, data);
        if (!updated) {
          return { success: false, message: 'Evento não encontrado' };
        }
        await refresh();
        backgroundSync(updated);

        if (oldShow) {
          notifyParticipantsOfChange(id, oldShow, data);
        }

        return {
          success: true,
          data: updated,
          message: 'Evento atualizado com sucesso!',
        };
      } catch (err) {
        console.error('Error updating show:', err);
        return { success: false, message: 'Erro ao atualizar evento' };
      }
    },
    [refresh, backgroundSync, notifyParticipantsOfChange]
  );

  const deleteShow = useCallback(
    async (id: string): Promise<OperationResult> => {
      try {
        const show = await showRepository.getById(id);

        if (show?.calendarEventId) {
          try {
            await deleteCalendarEvent(show.calendarEventId);
          } catch (calErr) {
            console.warn('Failed to delete calendar event:', calErr);
          }
        }

        const deleted = await showRepository.delete(id);
        if (!deleted) {
          return { success: false, message: 'Evento não encontrado' };
        }

        // Deletar na nuvem
        if (authState.user) {
          try {
            await cloudShowRepository.delete(id);
          } catch {
            // Ignora erro de cloud delete
          }
        }

        await refresh();
        return { success: true, message: 'Evento removido com sucesso!' };
      } catch (err) {
        console.error('Error deleting show:', err);
        return { success: false, message: 'Erro ao remover evento' };
      }
    },
    [refresh, authState.user]
  );

  const getShowById = useCallback(
    (id: string): Show | undefined => {
      return shows.find(show => show.id === id);
    },
    [shows]
  );

  const getShowsByDate = useCallback(async (date: string): Promise<Show[]> => {
    return await showRepository.getByDate(date);
  }, []);

  const getShowsByMonth = useCallback(
    async (year: number, month: number): Promise<Show[]> => {
      return await showRepository.getByMonth(year, month);
    },
    []
  );

  const getShowsByStatus = useCallback(
    async (status: ShowStatus): Promise<Show[]> => {
      return await showRepository.getByStatus(status);
    },
    []
  );

  const getUpcomingShows = useCallback(async (): Promise<Show[]> => {
    return await showRepository.getUpcoming();
  }, []);

  const getPastShows = useCallback(async (): Promise<Show[]> => {
    return await showRepository.getPast();
  }, []);

  const markAsPaid = useCallback(
    async (id: string, paidDate?: string): Promise<OperationResult> => {
      try {
        const oldShow = await showRepository.getById(id);
        const today = new Date().toISOString().split('T')[0];
        const updateData: UpdateShowDTO = {
          feePaid: true,
          feePaidDate: paidDate || today,
        };
        const updated = await showRepository.update(id, updateData);

        if (!updated) {
          return { success: false, message: 'Evento não encontrado' };
        }

        await refresh();
        backgroundSync(updated);

        if (oldShow) {
          notifyParticipantsOfChange(id, oldShow, updateData);
        }

        return { success: true, message: 'Cachê marcado como pago!' };
      } catch (err) {
        console.error('Error marking as paid:', err);
        return { success: false, message: 'Erro ao atualizar pagamento' };
      }
    },
    [refresh, backgroundSync, notifyParticipantsOfChange]
  );

  const markAsCompleted = useCallback(
    async (id: string): Promise<OperationResult> => {
      try {
        const oldShow = await showRepository.getById(id);
        const updateData: UpdateShowDTO = { status: 'completed' };
        const updated = await showRepository.update(id, updateData);

        if (!updated) {
          return { success: false, message: 'Evento não encontrado' };
        }

        await refresh();
        backgroundSync(updated);

        if (oldShow) {
          notifyParticipantsOfChange(id, oldShow, updateData);
        }

        return { success: true, message: 'Evento marcado como realizado!' };
      } catch (err) {
        console.error('Error marking as completed:', err);
        return { success: false, message: 'Erro ao atualizar status' };
      }
    },
    [refresh, backgroundSync, notifyParticipantsOfChange]
  );

  useEffect(() => {
    loadShows();
  }, [loadShows]);

  useEffect(() => {
    if (authState.user) {
      syncService.startAutoSync(authState.user.id, 120000);
      return () => syncService.stopAutoSync();
    }
  }, [authState.user]);

  return {
    shows,
    loading,
    error,
    syncing,
    refresh,
    createShow,
    updateShow,
    deleteShow,
    getShowById,
    getShowsByDate,
    getShowsByMonth,
    getShowsByStatus,
    getUpcomingShows,
    getPastShows,
    markAsPaid,
    markAsCompleted,
    syncNow,
  };
};
