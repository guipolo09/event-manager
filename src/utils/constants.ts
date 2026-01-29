// ============================================
// CONSTANTES DO APLICATIVO
// ============================================

/**
 * Chaves de armazenamento local
 */
export const STORAGE_KEYS = {
  SERVICES: '@nails/services',
  APPOINTMENTS: '@nails/appointments',
  SETTINGS: '@nails/settings',
} as const;

/**
 * Configurações de horário de funcionamento
 */
export const BUSINESS_HOURS = {
  START: 19, // 19:00
  END: 22, // 22:00
  SLOT_INTERVAL: 30, // Intervalo em minutos entre slots
} as const;

/**
 * Mensagens de feedback para o usuário
 */
export const MESSAGES = {
  // Serviços
  SERVICE_CREATED: 'Serviço cadastrado com sucesso!',
  SERVICE_UPDATED: 'Serviço atualizado com sucesso!',
  SERVICE_DELETED: 'Serviço excluído com sucesso!',
  SERVICE_ERROR: 'Erro ao processar serviço. Tente novamente.',
  SERVICE_NAME_REQUIRED: 'Digite o nome do serviço',
  SERVICE_DURATION_REQUIRED: 'Informe a duração do serviço',

  // Agendamentos
  APPOINTMENT_CREATED: 'Agendamento realizado com sucesso!',
  APPOINTMENT_DELETED: 'Agendamento cancelado com sucesso!',
  APPOINTMENT_ERROR: 'Erro ao processar agendamento. Tente novamente.',
  APPOINTMENT_CONFLICT: 'Este horário já está ocupado. Escolha outro horário.',
  SELECT_SERVICE: 'Selecione um serviço',
  SELECT_DATE: 'Selecione uma data',
  SELECT_TIME: 'Selecione um horário',

  // Calendário
  CALENDAR_PERMISSION_DENIED: 'Permissão do calendário negada. O evento não será salvo na agenda.',
  CALENDAR_EVENT_CREATED: 'Evento adicionado ao Google Agenda!',
  CALENDAR_ERROR: 'Erro ao criar evento no calendário.',

  // Geral
  CONFIRM_DELETE: 'Tem certeza que deseja excluir?',
  NO_DATA: 'Nenhum item encontrado',
  LOADING: 'Carregando...',
} as const;

/**
 * Cores do tema
 */
export const COLORS = {
  primary: '#5b1ee9', 
  primaryLight: '#b9ecf3',
  secondary: '#9C27B0',
  background: '#FAFAFA',
  surface: '#FFFFFF',
  text: '#212121',
  textSecondary: '#757575',
  error: '#F44336',
  success: '#4CAF50',
  warning: '#FF9800',
  border: '#E0E0E0',
} as const;

// ============================================
// NOVAS CONSTANTES PARA EVENTOS
// ============================================

/**
 * Labels de status de eventos
 */
export const SHOW_STATUS_LABELS = {
  confirmed: 'Confirmado',
  completed: 'Realizado',
  cancelled: 'Cancelado',
  on_hold: 'Data Segurada',
} as const;

/**
 * Cores por status de evento
 */
export const SHOW_STATUS_COLORS = {
  confirmed: '#4CAF50', // Verde
  completed: '#9E9E9E', // Cinza
  cancelled: '#F44336', // Vermelho
  on_hold: '#FF9800', // Laranja
} as const;

/**
 * Labels de tipos de local
 */
export const VENUE_TYPE_LABELS = {
  bar: 'Bar',
  venue: 'Casa de Shows',
  private: 'Evento Privado',
  festival: 'Festival',
  wedding: 'Casamento',
  corporate: 'Evento Corporativo',
  other: 'Outro',
} as const;

/**
 * Ícones por tipo de local
 */
export const VENUE_TYPE_ICONS = {
  bar: 'glass-mug-variant',
  venue: 'music',
  private: 'home',
  festival: 'crowd',
  wedding: 'ring',
  corporate: 'office-building',
  other: 'map-marker',
} as const;

/**
 * 8 Paletas de cores disponíveis
 */
export const THEME_COLORS = {
  dark: {
    primary: '#212121',
    name: 'Escuro',
  },
  pink: {
    primary: '#E91E63',
    name: 'Rosa',
  },
  blue: {
    primary: '#2196F3',
    name: 'Azul',
  },
  green: {
    primary: '#4CAF50',
    name: 'Verde',
  },
  red: {
    primary: '#F44336',
    name: 'Vermelho',
  },
  orange: {
    primary: '#FF5722',
    name: 'Laranja',
  },
  brown: {
    primary: '#795548',
    name: 'Marrom',
  },
  grey: {
    primary: '#9E9E9E',
    name: 'Cinza',
  },
} as const;

/**
 * Mensagens de eventos
 */
export const EVENT_MESSAGES = {
  // Locais
  VENUE_CREATED: 'Local cadastrado com sucesso!',
  VENUE_UPDATED: 'Local atualizado com sucesso!',
  VENUE_DELETED: 'Local removido com sucesso!',
  VENUE_ERROR: 'Erro ao processar local. Tente novamente.',
  VENUE_NAME_REQUIRED: 'Digite o nome do local',

  // Artistas
  ARTIST_CREATED: 'Artista cadastrado com sucesso!',
  ARTIST_UPDATED: 'Artista atualizado com sucesso!',
  ARTIST_DELETED: 'Artista removido com sucesso!',
  ARTIST_ERROR: 'Erro ao processar artista. Tente novamente.',
  ARTIST_NAME_REQUIRED: 'Digite o nome do artista',

  // Shows/Eventos
  SHOW_CREATED: 'Evento cadastrado com sucesso!',
  SHOW_UPDATED: 'Evento atualizado com sucesso!',
  SHOW_DELETED: 'Evento removido com sucesso!',
  SHOW_ERROR: 'Erro ao processar evento. Tente novamente.',
  SHOW_TITLE_REQUIRED: 'Digite o título do evento',
  SHOW_CONFLICT: 'Você já tem um evento neste horário.',
  SHOW_MARKED_PAID: 'Cachê marcado como pago!',
  SHOW_MARKED_COMPLETED: 'Evento marcado como realizado!',

  // Validações
  SELECT_ARTIST: 'Selecione um artista',
  SELECT_VENUE: 'Selecione um local',
  INVALID_TIME_RANGE: 'Horário de fim deve ser após o de início',
  FEE_REQUIRED: 'Informe o valor do cachê',
} as const;
