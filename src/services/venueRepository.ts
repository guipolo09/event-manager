import { loadData, saveData } from '../storage/asyncStorage';
import type {
  Venue,
  CreateVenueDTO,
  UpdateVenueDTO,
  Repository
} from '../types';
import { generateId, getCurrentTimestamp } from '../utils/helpers';

const STORAGE_KEY = '@events/venues';

/**
 * Interface do repositório de locais
 */
export interface IVenueRepository extends Repository<Venue, CreateVenueDTO, UpdateVenueDTO> {
  getByType(type: string): Promise<Venue[]>;
  incrementEventCount(venueId: string): Promise<void>;
}

/**
 * Implementação local do repositório de locais
 */
class LocalVenueRepository implements IVenueRepository {
  /**
   * Busca todos os locais
   */
  async getAll(): Promise<Venue[]> {
    const venues = await loadData<Venue[]>(STORAGE_KEY);
    return venues || [];
  }

  /**
   * Busca local por ID
   */
  async getById(id: string): Promise<Venue | null> {
    const venues = await this.getAll();
    return venues.find(venue => venue.id === id) || null;
  }

  /**
   * Cria um novo local
   */
  async create(data: CreateVenueDTO): Promise<Venue> {
    const venues = await this.getAll();

    const newVenue: Venue = {
      id: generateId(),
      name: data.name,
      type: data.type,
      address: data.address,
      contact: {
        name: data.contactName,
        phone: data.contactPhone,
        email: data.contactEmail,
      },
      eventCount: 0,
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp(),
    };

    venues.push(newVenue);
    await saveData(STORAGE_KEY, venues);

    return newVenue;
  }

  /**
   * Atualiza um local existente
   */
  async update(id: string, data: UpdateVenueDTO): Promise<Venue | null> {
    const venues = await this.getAll();
    const index = venues.findIndex(venue => venue.id === id);

    if (index === -1) {
      return null;
    }

    venues[index] = {
      ...venues[index],
      ...data,
      contact: data.contactName || data.contactPhone || data.contactEmail
        ? {
            ...venues[index].contact,
            name: data.contactName ?? venues[index].contact?.name,
            phone: data.contactPhone ?? venues[index].contact?.phone,
            email: data.contactEmail ?? venues[index].contact?.email,
          }
        : venues[index].contact,
      updatedAt: getCurrentTimestamp(),
    };

    await saveData(STORAGE_KEY, venues);
    return venues[index];
  }

  /**
   * Deleta um local
   */
  async delete(id: string): Promise<boolean> {
    const venues = await this.getAll();
    const filteredVenues = venues.filter(venue => venue.id !== id);

    if (filteredVenues.length === venues.length) {
      return false;
    }

    await saveData(STORAGE_KEY, filteredVenues);
    return true;
  }

  /**
   * Busca locais por tipo
   */
  async getByType(type: string): Promise<Venue[]> {
    const venues = await this.getAll();
    return venues.filter(venue => venue.type === type);
  }

  /**
   * Incrementa contador de eventos do local
   */
  async incrementEventCount(venueId: string): Promise<void> {
    const venues = await this.getAll();
    const index = venues.findIndex(venue => venue.id === venueId);

    if (index !== -1) {
      venues[index].eventCount = (venues[index].eventCount || 0) + 1;
      venues[index].updatedAt = getCurrentTimestamp();
      await saveData(STORAGE_KEY, venues);
    }
  }
}

// Singleton
export const venueRepository: IVenueRepository = new LocalVenueRepository();
