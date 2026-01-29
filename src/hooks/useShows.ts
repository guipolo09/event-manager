import { useState, useEffect, useCallback } from 'react';
import { showRepository } from '../services';
import { createCalendarEvent, deleteCalendarEvent } from '../services/calendarService';
import type { Show, CreateShowDTO, UpdateShowDTO, OperationResult, ShowStatus } from '../types';

export interface UseShowsReturn {
  shows: Show[];
  loading: boolean;
  error: string | null;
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
}

/**
 * Hook para gerenciar shows/eventos
 */
export const useShows = (): UseShowsReturn => {
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Carrega todos os shows
   */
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

  /**
   * Atualiza a lista de shows
   */
  const refresh = useCallback(async () => {
    await loadShows();
  }, [loadShows]);

  /**
   * Cria um novo show
   */
  const createShow = useCallback(
    async (data: CreateShowDTO): Promise<OperationResult<Show>> => {
      try {
        const newShow = await showRepository.create(data);

        // Tentar criar evento no calendário (não bloqueia se falhar)
        try {
          const calendarEvent = await createCalendarEvent({
            title: `🎸 ${newShow.title}`,
            location: newShow.venueName,
            notes: newShow.notes || `Tocando para ${newShow.artistName}`,
            date: newShow.date,
            startTime: newShow.startTime,
            endTime: newShow.endTime,
          });

          if (calendarEvent.success && calendarEvent.eventId) {
            // Atualizar show com ID do calendário
            await showRepository.update(newShow.id, {
              calendarEventId: calendarEvent.eventId,
            });
          }
        } catch (calErr) {
          console.warn('Calendar integration failed:', calErr);
        }

        await refresh();
        return {
          success: true,
          data: newShow,
          message: 'Evento cadastrado com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao cadastrar evento';
        console.error('Error creating show:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Atualiza um show existente
   */
  const updateShow = useCallback(
    async (id: string, data: UpdateShowDTO): Promise<OperationResult<Show>> => {
      try {
        const updated = await showRepository.update(id, data);
        if (!updated) {
          return {
            success: false,
            message: 'Evento não encontrado',
          };
        }
        await refresh();
        return {
          success: true,
          data: updated,
          message: 'Evento atualizado com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao atualizar evento';
        console.error('Error updating show:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Deleta um show
   */
  const deleteShow = useCallback(
    async (id: string): Promise<OperationResult> => {
      try {
        const show = await showRepository.getById(id);

        // Deletar evento do calendário se existir
        if (show?.calendarEventId) {
          try {
            await deleteCalendarEvent(show.calendarEventId);
          } catch (calErr) {
            console.warn('Failed to delete calendar event:', calErr);
          }
        }

        const deleted = await showRepository.delete(id);
        if (!deleted) {
          return {
            success: false,
            message: 'Evento não encontrado',
          };
        }

        await refresh();
        return {
          success: true,
          message: 'Evento removido com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao remover evento';
        console.error('Error deleting show:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Busca show por ID
   */
  const getShowById = useCallback(
    (id: string): Show | undefined => {
      return shows.find(show => show.id === id);
    },
    [shows]
  );

  /**
   * Busca shows por data
   */
  const getShowsByDate = useCallback(async (date: string): Promise<Show[]> => {
    return await showRepository.getByDate(date);
  }, []);

  /**
   * Busca shows por mês
   */
  const getShowsByMonth = useCallback(
    async (year: number, month: number): Promise<Show[]> => {
      return await showRepository.getByMonth(year, month);
    },
    []
  );

  /**
   * Busca shows por status
   */
  const getShowsByStatus = useCallback(
    async (status: ShowStatus): Promise<Show[]> => {
      return await showRepository.getByStatus(status);
    },
    []
  );

  /**
   * Busca shows futuros
   */
  const getUpcomingShows = useCallback(async (): Promise<Show[]> => {
    return await showRepository.getUpcoming();
  }, []);

  /**
   * Busca shows passados
   */
  const getPastShows = useCallback(async (): Promise<Show[]> => {
    return await showRepository.getPast();
  }, []);

  /**
   * Marca show como pago
   */
  const markAsPaid = useCallback(
    async (id: string, paidDate?: string): Promise<OperationResult> => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const updated = await showRepository.update(id, {
          feePaid: true,
          feePaidDate: paidDate || today,
        });

        if (!updated) {
          return {
            success: false,
            message: 'Evento não encontrado',
          };
        }

        await refresh();
        return {
          success: true,
          message: 'Cachê marcado como pago!',
        };
      } catch (err) {
        const message = 'Erro ao atualizar pagamento';
        console.error('Error marking as paid:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Marca show como realizado
   */
  const markAsCompleted = useCallback(
    async (id: string): Promise<OperationResult> => {
      try {
        const updated = await showRepository.update(id, {
          status: 'completed',
        });

        if (!updated) {
          return {
            success: false,
            message: 'Evento não encontrado',
          };
        }

        await refresh();
        return {
          success: true,
          message: 'Evento marcado como realizado!',
        };
      } catch (err) {
        const message = 'Erro ao atualizar status';
        console.error('Error marking as completed:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  // Carrega shows ao montar o componente
  useEffect(() => {
    loadShows();
  }, [loadShows]);

  return {
    shows,
    loading,
    error,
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
  };
};
