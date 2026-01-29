// ============================================
// TIPOS E INTERFACES DO APLICATIVO
// Preparado para futura integração com backend
// ============================================

/**
 * Serviço oferecido pelo salão
 */
export interface Service {
  id: string;
  name: string;
  durationMinutes: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Dados para criar um novo serviço
 */
export interface CreateServiceDTO {
  name: string;
  durationMinutes: number;
}

/**
 * Dados para atualizar um serviço
 */
export interface UpdateServiceDTO {
  name?: string;
  durationMinutes?: number;
}

/**
 * Agendamento de um serviço
 */
export interface Appointment {
  id: string;
  clientName: string;
  serviceId: string;
  serviceName: string;
  date: string; // ISO date string (YYYY-MM-DD)
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  calendarEventId?: string; // ID do evento no Google Calendar
  createdAt: string;
  updatedAt: string;
}

/**
 * Dados para criar um novo agendamento
 */
export interface CreateAppointmentDTO {
  clientName: string;
  serviceId: string;
  date: string;
  startTime: string;
}

/**
 * Slot de horário disponível
 */
export interface TimeSlot {
  time: string; // HH:mm
  available: boolean;
}

/**
 * Interface base para repositórios
 * Preparado para futura integração com API REST
 */
export interface Repository<T, CreateDTO, UpdateDTO> {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(data: CreateDTO): Promise<T>;
  update(id: string, data: UpdateDTO): Promise<T | null>;
  delete(id: string): Promise<boolean>;
}

/**
 * Resultado de operação com feedback
 */
export interface OperationResult<T = void> {
  success: boolean;
  data?: T;
  message: string;
}

/**
 * Intervalo de tempo para slots de agendamento
 */
export type TimeSlotInterval = 15 | 30 | 45 | 60;

/**
 * Tema do aplicativo
 */
export type ThemeMode = 'light' | 'dark';

/**
 * Configurações do sistema
 */
export interface AppSettings {
  // Mantido para compatibilidade (não usado mais)
  businessHours: {
    start: number; // Hora de início (0-23)
    end: number; // Hora de fim (0-23)
  };
  timeSlotInterval: TimeSlotInterval; // Intervalo dos slots em minutos

  // Tema
  theme: ThemeMode;
  themeColor: ThemeColor; // Cor do tema (8 opções)

  // Datas indisponíveis (feriados, férias)
  unavailableDates: string[]; // Array de datas no formato YYYY-MM-DD

  // Compatibilidade
  holidays: string[]; // Alias para unavailableDates (manter por compatibilidade)

  createdAt: string;
  updatedAt: string;
}

/**
 * Dados para atualizar configurações
 */
export interface UpdateSettingsDTO {
  businessHours?: {
    start: number;
    end: number;
  };
  timeSlotInterval?: TimeSlotInterval;
  theme?: ThemeMode;
  themeColor?: ThemeColor;
  unavailableDates?: string[];
  holidays?: string[];
}

/**
 * Tipo para navegação do app
 */
export type RootStackParamList = {
  Home: undefined;
  Services: undefined;
  CreateService: { serviceId?: string };
  Schedule: undefined;
  CreateSchedule: undefined;
  Settings: undefined;
  // Novas telas
  Venues: undefined;
  CreateVenue: { venueId?: string };
  Artists: undefined;
  CreateArtist: { artistId?: string };
  Shows: undefined;
  CreateShow: { showId?: string };
  Reports: undefined;
};

// ============================================
// NOVOS TIPOS PARA GERENCIAMENTO DE EVENTOS
// ============================================

/**
 * Status do evento/show
 */
export type ShowStatus = 'confirmed' | 'completed' | 'cancelled' | 'on_hold';

/**
 * Tipo de local/venue
 */
export type VenueType = 'bar' | 'venue' | 'private' | 'festival' | 'wedding' | 'corporate' | 'other';

/**
 * Local onde acontece o evento
 */
export interface Venue {
  id: string;
  name: string; // "Bar do João"
  type: VenueType;
  address?: string;
  contact?: {
    name?: string;
    phone?: string;
    email?: string;
  };
  eventCount?: number; // Quantos eventos já teve neste local
  createdAt: string;
  updatedAt: string;
}

/**
 * Tipo de cachê/pagamento
 */
export type FeeType = 'fixed' | 'to_be_defined';

/**
 * Informações de cachê/pagamento
 */
export interface Fee {
  amount: number; // Valor em reais (pode ser 0)
  currency: 'BRL'; // Sempre BRL
  type: FeeType;
  paid: boolean; // Se já foi pago
  paidDate?: string; // YYYY-MM-DD (quando foi pago)
  notes?: string; // Observações sobre pagamento
}

/**
 * Custo extra do evento (viagem, hospedagem, etc)
 */
export interface EventCost {
  id: string;
  name: string; // "Viagem", "Hospedagem", "Refeição"
  amount: number; // Valor em reais
}

/**
 * Artista/Banda para quem você toca
 */
export interface Artist {
  id: string;
  name: string; // "Banda XYZ" ou "João Silva"
  role?: string; // "Baterista", "Guitarrista", etc
  contact?: {
    phone?: string;
    email?: string;
  };
  eventCount?: number; // Quantos eventos tocou para este artista
  createdAt: string;
  updatedAt: string;
}

/**
 * Evento/Show musical
 */
export interface Show {
  id: string;

  // Informações básicas
  title: string; // "Evento no Bar do João"
  artistId: string; // Para qual artista/banda está tocando
  artistName: string; // Nome do artista (desnormalizado)
  venueId: string; // Onde vai tocar
  venueName: string; // Nome do local (desnormalizado)

  // Data e horário
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number; // Calculado automaticamente

  // Informações financeiras
  fee: Fee;
  costs?: EventCost[]; // Custos extras (viagem, hospedagem, refeição, etc)

  // Status e metadata
  status: ShowStatus;
  notes?: string; // Observações gerais

  // Repertório (opcional - Fase 5)
  setlist?: string[]; // Array de músicas

  // Integração
  calendarEventId?: string; // ID do Google Calendar

  // Auditoria
  createdAt: string;
  updatedAt: string;
}

/**
 * Dados para criar um novo evento
 */
export interface CreateShowDTO {
  title: string;
  artistId: string;
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;

  // Financeiro
  feeAmount: number;
  feeType?: FeeType;
  feePaid?: boolean;
  feeNotes?: string;
  costs?: Omit<EventCost, 'id'>[]; // Custos extras sem ID (gerado automaticamente)

  // Opcional
  notes?: string;
  status?: ShowStatus; // Default: 'confirmed'
}

/**
 * Dados para atualizar um evento
 */
export interface UpdateShowDTO {
  title?: string;
  artistId?: string;
  venueId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;

  feeAmount?: number;
  feeType?: FeeType;
  feePaid?: boolean;
  feePaidDate?: string;
  feeNotes?: string;
  costs?: Omit<EventCost, 'id'>[];

  notes?: string;
  status?: ShowStatus;
  setlist?: string[];
  calendarEventId?: string;
}

/**
 * Dados para criar um novo local
 */
export interface CreateVenueDTO {
  name: string;
  type: VenueType;
  address?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
}

/**
 * Dados para atualizar um local
 */
export interface UpdateVenueDTO {
  name?: string;
  type?: VenueType;
  address?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
}

/**
 * Dados para criar um novo artista
 */
export interface CreateArtistDTO {
  name: string;
  role?: string;
  contactPhone?: string;
  contactEmail?: string;
}

/**
 * Dados para atualizar um artista
 */
export interface UpdateArtistDTO {
  name?: string;
  role?: string;
  contactPhone?: string;
  contactEmail?: string;
}

/**
 * Paletas de cores disponíveis
 */
export type ThemeColor = 'dark' | 'pink' | 'blue' | 'green' | 'red' | 'orange' | 'brown' | 'grey';
