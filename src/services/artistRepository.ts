import { loadData, saveData } from '../storage/asyncStorage';
import type {
  Artist,
  CreateArtistDTO,
  UpdateArtistDTO,
  Repository
} from '../types';
import { generateId, getCurrentTimestamp } from '../utils/helpers';

const STORAGE_KEY = '@events/artists';

/**
 * Interface do repositório de artistas
 */
export interface IArtistRepository extends Repository<Artist, CreateArtistDTO, UpdateArtistDTO> {
  searchByName(query: string): Promise<Artist[]>;
  incrementEventCount(artistId: string): Promise<void>;
}

/**
 * Implementação local do repositório de artistas
 */
class LocalArtistRepository implements IArtistRepository {
  /**
   * Busca todos os artistas
   */
  async getAll(): Promise<Artist[]> {
    const artists = await loadData<Artist[]>(STORAGE_KEY);
    return artists || [];
  }

  /**
   * Busca artista por ID
   */
  async getById(id: string): Promise<Artist | null> {
    const artists = await this.getAll();
    return artists.find(artist => artist.id === id) || null;
  }

  /**
   * Cria um novo artista
   */
  async create(data: CreateArtistDTO): Promise<Artist> {
    const artists = await this.getAll();

    const newArtist: Artist = {
      id: generateId(),
      name: data.name,
      role: data.role,
      contact: {
        phone: data.contactPhone,
        email: data.contactEmail,
      },
      eventCount: 0,
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp(),
    };

    artists.push(newArtist);
    await saveData(STORAGE_KEY, artists);

    return newArtist;
  }

  /**
   * Atualiza um artista existente
   */
  async update(id: string, data: UpdateArtistDTO): Promise<Artist | null> {
    const artists = await this.getAll();
    const index = artists.findIndex(artist => artist.id === id);

    if (index === -1) {
      return null;
    }

    artists[index] = {
      ...artists[index],
      ...data,
      contact: data.contactPhone || data.contactEmail
        ? {
            ...artists[index].contact,
            phone: data.contactPhone ?? artists[index].contact?.phone,
            email: data.contactEmail ?? artists[index].contact?.email,
          }
        : artists[index].contact,
      updatedAt: getCurrentTimestamp(),
    };

    await saveData(STORAGE_KEY, artists);
    return artists[index];
  }

  /**
   * Deleta um artista
   */
  async delete(id: string): Promise<boolean> {
    const artists = await this.getAll();
    const filteredArtists = artists.filter(artist => artist.id !== id);

    if (filteredArtists.length === artists.length) {
      return false;
    }

    await saveData(STORAGE_KEY, filteredArtists);
    return true;
  }

  /**
   * Busca artistas por nome
   */
  async searchByName(query: string): Promise<Artist[]> {
    const artists = await this.getAll();
    const lowerQuery = query.toLowerCase();
    return artists.filter(artist =>
      artist.name.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Incrementa contador de eventos do artista
   */
  async incrementEventCount(artistId: string): Promise<void> {
    const artists = await this.getAll();
    const index = artists.findIndex(artist => artist.id === artistId);

    if (index !== -1) {
      artists[index].eventCount = (artists[index].eventCount || 0) + 1;
      artists[index].updatedAt = getCurrentTimestamp();
      await saveData(STORAGE_KEY, artists);
    }
  }
}

// Singleton
export const artistRepository: IArtistRepository = new LocalArtistRepository();
