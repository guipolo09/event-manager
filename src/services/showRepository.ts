import { loadData, saveData } from '../storage/asyncStorage';
import type {
  Show,
  CreateShowDTO,
  UpdateShowDTO,
  Repository,
  ShowStatus
} from '../types';
import { generateId, getCurrentTimestamp, calculateEndTime } from '../utils/helpers';
import { venueRepository } from './venueRepository';
import { artistRepository } from './artistRepository';

const STORAGE_KEY = '@events/shows';

/**
 * Interface do repositório de shows
 */
export interface IShowRepository extends Repository<Show, CreateShowDTO, UpdateShowDTO> {
  getByDate(date: string): Promise<Show[]>;
  getByMonth(year: number, month: number): Promise<Show[]>;
  getByStatus(status: ShowStatus): Promise<Show[]>;
  getByArtist(artistId: string): Promise<Show[]>;
  getByVenue(venueId: string): Promise<Show[]>;
  hasConflict(date: string, startTime: string, endTime: string, excludeId?: string): Promise<boolean>;
  getUpcoming(): Promise<Show[]>;
  getPast(): Promise<Show[]>;
}

/**
 * Implementação local do repositório de shows
 */
class LocalShowRepository implements IShowRepository {
  /**
   * Busca todos os shows
   */
  async getAll(): Promise<Show[]> {
    const shows = await loadData<Show[]>(STORAGE_KEY);
    return (shows || []).sort((a, b) => {
      // Ordena por data e horário (mais recentes primeiro)
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return b.startTime.localeCompare(a.startTime);
    });
  }

  /**
   * Busca show por ID
   */
  async getById(id: string): Promise<Show | null> {
    const shows = await this.getAll();
    return shows.find(show => show.id === id) || null;
  }

  /**
   * Cria um novo show
   */
  async create(data: CreateShowDTO): Promise<Show> {
    const shows = await this.getAll();

    // Buscar informações do artista e local
    const artist = await artistRepository.getById(data.artistId);
    const venue = await venueRepository.getById(data.venueId);

    if (!artist || !venue) {
      throw new Error('Artista ou local não encontrado');
    }

    // Processar custos (se houver)
    const costs = data.costs?.map(cost => ({
      id: generateId(),
      name: cost.name,
      amount: cost.amount,
    }));

    // Calcular duração
    const durationMinutes = this.calculateDuration(data.startTime, data.endTime);

    const newShow: Show = {
      id: generateId(),
      title: data.title,
      artistId: data.artistId,
      artistName: artist.name,
      venueId: data.venueId,
      venueName: venue.name,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      durationMinutes,
      fee: {
        amount: data.feeAmount,
        currency: 'BRL',
        type: data.feeType || 'fixed',
        paid: data.feePaid || false,
        paidDate: data.feePaid ? data.date : undefined,
        notes: data.feeNotes,
      },
      costs,
      status: data.status || 'confirmed',
      notes: data.notes,
      isShared: data.isShared || false,
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp(),
    };

    shows.push(newShow);
    await saveData(STORAGE_KEY, shows);

    // Incrementar contadores
    await artistRepository.incrementEventCount(data.artistId);
    await venueRepository.incrementEventCount(data.venueId);

    return newShow;
  }

  /**
   * Atualiza um show existente
   */
  async update(id: string, data: UpdateShowDTO): Promise<Show | null> {
    const shows = await this.getAll();
    const index = shows.findIndex(show => show.id === id);

    if (index === -1) {
      return null;
    }

    const currentShow = shows[index];

    // Atualizar informações do artista se mudou
    let artistName = currentShow.artistName;
    if (data.artistId && data.artistId !== currentShow.artistId) {
      const artist = await artistRepository.getById(data.artistId);
      if (artist) {
        artistName = artist.name;
      }
    }

    // Atualizar informações do local se mudou
    let venueName = currentShow.venueName;
    if (data.venueId && data.venueId !== currentShow.venueId) {
      const venue = await venueRepository.getById(data.venueId);
      if (venue) {
        venueName = venue.name;
      }
    }

    // Atualizar custos se mudou
    let costs = currentShow.costs;
    if (data.costs) {
      costs = data.costs.map(cost => ({
        id: generateId(),
        name: cost.name,
        amount: cost.amount,
      }));
    }

    // Calcular duração se horários mudaram
    let durationMinutes = currentShow.durationMinutes;
    const startTime = data.startTime || currentShow.startTime;
    const endTime = data.endTime || currentShow.endTime;
    if (data.startTime || data.endTime) {
      durationMinutes = this.calculateDuration(startTime, endTime);
    }

    shows[index] = {
      ...currentShow,
      title: data.title ?? currentShow.title,
      artistId: data.artistId ?? currentShow.artistId,
      artistName,
      venueId: data.venueId ?? currentShow.venueId,
      venueName,
      date: data.date ?? currentShow.date,
      startTime,
      endTime,
      durationMinutes,
      fee: {
        ...currentShow.fee,
        amount: data.feeAmount ?? currentShow.fee.amount,
        type: data.feeType ?? currentShow.fee.type,
        paid: data.feePaid ?? currentShow.fee.paid,
        paidDate: data.feePaidDate ?? currentShow.fee.paidDate,
        notes: data.feeNotes ?? currentShow.fee.notes,
      },
      costs,
      status: data.status ?? currentShow.status,
      notes: data.notes ?? currentShow.notes,
      setlist: data.setlist ?? currentShow.setlist,
      calendarEventId: data.calendarEventId ?? currentShow.calendarEventId,
      isShared: data.isShared ?? currentShow.isShared,
      updatedAt: getCurrentTimestamp(),
    };

    await saveData(STORAGE_KEY, shows);
    return shows[index];
  }

  /**
   * Deleta um show
   */
  async delete(id: string): Promise<boolean> {
    const shows = await this.getAll();
    const filteredShows = shows.filter(show => show.id !== id);

    if (filteredShows.length === shows.length) {
      return false;
    }

    await saveData(STORAGE_KEY, filteredShows);
    return true;
  }

  /**
   * Busca shows por data
   */
  async getByDate(date: string): Promise<Show[]> {
    const shows = await this.getAll();
    return shows
      .filter(show => show.date === date)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  /**
   * Busca shows por mês
   */
  async getByMonth(year: number, month: number): Promise<Show[]> {
    const shows = await this.getAll();
    const monthStr = month.toString().padStart(2, '0');
    const yearStr = year.toString();
    const prefix = `${yearStr}-${monthStr}`;

    return shows.filter(show => show.date.startsWith(prefix));
  }

  /**
   * Busca shows por status
   */
  async getByStatus(status: ShowStatus): Promise<Show[]> {
    const shows = await this.getAll();
    return shows.filter(show => show.status === status);
  }

  /**
   * Busca shows por artista
   */
  async getByArtist(artistId: string): Promise<Show[]> {
    const shows = await this.getAll();
    return shows.filter(show => show.artistId === artistId);
  }

  /**
   * Busca shows por local
   */
  async getByVenue(venueId: string): Promise<Show[]> {
    const shows = await this.getAll();
    return shows.filter(show => show.venueId === venueId);
  }

  /**
   * Verifica se há conflito de horário
   */
  async hasConflict(
    date: string,
    startTime: string,
    endTime: string,
    excludeId?: string
  ): Promise<boolean> {
    const showsOnDate = await this.getByDate(date);
    const filteredShows = excludeId
      ? showsOnDate.filter(show => show.id !== excludeId)
      : showsOnDate;

    return filteredShows.some(show => {
      // Verifica se há sobreposição de horários
      return (
        (startTime >= show.startTime && startTime < show.endTime) ||
        (endTime > show.startTime && endTime <= show.endTime) ||
        (startTime <= show.startTime && endTime >= show.endTime)
      );
    });
  }

  /**
   * Busca shows futuros
   */
  async getUpcoming(): Promise<Show[]> {
    const shows = await this.getAll();
    const today = new Date().toISOString().split('T')[0];

    return shows
      .filter(show => show.date >= today && show.status !== 'cancelled')
      .sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.startTime.localeCompare(b.startTime);
      });
  }

  /**
   * Busca shows passados
   */
  async getPast(): Promise<Show[]> {
    const shows = await this.getAll();
    const today = new Date().toISOString().split('T')[0];

    return shows
      .filter(show => show.date < today)
      .sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        return b.startTime.localeCompare(a.startTime);
      });
  }

  /**
   * Calcula duração em minutos entre dois horários
   */
  private calculateDuration(startTime: string, endTime: string): number {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    let duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);

    // Se o horário de fim é menor que o de início, assume que passou da meia-noite
    if (duration < 0) {
      duration += 24 * 60; // Adiciona 24 horas
    }

    return duration;
  }
}

// Singleton
export const showRepository: IShowRepository = new LocalShowRepository();
