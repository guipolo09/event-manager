import { useState, useEffect, useCallback } from 'react';
import { sharedShowRepository } from '../services/sharedShowRepository';
import { notificationService } from '../services/notificationService';
import { loadData, saveData } from '../storage/asyncStorage';
import type { Show, ShowParticipant, OperationResult } from '../types';

const NOTIFIED_INVITES_KEY = '@nails/notified_invite_ids';

export interface UseSharedShowsReturn {
  sharedWithMe: Show[];
  mySharedShows: Show[];
  pendingInvites: ShowParticipant[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  shareShow: (showId: string, userIds: string[]) => Promise<OperationResult<ShowParticipant[]>>;
  getParticipants: (showId: string) => Promise<ShowParticipant[]>;
  removeParticipant: (showId: string, userId: string) => Promise<OperationResult<void>>;
  respondToInvite: (showId: string, accept: boolean) => Promise<OperationResult<void>>;
}

export const useSharedShows = (): UseSharedShowsReturn => {
  const [sharedWithMe, setSharedWithMe] = useState<Show[]>([]);
  const [mySharedShows, setMySharedShows] = useState<Show[]>([]);
  const [pendingInvites, setPendingInvites] = useState<ShowParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const createNotificationsForNewInvites = useCallback(async (invites: ShowParticipant[]) => {
    if (invites.length === 0) return;
    const alreadyNotified = (await loadData<string[]>(NOTIFIED_INVITES_KEY)) || [];
    const notifiedSet = new Set(alreadyNotified);
    const newInvites = invites.filter(inv => !notifiedSet.has(inv.id));

    for (const invite of newInvites) {
      notifiedSet.add(invite.id);
      const title = invite.showTitle || 'um evento';
      const inviter = invite.inviterName || 'Alguém';
      await notificationService.addNotification({
        type: 'show_invite',
        title: 'Convite para Evento',
        body: `${inviter} convidou você para "${title}"`,
        data: { showId: invite.showId },
      });
    }

    if (newInvites.length > 0) {
      await saveData(NOTIFIED_INVITES_KEY, Array.from(notifiedSet));
    }
  }, []);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [sharedResult, myResult, pendingResult] = await Promise.all([
        sharedShowRepository.getSharedWithMe(),
        sharedShowRepository.getMySharedShows(),
        sharedShowRepository.getPendingInvites(),
      ]);

      if (sharedResult.success) setSharedWithMe(sharedResult.data || []);
      if (myResult.success) setMySharedShows(myResult.data || []);
      if (pendingResult.success) {
        const invites = pendingResult.data || [];
        setPendingInvites(invites);
        await createNotificationsForNewInvites(invites);
      }
    } catch (err) {
      setError('Erro ao carregar eventos compartilhados');
      console.error('Error loading shared shows:', err);
    } finally {
      setLoading(false);
    }
  }, [createNotificationsForNewInvites]);

  const refresh = useCallback(async () => {
    await loadAll();
  }, [loadAll]);

  const shareShow = useCallback(
    async (showId: string, userIds: string[]): Promise<OperationResult<ShowParticipant[]>> => {
      const result = await sharedShowRepository.shareShow(showId, userIds);
      if (result.success) {
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  const getParticipants = useCallback(async (showId: string): Promise<ShowParticipant[]> => {
    const result = await sharedShowRepository.getParticipants(showId);
    return result.success ? (result.data || []) : [];
  }, []);

  const removeParticipant = useCallback(
    async (showId: string, userId: string): Promise<OperationResult<void>> => {
      const result = await sharedShowRepository.removeParticipant(showId, userId);
      if (result.success) {
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  const respondToInvite = useCallback(
    async (showId: string, accept: boolean): Promise<OperationResult<void>> => {
      const result = await sharedShowRepository.respondToInvite(showId, accept);
      if (result.success) {
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return {
    sharedWithMe,
    mySharedShows,
    pendingInvites,
    loading,
    error,
    refresh,
    shareShow,
    getParticipants,
    removeParticipant,
    respondToInvite,
  };
};
