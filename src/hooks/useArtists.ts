import { useState, useEffect, useCallback } from 'react';
import { artistRepository } from '../services';
import type { Artist, CreateArtistDTO, UpdateArtistDTO, OperationResult } from '../types';

export interface UseArtistsReturn {
  artists: Artist[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createArtist: (data: CreateArtistDTO) => Promise<OperationResult<Artist>>;
  updateArtist: (id: string, data: UpdateArtistDTO) => Promise<OperationResult<Artist>>;
  deleteArtist: (id: string) => Promise<OperationResult>;
  getArtistById: (id: string) => Artist | undefined;
  searchArtists: (query: string) => Artist[];
}

/**
 * Hook para gerenciar artistas
 */
export const useArtists = (): UseArtistsReturn => {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Carrega todos os artistas
   */
  const loadArtists = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await artistRepository.getAll();
      setArtists(data);
    } catch (err) {
      setError('Erro ao carregar artistas');
      console.error('Error loading artists:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Atualiza a lista de artistas
   */
  const refresh = useCallback(async () => {
    await loadArtists();
  }, [loadArtists]);

  /**
   * Cria um novo artista
   */
  const createArtist = useCallback(
    async (data: CreateArtistDTO): Promise<OperationResult<Artist>> => {
      try {
        const newArtist = await artistRepository.create(data);
        await refresh();
        return {
          success: true,
          data: newArtist,
          message: 'Artista cadastrado com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao cadastrar artista';
        console.error('Error creating artist:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Atualiza um artista existente
   */
  const updateArtist = useCallback(
    async (id: string, data: UpdateArtistDTO): Promise<OperationResult<Artist>> => {
      try {
        const updated = await artistRepository.update(id, data);
        if (!updated) {
          return {
            success: false,
            message: 'Artista não encontrado',
          };
        }
        await refresh();
        return {
          success: true,
          data: updated,
          message: 'Artista atualizado com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao atualizar artista';
        console.error('Error updating artist:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Deleta um artista
   */
  const deleteArtist = useCallback(
    async (id: string): Promise<OperationResult> => {
      try {
        const deleted = await artistRepository.delete(id);
        if (!deleted) {
          return {
            success: false,
            message: 'Artista não encontrado',
          };
        }
        await refresh();
        return {
          success: true,
          message: 'Artista removido com sucesso!',
        };
      } catch (err) {
        const message = 'Erro ao remover artista';
        console.error('Error deleting artist:', err);
        return {
          success: false,
          message,
        };
      }
    },
    [refresh]
  );

  /**
   * Busca artista por ID
   */
  const getArtistById = useCallback(
    (id: string): Artist | undefined => {
      return artists.find(artist => artist.id === id);
    },
    [artists]
  );

  /**
   * Busca artistas por nome
   */
  const searchArtists = useCallback(
    (query: string): Artist[] => {
      if (!query) return artists;
      const lowerQuery = query.toLowerCase();
      return artists.filter(artist =>
        artist.name.toLowerCase().includes(lowerQuery)
      );
    },
    [artists]
  );

  // Carrega artistas ao montar o componente
  useEffect(() => {
    loadArtists();
  }, [loadArtists]);

  return {
    artists,
    loading,
    error,
    refresh,
    createArtist,
    updateArtist,
    deleteArtist,
    getArtistById,
    searchArtists,
  };
};
