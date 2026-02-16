// ============================================
// TIPOS E INTERFACES DO APLICATIVO
// Preparado para futura integração com backend
// ============================================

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
 * Tema do aplicativo
 */
export type ThemeMode = 'light' | 'dark';

/**
 * Configurações do sistema
 */
export interface AppSettings {
  // Tema
  theme: ThemeMode;
  themeColor: ThemeColor; // Cor do tema (8 opções)

  // Datas indisponíveis (feriados, férias)
  unavailableDates: string[]; // Array de datas no formato YYYY-MM-DD

  createdAt: string;
  updatedAt: string;
}

/**
 * Dados para atualizar configurações
 */
export interface UpdateSettingsDTO {
  theme?: ThemeMode;
  themeColor?: ThemeColor;
  unavailableDates?: string[];
}

/**
 * Perfil do usuário
 */
export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  pushToken?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Estado de autenticação
 */
export interface AuthState {
  user: UserProfile | null;
  session: any | null;
  loading: boolean;
  initialized: boolean;
}

/**
 * Status de contato
 */
export type ContactStatus = 'pending' | 'accepted' | 'blocked';

/**
 * Contato do usuário
 */
export interface Contact {
  id: string;
  userId: string;
  contactUserId: string;
  contactProfile: UserProfile;
  status: ContactStatus;
  createdAt: string;
}

/**
 * Papel do participante em um evento
 */
export type ParticipantRole = 'owner' | 'participant';

/**
 * Status do participante
 */
export type ParticipantStatus = 'pending' | 'accepted' | 'declined';

/**
 * Participante de um show compartilhado
 */
export interface ShowParticipant {
  id: string;
  showId: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  role: ParticipantRole;
  status: ParticipantStatus;
  invitedBy: string;
  respondedAt?: string;
  createdAt: string;
  // Campos de cache individual
  feeAmount?: number;
  feePaid?: boolean;
  feePaidDate?: string;
  // Campos extras para exibição de convites pendentes
  showTitle?: string;
  showDate?: string;
  showVenueName?: string;
  inviterName?: string;
}

/**
 * Tipos de notificação
 */
export type NotificationType =
  | 'show_invite'
  | 'invite_accepted'
  | 'invite_declined'
  | 'show_updated'
  | 'show_cancelled'
  | 'contact_invite'
  | 'contact_accepted';

/**
 * Notificação do app
 */
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, string>;
  read: boolean;
  createdAt: string;
}

/**
 * Tipo para navegação do app
 */
export type RootStackParamList = {
  // Auth Stack
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: undefined;
  // App Stack
  Home: undefined;
  Settings: undefined;
  Venues: undefined;
  CreateVenue: { venueId?: string };
  Artists: undefined;
  CreateArtist: { artistId?: string };
  Shows: undefined;
  CreateShow: { showId?: string };
  ParticipantShow: { showId: string };
  Reports: undefined;
  Contacts: undefined;
  ShowParticipants: { showId: string };
  Notifications: undefined;
  Profile: undefined;
  SharedShows: undefined;
  CreateSharedShow: { showId?: string };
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

  // Compartilhamento e sync
  ownerId?: string;
  ownerName?: string;
  isShared: boolean;
  participants?: ShowParticipant[];
  syncStatus?: 'synced' | 'pending' | 'error';
  lastSyncedAt?: string;

  // Novo sistema de custos
  showCosts?: ShowCost[];
  participantFees?: {
    participantId: string;
    fee: number;
    paid: boolean;
    paidDate?: string;
  }[];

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
  isShared?: boolean;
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
  isShared?: boolean;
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

// ============================================
// SISTEMA DE CUSTOS CATEGORIZADOS
// ============================================

/**
 * Escopo/categoria do custo
 */
export type CostScope =
  | 'event_shared'
  | 'owner_private'
  | 'participant_own'
  | 'participant_predefined';

/**
 * Custo de evento (modelo novo - categorizados)
 */
export interface ShowCost {
  id: string;
  showId: string;
  name: string;
  amount: number;
  scope: CostScope;
  participantId?: string;
  participantName?: string;
  createdBy: string;
  isEditable: boolean;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Categorias pre-definidas de custos
 */
export const COST_CATEGORIES = [
  { key: 'transport', label: 'Transporte', icon: 'car' },
  { key: 'fuel', label: 'Combustivel', icon: 'gas-station' },
  { key: 'lodging', label: 'Hospedagem', icon: 'bed' },
  { key: 'food', label: 'Alimentacao', icon: 'food' },
  { key: 'equipment', label: 'Equipamento', icon: 'amplifier' },
  { key: 'toll', label: 'Pedagio', icon: 'road' },
  { key: 'parking', label: 'Estacionamento', icon: 'parking' },
  { key: 'sound', label: 'Sonorizacao', icon: 'speaker' },
  { key: 'other', label: 'Outro', icon: 'dots-horizontal' },
] as const;

/**
 * Financeiro por participante
 */
export interface ParticipantFinancials {
  participantId: string;
  displayName: string;
  fee: number;
  feePaid: boolean;
  feePaidDate?: string;
  costs: ShowCost[];
  totalCosts: number;
  netProfit: number;
}

/**
 * Resumo financeiro do evento (visao do owner)
 */
export interface EventFinancialSummary {
  totalEventFee: number;
  distributedFee: number;
  ownerFee: number;

  eventSharedCosts: ShowCost[];
  ownerPrivateCosts: ShowCost[];
  totalEventSharedCosts: number;
  totalOwnerPrivateCosts: number;

  ownerNetProfit: number;

  participantsSummary: ParticipantFinancials[];
  totalParticipantsCosts: number;
}

/**
 * Paletas de cores disponíveis
 */
export type ThemeColor = 'dark' | 'pink' | 'blue' | 'green' | 'red' | 'orange' | 'brown' | 'grey';
