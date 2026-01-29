import { useState, useEffect, useCallback } from 'react';
import { venueRepository } from '../services';
import type { Venue, CreateVenueDTO, UpdateVenueDTO, OperationResult } from '../types';
import { MESSAGES } from '../utils/constants';

export interface UseVenuesReturn {
  venues: Venue[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createVenue: (data: CreateVenueDTO) => Promise<OperationResult<Venue>>;
  updateVenue: (id: string, data: UpdateVenueDTO) => Promise<OperationResult<Venue>>;
  deleteVenue: (id: string) => Promise<OperationResult>;
  getVenueById: (id: string) => Venue | undefined;
  getVenuesByType: (type: string) => Venue[];
}

/**
 * Hook para gerenciar locais (venues)
 */
export const useVenues = (): UseVenuesReturn => {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Carrega todos os locais
   */
  const loadVenues = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await venueRepository.getAll();
      setVenues(data);
    } catch (err) {
      setError('Erro ao carregar locais');
      console.error('Error loading venues:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Atualiza a lista de locais
   */
  const refresh = useCallback(async () => {
    await loadVenues();
  }, [loadVenues]);

  /**
   * Cria um novo local
   */
  const createVenue = useCallback(
    async (data: CreateVenueDTO): Promise<OperationResult<Venue>> => {
      try {
        const newVenue = await venueRepository.create(data);
        await refresh();
        return {
          success: true,
          data: newVenue,
          message: 'Local cadastrado com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao cadastrar local';
        console.error('Error creating venue:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Atualiza um local existente
   */
  const updateVenue = useCallback(
    async (id: string, data: UpdateVenueDTO): Promise<OperationResult<Venue>> => {
      try {
        const updated = await venueRepository.update(id, data);
        if (!updated) {
          return {
            success: false,
            message: 'Local não encontrado',
          };
        }
        await refresh();
        return {
          success: true,
          data: updated,
          message: 'Local atualizado com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao atualizar local';
        console.error('Error updating venue:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Deleta um local
   */
  const deleteVenue = useCallback(
    async (id: string): Promise<OperationResult> => {
      try {
        const deleted = await venueRepository.delete(id);
        if (!deleted) {
          return {
            success: false,
            message: 'Local não encontrado',
          };
        }
        await refresh();
        return {
          success: true,
          message: 'Local removido com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao remover local';
        console.error('Error deleting venue:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Busca local por ID
   */
  const getVenueById = useCallback(
    (id: string): Venue | undefined => {
      return venues.find(venue => venue.id === id);
    },
    [venues]
  );

  /**
   * Busca locais por tipo
   */
  const getVenuesByType = useCallback(
    (type: string): Venue[] => {
      return venues.filter(venue => venue.type === type);
    },
    [venues]
  );

  // Carrega locais ao montar o componente
  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  return {
    venues,
    loading,
    error,
    refresh,
    createVenue,
    updateVenue,
    deleteVenue,
    getVenueById,
    getVenuesByType,
  };
};
